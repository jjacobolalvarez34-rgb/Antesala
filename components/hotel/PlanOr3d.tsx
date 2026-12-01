'use client';

import dynamic from 'next/dynamic';
import { Building2, Map as MapIcon, Move3d } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

import { useT } from '@/components/i18n/Lang';
import type { RoomViewerProps } from '@/components/scene/RoomViewer';
import { detectCapability, qualityOverride } from '@/lib/capabilities';
import { useTour } from '@/lib/store';
import { cn } from '@/lib/utils';

// el 3D de la habitación se baja solo al pedirlo: la ficha sigue liviana
const RoomViewer = dynamic(() => import('@/components/scene/RoomViewer'), {
  ssr: false,
  loading: () => (
    <div role="status" aria-label="Cargando" className="absolute inset-0 overflow-hidden rounded-2xl">
      <span aria-hidden className="cristal-brillo absolute inset-0" />
    </div>
  ),
});

const pill =
  'inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm transition-colors hover:border-ink/40 hover:bg-card';

/**
 * El plano de la ficha, con el cambio a la maqueta 3D de la habitación sola (sin el edificio).
 * En el modo ficha (se llegó desde la portada) también ofrece ver la habitación en el edificio.
 */
export function PlanOr3d({
  children,
  room,
  building = true,
  terrain = false,
}: {
  children: ReactNode;
  room: RoomViewerProps;
  /** hay modo libre para ver la unidad en su edificio o terreno */
  building?: boolean;
  terrain?: boolean;
}) {
  const tr = useT();
  const [show3d, setShow3d] = useState(false);
  const ficha = useTour((s) => s.ficha);
  const setFicha = useTour((s) => s.setFicha);
  // si el equipo es justo, la pregunta de siempre sale al entrar al edificio (D-025)
  // sin escena 3D en el hotel (p. ej. un glamping sin modo libre), nadie detectó la calidad del equipo
  const quality = useTour((s) => s.quality);
  const init = useTour((s) => s.init);
  useEffect(() => {
    if (quality !== null) return;
    const forced = qualityOverride();
    const cap = forced ? { quality: forced, ask: false } : detectCapability();
    init(cap.quality, { locked: forced !== null, ask: cap.ask });
  }, [quality, init]);
  const can = useTour((s) => s.quality !== null && s.quality !== 'lista' && s.consent !== 'declined');
  // sin muros rectos solo hay maqueta si es un domo (cúpula geodésica, D-101); si no, solo el plano
  const ok = can && (room.plan.walls.length > 0 || !!room.dome);
  return (
    <>
      {ok ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" aria-pressed={show3d} onClick={() => setShow3d((v) => !v)} className={cn(pill, show3d && 'border-ink bg-ink text-bone hover:bg-ink')}>
            {show3d ? <MapIcon aria-hidden className="size-4" strokeWidth={1.5} /> : <Move3d aria-hidden className="size-4" strokeWidth={1.5} />}
            {tr(show3d ? 'Ver el plano' : 'Ver en 3D')}
          </button>
          {ficha && building ? (
            <button type="button" onClick={() => setFicha(false)} className={pill}>
              <Building2 aria-hidden className="size-4" strokeWidth={1.5} />
              {tr(terrain ? 'Ver en el terreno' : 'Ver en el edificio')}
            </button>
          ) : null}
        </div>
      ) : null}
      {show3d ? (
        <div className="relative mt-3 aspect-square overflow-hidden rounded-3xl border border-border bg-secondary sm:aspect-[4/3]">
          <RoomViewer {...room} />
          <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-background/85 px-3 py-1 text-center text-xs whitespace-nowrap text-muted-foreground">
            {tr('Arrastra para girar · toca un espacio para verlo')}
          </p>
        </div>
      ) : (
        children
      )}
    </>
  );
}
