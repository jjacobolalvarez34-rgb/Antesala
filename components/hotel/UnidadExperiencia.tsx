'use client';

import dynamic from 'next/dynamic';
import { Map as MapIcon, Move3d, Rotate3d, X } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { FotosCarrusel, type FotoCarrusel } from '@/components/hotel/FotosCarrusel';
import { useNivel } from '@/components/hotel/Nivel';
import type { Espacio360 } from '@/components/hotel/Recorrido360';
import { useT } from '@/components/i18n/Lang';
import type { RoomViewerProps } from '@/components/scene/RoomViewer';
import { detectCapability, qualityOverride } from '@/lib/capabilities';
import { useTour } from '@/lib/store';
import { cn } from '@/lib/utils';

// el 3D y el 360° se bajan solo cuando hacen falta: la ficha sigue liviana
const RoomViewer = dynamic(() => import('@/components/scene/RoomViewer'), {
  ssr: false,
  loading: () => <span aria-hidden className="cristal-brillo absolute inset-0" />,
});
const Recorrido360 = dynamic(() => import('@/components/hotel/Recorrido360').then((m) => m.Recorrido360), { ssr: false });

export interface FotoUnidad extends FotoCarrusel {
  /** el espacio de la foto: "Ver en 360°" abre ahí */
  espacio: string;
  /** solo en el nivel Premium (D-072) */
  tier?: 'premium';
}

/**
 * Lo primero de la página de una unidad (Jacobo y su hermano, 2026-12-10): las fotos pasando solas con
 * "Ver en 360°" y, al lado, la maqueta 3D o el plano. Lo más "wow" de primeras y en pocos toques.
 * - Computador: fotos a la izquierda, 3D / plano a la derecha, del mismo alto.
 * - Celular: fotos, dos botones grandes (360° y 3D) y el plano quieto. El 3D no se adueña del dedo:
 *   se abre en una ventana aparte, así la página baja normal.
 * Tocar un espacio en la maqueta abre el 360° en ese espacio.
 */
export function UnidadExperiencia({
  titulo,
  fotos: todas,
  espacios,
  room,
  plano,
}: {
  titulo: string;
  fotos: FotoUnidad[];
  espacios: Espacio360[];
  /** sin onPick: lo pone este componente (abre el 360°) */
  room?: Omit<RoomViewerProps, 'onPick' | 'onReady'>;
  /** el plano con los metros (se dibuja en el servidor) */
  plano?: ReactNode;
}) {
  const tr = useT();
  // fuera de Premium no se muestran las fotos premium (igual que la galería)
  const nivel = useNivel();
  const base = todas.filter((f) => f.tier !== 'premium');
  const visibles = nivel === 'premium' || !base.length ? todas : base;
  // una por espacio primero (la vuelta completa), después las demás; sin repetir (una foto puede estar en dos espacios)
  const primeras = visibles.filter((f, k) => visibles.findIndex((x) => x.espacio === f.espacio) === k);
  const fotos = [...primeras, ...visibles.filter((f) => !primeras.includes(f))].filter((f, k, a) => a.findIndex((x) => x.src === f.src) === k);
  const [foto, setFoto] = useState(0);
  const [en360, setEn360] = useState<string | null>(null);
  const [vista, setVista] = useState<'3d' | 'plano'>('3d');
  const [modal3d, setModal3d] = useState(false);
  const [lista, setLista] = useState(false);

  // ¿el equipo puede con el 3D? (la misma pregunta que el resto del sitio, D-025)
  const quality = useTour((s) => s.quality);
  const init = useTour((s) => s.init);
  useEffect(() => {
    if (quality !== null) return;
    const forced = qualityOverride();
    const cap = forced ? { quality: forced, ask: false } : detectCapability();
    init(cap.quality, { locked: forced !== null, ask: cap.ask });
  }, [quality, init]);
  const puede3d = useTour((s) => s.quality !== null && s.quality !== 'lista' && s.consent !== 'declined') && !!room && (room.plan.walls.length > 0 || !!room.dome);

  const abrir360 = useCallback(
    (id?: string) => {
      const e = espacios.find((x) => x.id === id) ?? espacios.find((x) => x.id === fotos[foto]?.espacio) ?? espacios[0];
      if (e) {
        setModal3d(false);
        setEn360(e.id);
      }
    },
    [espacios, fotos, foto],
  );
  const onPick = useCallback((id: string) => abrir360(id), [abrir360]);
  const hay360 = espacios.length > 0;

  const boton360 = (clase?: string) =>
    hay360 ? (
      <button type="button" onClick={() => abrir360()} className={cn('boton-360 inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border px-5 text-[15px]', clase)}>
        <Rotate3d aria-hidden className="icono-360 size-5" />
        {tr('Ver en 360°')}
      </button>
    ) : null;

  const maqueta = (alto: string) =>
    room && puede3d ? (
      <div className={cn('relative overflow-hidden rounded-2xl bg-secondary', alto)}>
        <RoomViewer {...room} onPick={onPick} onReady={() => setLista(true)} />
        {!lista ? <span aria-hidden className="cristal-brillo pointer-events-none absolute inset-0" /> : null}
        <p className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-background/85 px-3 py-1 text-center text-xs whitespace-nowrap text-muted-foreground">
          {tr('Arrastre para girar · toque dos veces un espacio para verlo en 360°')}
        </p>
      </div>
    ) : null;

  return (
    <>
      <div className="grid gap-4 md:grid-cols-12 md:gap-5">
        {/* las fotos, pasando solas */}
        <div className="-mx-5 md:col-span-7 md:mx-0">
          <FotosCarrusel
            photos={fotos}
            auto={4500}
            eager
            onChange={setFoto}
            aspect="aspect-[4/3] md:aspect-[4/3]"
            className="md:rounded-2xl"
            labels={{ prev: tr('Foto anterior'), next: tr('Foto siguiente'), of: tr('de') }}
          >
            {boton360('absolute right-4 bottom-4 hidden md:inline-flex')}
          </FotosCarrusel>
        </div>

        {/* computador: la maqueta o el plano, del mismo alto que las fotos */}
        <div className="hidden md:col-span-5 md:flex md:flex-col">
          {puede3d && plano ? (
            <div role="group" aria-label={tr('Vista')} className="mb-3 inline-flex self-start rounded-full border border-border p-1">
              {(
                [
                  ['3d', '3D', Move3d],
                  ['plano', tr('Plano'), MapIcon],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={vista === id}
                  onClick={() => setVista(id)}
                  className={cn('inline-flex min-h-9 items-center gap-1.5 rounded-full px-4 text-sm transition-colors', vista === id ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}
                >
                  <Icon aria-hidden className="size-4" strokeWidth={1.5} />
                  {label}
                </button>
              ))}
            </div>
          ) : null}
          {puede3d && vista === '3d' ? (
            maqueta('min-h-0 flex-1 border border-border')
          ) : plano ? (
            <div className="papel flex min-h-0 flex-1 items-center justify-center rounded-2xl border border-border bg-secondary p-6">{plano}</div>
          ) : null}
        </div>

        {/* celular: 360° y 3D en dos botones grandes; el plano, quieto */}
        <div className="grid gap-3 md:hidden">
          <div className="grid grid-cols-2 gap-2.5">
            {boton360('w-full')}
            {puede3d ? (
              <button type="button" onClick={() => setModal3d(true)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-foreground/25 bg-card text-[15px] font-medium">
                <Move3d aria-hidden className="size-5" strokeWidth={1.6} />
                {tr('Ver en 3D')}
              </button>
            ) : null}
          </div>
          {plano ? <div className="papel rounded-2xl border border-border bg-secondary p-4">{plano}</div> : null}
        </div>
      </div>

      {/* celular: la maqueta en su propia ventana (aquí sí se mueve con el dedo) */}
      {modal3d
        ? createPortal(
        <div role="dialog" aria-modal="true" aria-label={tr('{x} en 3D', { x: titulo })} className="fixed inset-0 z-[120] flex flex-col bg-background">
          <div className="flex items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
            <p className="truncate font-display text-[22px]">{titulo}</p>
            <button type="button" onClick={() => setModal3d(false)} aria-label={tr('Cerrar')} className="grid size-11 flex-none place-items-center rounded-full border border-border">
              <X className="size-5" />
            </button>
          </div>
          {maqueta('mx-3 flex-1')}
          <div className="px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{boton360('w-full')}</div>
        </div>,
            document.body,
          )
        : null}

      {en360 ? <Recorrido360 titulo={titulo} espacios={espacios} inicio={en360} onClose={() => setEn360(null)} /> : null}
    </>
  );
}
