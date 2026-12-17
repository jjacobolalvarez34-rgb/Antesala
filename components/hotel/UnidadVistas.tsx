'use client';

/* eslint-disable @next/next/no-img-element -- fotos del contenido del hotel (ver components/gallery/Gallery.tsx) */
import dynamic from 'next/dynamic';
import { ArrowRight, Camera, Map as MapIcon, Move3d, Rotate3d } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useState } from 'react';

import { FidelityBadge } from '@/components/hotel/FidelityBadge';
import { useNivel } from '@/components/hotel/Nivel';
import type { Espacio360 } from '@/components/hotel/Recorrido360';
import { useT } from '@/components/i18n/Lang';
import { PlanSvg } from '@/components/plan/PlanSvg';
import { prefetchBaked } from '@/components/scene/bakedCache';
import type { RoomViewerProps } from '@/components/scene/RoomViewer';
import { detectCapability, qualityOverride } from '@/lib/capabilities';
import type { GuidedSpace } from '@/lib/guided-types';
import { formatArea } from '@/lib/hotel';
import { useTour } from '@/lib/store';
import type { PlanGeometry } from '@/lib/types';
import { cn } from '@/lib/utils';

// el 3D y el 360° se bajan solo cuando hacen falta: el panel sigue liviano
const loadRoom = () => import('@/components/scene/RoomViewer');
const RoomViewer = dynamic(loadRoom, {
  ssr: false,
  loading: () => <span aria-hidden className="cristal-brillo absolute inset-0" />,
});
const Recorrido360 = dynamic(() => import('@/components/hotel/Recorrido360').then((m) => m.Recorrido360), { ssr: false });

type Vista = 'plano' | '3d' | 'fotos' | '360';

/**
 * Cómo se ve una unidad en el panel de la vista guiada (Jacobo, 2026-12-16): una sola fila con
 * Plano · 3D (la forma) y Fotos · 360° (por dentro). Al cambiar, la vista nueva se abre desde el
 * centro hacia los lados, como la puerta del landing. Cada vista sugiere la siguiente, para que la
 * mirada siga de corrido: plano → 3D → fotos → 360°. Las fotos van todas seguidas (sin botones por
 * espacio) y el 360° es como en el libre: se toca un espacio y adentro se pasa de uno a otro.
 * Solo aparece lo que haya (regla 2): sin 3D, sin fotos o sin 360° esas opciones no salen.
 */
export function UnidadVistas({
  titulo,
  geometry,
  spaces,
  planSpaces,
  planTitle,
  room,
  start3d = false,
}: {
  titulo: string;
  geometry: PlanGeometry;
  spaces: GuidedSpace[];
  /** los espacios como los dibuja el plano (con su enlace) */
  planSpaces: Parameters<typeof PlanSvg>[0]['spaces'];
  planTitle: string;
  room: Omit<RoomViewerProps, 'onPick' | 'onReady' | 'hovered' | 'onHoverChange' | 'plan' | 'spaces'>;
  /** en un glamping la maqueta va primero (Jacobo, 2026-12-02) */
  start3d?: boolean;
}) {
  const tr = useT();
  const uid = useId().replace(/:/g, '');
  const nivel = useNivel();

  // ¿el equipo puede con el 3D? (la misma pregunta que el resto del sitio, D-025)
  const quality = useTour((s) => s.quality);
  const init = useTour((s) => s.init);
  useEffect(() => {
    if (quality !== null) return;
    const forced = qualityOverride();
    const cap = forced ? { quality: forced, ask: false } : detectCapability();
    init(cap.quality, { locked: forced !== null, ask: cap.ask });
  }, [quality, init]);
  // la maqueta se baja en segundo plano (antes, al tocar "3D" se congelaba ~3 s)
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
  const puede3d = can && (geometry.walls.length > 0 || !!room.dome);

  // fuera de Premium no se muestran las fotos premium (si queda alguna otra), igual que la galería
  const conFotos = spaces
    .map((s) => {
      // las capturas viejas del visor (renders/) y los marcadores SVG, solo si no hay fotos de verdad (como en el libre)
      const reales = s.photos.filter((p) => !/\.svg(\?|$)/.test(p.url));
      const buenas = reales.filter((p) => !p.url.includes('/renders/'));
      const todas = buenas.length ? buenas : reales;
      const base = todas.filter((p) => p.tier !== 'premium');
      return { ...s, photos: nivel === 'premium' || !base.length ? todas : base };
    })
    .filter((s) => s.photos.length);
  const espacios360: Espacio360[] = spaces.flatMap((s) =>
    s.pano
      ? [
          {
            id: s.id,
            name: s.name,
            url: s.pano.url,
            yaw: s.pano.yaw,
            hotspots: s.pano.hotspots ?? [],
            foto: conFotos.find((x) => x.id === s.id)?.photos[0]?.url,
          },
        ]
      : [],
  );

  const vistas: { id: Vista; label: string; Icon: typeof MapIcon; next?: string }[] = [
    { id: 'plano', label: tr('Plano'), Icon: MapIcon },
    ...(puede3d ? [{ id: '3d' as const, label: '3D', Icon: Move3d }] : []),
    ...(conFotos.length ? [{ id: 'fotos' as const, label: tr('Fotos'), Icon: Camera }] : []),
    ...(espacios360.length ? [{ id: '360' as const, label: '360°', Icon: Rotate3d }] : []),
  ];
  const textoIr: Record<Vista, string> = {
    plano: tr('Ver el plano'),
    '3d': tr('Verla en 3D'),
    fotos: tr('Ver las fotos'),
    '360': tr('Recorrerla en 360°'),
  };
  const [vistaRaw, setVistaRaw] = useState<Vista>(start3d ? '3d' : 'plano');
  // si el 3D resulta no posible (equipo justo), se queda en el plano
  const vista = vistas.some((v) => v.id === vistaRaw) ? vistaRaw : 'plano';
  const k = vistas.findIndex((v) => v.id === vista);
  const siguiente = vistas[k + 1];
  // el primer grupo (la forma) y el segundo (por dentro), con una raya entre los dos
  const corte = vistas.findIndex((v) => v.id === 'fotos' || v.id === '360');

  const [foco, setFoco] = useState<string | null>(null);
  const [en360, setEn360] = useState<string | null>(null);
  const [lista3d, setLista3d] = useState(false);

  /** tocar un espacio (plano o maqueta): su 360° si lo tiene; si no, sus fotos */
  const entrar = (id: string, preferir: 'fotos' | '360') => {
    const tiene360 = espacios360.some((e) => e.id === id);
    const tieneFotos = conFotos.some((s) => s.id === id);
    if (preferir === '360' && tiene360) return setEn360(id);
    if (tieneFotos) {
      setFoco(id);
      return setVistaRaw('fotos');
    }
    if (tiene360) setEn360(id);
  };

  // en las fotos, ir al espacio tocado (después de que la vista se abra)
  useEffect(() => {
    if (vista !== 'fotos' || !foco) return;
    const t = window.setTimeout(() => {
      document.getElementById(`${uid}-${foco}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setFoco(null);
    }, 420);
    return () => window.clearTimeout(t);
  }, [vista, foco, uid]);

  return (
    <div id={`${uid}-vistas`} className="mt-5 scroll-mt-4">
      {vistas.length > 1 ? (
        <div role="tablist" aria-label={tr('Cómo verla')} className="flex items-stretch rounded-full border border-border bg-background/60 p-1">
          {vistas.map(({ id, label, Icon }, i) => {
            const on = vista === id;
            return (
              <div key={id} className="flex flex-1 items-stretch">
                {i === corte && corte > 0 ? <span aria-hidden className="mx-1 my-2 w-px bg-border" /> : null}
                <button
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setVistaRaw(id)}
                  className={cn(
                    'relative inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-sm transition-colors duration-300',
                    on ? 'text-background' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {on ? (
                    <motion.span
                      layoutId={`${uid}-pastilla`}
                      aria-hidden
                      className="absolute inset-0 rounded-full bg-foreground"
                      transition={{ type: 'spring', bounce: 0.18, duration: 0.5 }}
                    />
                  ) : null}
                  <Icon aria-hidden className="relative size-4" strokeWidth={1.5} />
                  <span className="relative">{label}</span>
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      <div className="relative mt-3">
        {/* la rendija de luz en el centro al cambiar de vista (la puerta del landing) */}
        <motion.span
          key={`rendija-${vista}`}
          aria-hidden
          initial={{ opacity: 0, scaleY: 0.2 }}
          animate={{ opacity: [0, 1, 0], scaleY: [0.2, 1, 1] }}
          transition={{ duration: 0.7, times: [0, 0.35, 1], ease: 'easeOut' }}
          className="pointer-events-none absolute top-6 left-1/2 z-10 h-56 w-[3px] -translate-x-1/2 rounded-full bg-[#f2e8d6] shadow-[0_0_18px_4px_rgb(242_232_214/0.6),0_0_50px_10px_rgb(210_184_140/0.3)]"
        />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={vista}
            role="tabpanel"
            initial={{ clipPath: 'inset(0% 50% 0% 50%)' }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)', transition: { duration: 0.45, ease: [0.65, 0, 0.25, 1] } }}
            exit={{ clipPath: 'inset(0% 50% 0% 50%)', transition: { duration: 0.22, ease: [0.5, 0, 0.75, 0] } }}
          >
            {vista === 'plano' ? (
              <>
                <div className="papel rounded-2xl border border-border bg-secondary p-3">
                  <PlanSvg
                    geometry={geometry}
                    spaces={planSpaces}
                    onPick={(id) => entrar(id, 'fotos')}
                    title={planTitle}
                    className="mx-auto max-w-[17rem] md:max-w-sm"
                  />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{tr('Toque un espacio para ver sus fotos')}</p>
              </>
            ) : null}

            {vista === '3d' ? (
              <div className="relative aspect-square overflow-hidden rounded-3xl border border-border bg-secondary sm:aspect-[4/3]">
                <RoomViewer
                  {...room}
                  plan={geometry}
                  spaces={spaces.map((s) => ({ id: s.id, name: s.name, type: s.type }))}
                  onPick={(id) => entrar(id, '360')}
                  onReady={() => setLista3d(true)}
                />
                {!lista3d ? (
                  <div role="status" className="pointer-events-none absolute inset-0 grid place-items-center bg-secondary/80 backdrop-blur-md">
                    <span aria-hidden className="cristal-brillo absolute inset-0" />
                    <span className="relative text-xs font-medium tracking-[0.2em] text-ink/60 uppercase">{tr('Cargando la maqueta…')}</span>
                  </div>
                ) : null}
                <p className="pointer-events-none absolute bottom-3 left-1/2 w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 rounded-2xl bg-background/85 px-3 py-1 text-center text-xs text-balance text-muted-foreground">
                  {tr(espacios360.length ? 'Arrastre para girar · toque dos veces un espacio para verlo en 360°' : 'Arrastre para girar · toque dos veces un espacio para entrar')}
                </p>
              </div>
            ) : null}

            {vista === 'fotos' ? (
              <div className="space-y-6">
                {conFotos.map((s) => {
                  const tiene360 = espacios360.some((e) => e.id === s.id);
                  return (
                    <section key={s.id} id={`${uid}-${s.id}`} className="scroll-mt-4">
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <p className="font-display text-xl leading-tight">
                          {s.name}
                          {s.areaM2 ? <span className="ml-2 font-sans text-xs text-muted-foreground">{formatArea(s.areaM2)}</span> : null}
                        </p>
                        {tiene360 ? (
                          <button
                            type="button"
                            onClick={() => setEn360(s.id)}
                            aria-label={tr('Ver {x} en 360°', { x: s.name })}
                            className="boton-360 inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs"
                          >
                            <Rotate3d aria-hidden className="icono-360 size-4" />
                            360°
                          </button>
                        ) : null}
                      </div>
                      <div className="space-y-2">
                        {s.photos.map((p) => (
                          <figure key={p.id} className="relative overflow-hidden rounded-2xl bg-secondary">
                            <img
                              src={p.url}
                              alt={p.alt}
                              width={p.width}
                              height={p.height}
                              loading="lazy"
                              decoding="async"
                              className="block h-auto w-full"
                              style={p.width && p.height ? { aspectRatio: `${p.width} / ${p.height}` } : undefined}
                            />
                            <FidelityBadge fidelity={p.fidelity} className="absolute top-2.5 left-2.5 scale-90 origin-top-left" />
                          </figure>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            ) : null}

            {vista === '360' ? (
              <>
                <p className="text-sm text-muted-foreground">{tr('Toque un espacio para entrar; adentro pasa de uno a otro.')}</p>
                <ul className="mt-3 grid grid-cols-2 gap-2.5">
                  {espacios360.map((e) => (
                    <li key={e.id}>
                      <button
                        type="button"
                        onClick={() => setEn360(e.id)}
                        aria-label={tr('Ver {x} en 360°', { x: e.name })}
                        className="group relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-secondary text-left"
                      >
                        {e.foto ? (
                          <img src={e.foto} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        ) : null}
                        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" />
                        <span className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2 text-bone">
                          <span className="truncate text-sm font-medium">{e.name}</span>
                          <Rotate3d aria-hidden className="size-4 shrink-0" strokeWidth={1.6} />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            {/* lo siguiente, para que la mirada siga de corrido */}
            {siguiente ? (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setVistaRaw(siguiente.id);
                    if (vista === 'fotos') document.getElementById(`${uid}-vistas`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink"
                >
                  <span className="text-muted-foreground">{tr('Siguiente')}</span>
                  {textoIr[siguiente.id]}
                  <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" strokeWidth={1.6} />
                </button>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      {en360 ? <Recorrido360 titulo={titulo} espacios={espacios360} inicio={en360} onClose={() => setEn360(null)} /> : null}
    </div>
  );
}
