'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { Building2, Map as MapIcon, Move3d } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

import { useT } from '@/components/i18n/Lang';
import type { RoomViewerProps } from '@/components/scene/RoomViewer';
import { detectCapability, qualityOverride } from '@/lib/capabilities';
import { prefetchBaked } from '@/components/scene/bakedCache';
import { useTour } from '@/lib/store';
import { cn } from '@/lib/utils';

// el 3D de la habitación se baja solo al pedirlo: la ficha sigue liviana
function Cargando() {
  const tr = useT();
  return (
    <div role="status" aria-label={tr('Cargando')} className="absolute inset-0 overflow-hidden rounded-2xl">
      <span aria-hidden className="cristal-brillo absolute inset-0" />
    </div>
  );
}
const loadRoom = () => import('@/components/scene/RoomViewer');
const RoomViewer = dynamic(loadRoom, {
  ssr: false,
  loading: () => <Cargando />,
});

/**
 * El plano de la ficha, con el cambio a la maqueta 3D de la habitación sola (sin el edificio).
 * En el modo ficha (se llegó desde la portada) también ofrece ver la habitación en el edificio.
 */
export function PlanOr3d({
  children,
  room,
  building = true,
  terrain = false,
  only3d = false,
  start3d = false,
  current,
}: {
  /** abre directo en la maqueta (la página de un espacio: el 3D es la estrella) */
  start3d?: boolean;
  /** el espacio que se está viendo: queda encendido en la maqueta */
  current?: string;
  /** solo la maqueta, sin el interruptor con el plano (la ficha muestra el plano aparte) */
  only3d?: boolean;
  children: ReactNode;
  room: RoomViewerProps;
  /** hay modo libre para ver la unidad en su edificio o terreno */
  building?: boolean;
  terrain?: boolean;
}) {
  const tr = useT();
  // en un glamping la maqueta va primero: el 3D de cada alojamiento es lo que se vende (Jacobo, 2026-12-02)
  const [show3dRaw, setShow3dRaw] = useState(terrain || start3d);
  const [ready, setReady] = useState(false);
  const [hot, setHot] = useState<string | null>(null);
  const router = useRouter();
  const setShow3d = (v: boolean) => {
    setShow3dRaw(v);
    if (!v) setReady(false);
  };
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
  // la maqueta se baja en segundo plano al abrir la ficha (antes, al tocar "3D" se congelaba ~3 s)
  useEffect(() => {
    if (quality === null || quality === 'lista') return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    const run = () => {
      void loadRoom().catch(() => {});
      if (room.realista) prefetchBaked(room.realista);
    };
    const idle = 'requestIdleCallback' in window;
    const id = idle ? window.requestIdleCallback(run, { timeout: 4000 }) : window.setTimeout(run, 2000);
    return () => (idle ? window.cancelIdleCallback(id as number) : window.clearTimeout(id as number));
  }, [quality, room.realista]);
  const can = useTour((s) => s.quality !== null && s.quality !== 'lista' && s.consent !== 'declined');
  // sin muros rectos solo hay maqueta si es un domo (cúpula geodésica, D-101); si no, solo el plano
  const ok = can && (room.plan.walls.length > 0 || !!room.dome);
  const show3d = (only3d || show3dRaw) && ok;
  if (only3d && !ok) return null;
  return (
    <>
      {ok && !only3d ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {/* un solo interruptor de modo: el 3D es otra forma de ver el plano (Jacobo, 2026-12-02) */}
          <div role="group" aria-label={tr('Vista')} className="inline-flex rounded-full border border-border p-1">
            {[
              { on: !show3d, label: tr('Plano'), Icon: MapIcon, go: () => setShow3d(false) },
              { on: show3d, label: '3D', Icon: Move3d, go: () => setShow3d(true) },
            ].map(({ on, label, Icon, go }) => (
              <button
                key={label}
                type="button"
                aria-pressed={on}
                onClick={go}
                className={cn(
                  'inline-flex min-h-9 items-center gap-1.5 rounded-full px-4 text-sm transition-colors',
                  on ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon aria-hidden className="size-4" strokeWidth={1.5} />
                {label}
              </button>
            ))}
          </div>
          {ficha && building ? (
            <button
              type="button"
              onClick={() => setFicha(false)}
              className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              <Building2 aria-hidden className="size-4" strokeWidth={1.5} />
              {tr(terrain ? 'Ver en el terreno' : 'Ver en el edificio')}
            </button>
          ) : null}
        </div>
      ) : null}
      {show3d ? (
        <div className="relative mt-3 aspect-square overflow-hidden rounded-3xl border border-border bg-secondary sm:aspect-[4/3]">
          <RoomViewer {...room} onReady={() => setReady(true)} hovered={hot ?? current ?? null} onHoverChange={setHot} />
          {/* hasta que la maqueta esté completa: el cristal, no una maqueta a medias (foto 6 de Jacobo) */}
          {!ready ? (
            <div role="status" className="pointer-events-none absolute inset-0 grid place-items-center bg-secondary/80 backdrop-blur-md">
              <span aria-hidden className="cristal-brillo absolute inset-0" />
              <span className="relative text-xs font-medium tracking-[0.2em] text-ink/60 uppercase">{tr('Cargando la maqueta…')}</span>
            </div>
          ) : null}
          <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-background/85 px-3 py-1 text-center text-xs whitespace-nowrap text-muted-foreground">
            {tr('Arrastre para girar · toque dos veces un espacio para entrar')}
          </p>
        </div>
      ) : null}
      {show3d ? (
        // los espacios en una fila bajo la maqueta: nunca se tapan entre sí; al pasar, se enciende el espacio
        <ul className="mt-3 flex flex-wrap gap-2" aria-label={tr('Espacios')}>
          {room.spaces.map((sp) => (
            <li key={sp.id}>
              <button
                type="button"
                onPointerEnter={() => setHot(sp.id)}
                onPointerLeave={() => setHot((h) => (h === sp.id ? null : h))}
                onFocus={() => setHot(sp.id)}
                onBlur={() => setHot(null)}
                onClick={() => {
                  if (room.onPick) return room.onPick(sp.id);
                  const href = room.hrefs[sp.id];
                  if (href) router.push(href as Parameters<typeof router.push>[0]);
                }}
                className={cn(
                  'inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm transition-colors',
                  (hot ?? current) === sp.id ? 'border-foreground bg-foreground text-background' : 'border-border hover:border-foreground/40',
                )}
              >
                {sp.name}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        children
      )}
    </>
  );
}
