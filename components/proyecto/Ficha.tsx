'use client';

import dynamic from 'next/dynamic';
import { Box, Check, MessageCircle, Orbit, Plus, Rotate3d, X } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';

import { PlanOr3d } from '@/components/hotel/PlanOr3d';
import { useLang, useT } from '@/components/i18n/Lang';
import type { PanoSpace } from '@/components/pano/PanoViewer';
import type { Proyecto, ProyectoUnit } from '@/lib/proyecto';
import type { PlanGeometry, SpaceType } from '@/lib/types';
import { unitNoun } from '@/lib/unit-noun';

import { bbox, cop, m2, STATUS, waSeparar } from './estado';

// el 360° se baja solo al pedirlo
const PanoViewer = dynamic(() => import('@/components/pano/PanoViewer'), { ssr: false });

export type FichaTab = 'Plano' | '3D' | 'Por dentro' | 'La vista';
const VISTA_CORTA: Record<string, string> = { Cerros: 'los cerros', Ciudad: 'la ciudad', Interior: 'el interior de la manzana', Parque: 'el parque', 'Cerros y ciudad': 'los cerros y la ciudad' };
const VISTA_LARGA: Record<string, string> = { Cerros: 'los cerros orientales', Ciudad: 'la ciudad', Interior: 'el interior de la manzana, más silencioso', Parque: 'el parque, entre las copas de los árboles', 'Cerros y ciudad': 'los cerros y la ciudad, por encima de las torres vecinas' };
const MUTED = 'text-[color:var(--p-muted)]';

/**
 * Ficha de la unidad: panel a la derecha en computador, hoja que sube desde abajo en celular.
 * Plano, maqueta 3D, por dentro (fotos y 360° de cada espacio) y la vista; el precio con una
 * calculadora de cuota inicial; separar y comparar.
 */
export function Ficha({
  p,
  u,
  urls,
  plan,
  initialTab,
  style,
  comparing,
  onCompare,
  onClose,
}: {
  p: Proyecto;
  u: ProyectoUnit;
  urls: Record<string, string>;
  /** el plano de su variante, para la maqueta 3D */
  plan?: PlanGeometry;
  initialTab?: FichaTab;
  style?: CSSProperties;
  comparing: boolean;
  onCompare: () => void;
  onClose: () => void;
}) {
  const tr = useT();
  const lang = useLang();
  const tipo = p.tipos[u.tipo]!;
  const st = STATUS[u.status];
  const v = u.variant ? p.variants?.[u.variant] : undefined;
  const model = v?.model ? urls[v.model] : undefined;
  const panos: (PanoSpace & { id: string })[] = (v?.spaces ?? [])
    .filter((s) => s.pano && urls[s.pano.src])
    .map((s) => ({ id: s.id, title: s.name, url: urls[s.pano!.src]!, yaw: s.pano!.yaw }));
  const tabs: FichaTab[] = ['Plano', ...(model && plan ? (['3D'] as const) : []), 'Por dentro', 'La vista'];
  const [tab, setTab] = useState<FichaTab>(initialTab && tabs.includes(initialTab) ? initialTab : 'Plano');
  const [pano, setPano] = useState<(typeof panos)[number] | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !pano && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, pano]);

  const openPano = (spaceId?: string) => setPano(panos.find((x) => x.id === spaceId) ?? panos[0] ?? null);

  return (
    <div className="fixed inset-0 z-40" style={style} role="dialog" aria-modal="true" aria-label={`${unitNoun(p).One} ${u.id}`}>
      <button type="button" aria-label={tr('Cerrar')} onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in" />
      <div className="absolute inset-x-0 bottom-0 max-h-[92dvh] overflow-y-auto rounded-t-2xl border-t border-[color:var(--p-line)] bg-[color:var(--p-bg2)] text-[color:var(--p-ink)] shadow-2xl animate-in slide-in-from-bottom duration-300 md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[520px] md:rounded-none md:border-l md:border-t-0 md:slide-in-from-right [scrollbar-color:var(--p-line)_transparent] [scrollbar-width:thin]">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-[color:var(--p-line)] bg-[color:var(--p-bg2)]/90 px-5 pb-3 pt-4 backdrop-blur-lg">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[color:var(--p-accent)]">
              {tr('Piso {n}', { n: u.floor })} · {tipo.name}
            </p>
            <h2 className="font-display text-3xl leading-tight">
              {unitNoun(p).One} {u.id}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full px-3 py-1 text-xs font-medium" style={{ background: st.fill, color: st.ink }}>
              {tr(st.label)}
            </span>
            <button type="button" onClick={onClose} aria-label={tr('Cerrar')} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/5">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="px-5 pb-8">
          <p className="mt-4 text-sm">
            <span className="font-display text-4xl tabular-nums">{cop(u.priceCOP)}</span>
            <span className={`ml-2 text-xs ${MUTED}`}>{tr('precio de ejemplo')}</span>
          </p>

          <div className="mt-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-[color:var(--p-line)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label={tr('Ver la ficha')}>
            {tabs.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`-mb-px min-h-11 whitespace-nowrap border-b-2 px-3 text-sm transition-colors ${tab === t ? 'border-[color:var(--p-accent)] font-medium' : `border-transparent ${MUTED} hover:text-[color:var(--p-ink)]`}`}
              >
                {tr(t)}
              </button>
            ))}
          </div>

          <div className="pt-4" role="tabpanel">
            {tab === 'Plano' ? (
              <>
                <PlanoUnidad u={u} />
                <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-[color:var(--p-line)] text-sm">
                  {[
                    [tr('Área construida'), m2(u.areaM2)],
                    [tr('Área privada'), m2(u.privateM2)],
                    [tr('Alcobas'), String(tipo.alcobas)],
                    [tr('Baños'), String(tipo.banos)],
                    [tr('Balcón o terraza'), u.balcony ? tr('Sí, terraza en la cubierta') : tr('No')],
                    [tr('Orientación'), tr(u.orientation[0]!.toUpperCase() + u.orientation.slice(1))],
                    [tr('Piso'), String(u.floor)],
                    [tr('Vista'), tr(u.view)],
                  ].map(([k, val]) => (
                    <div key={k} className="bg-[color:var(--p-bg2)] px-3 py-2.5">
                      <dt className={`text-[11px] uppercase tracking-[0.12em] ${MUTED}`}>{k}</dt>
                      <dd className="mt-0.5">{val}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : tab === '3D' && model && plan ? (
              <div>
                <PlanOr3d
                  only3d
                  room={{
                    plan,
                    spaces: (v?.spaces ?? []).map((s) => ({ id: s.id, name: s.name, type: s.type as SpaceType })),
                    realista: model,
                    hrefs: {},
                    onPick: (id) => openPano(id),
                  }}
                >
                  {null}
                </PlanOr3d>
                <p className={`mt-3 text-xs ${MUTED}`}>{tr('Maqueta de la {name}. Toque dos veces un espacio para verlo en 360°.', { name: tipo.name.toLowerCase() })}</p>
              </div>
            ) : tab === 'Por dentro' ? (
              <div className="grid gap-5">
                {panos.length ? (
                  <button type="button" onClick={() => openPano()} className="boton-360 inline-flex min-h-12 items-center justify-center gap-2 rounded-full border px-6 text-sm">
                    <Rotate3d className="icono-360 h-4 w-4" aria-hidden /> {tr('Mirar alrededor en 360°')}
                  </button>
                ) : null}
                {v?.spaces.length
                  ? v.spaces.map((s) => (
                      <figure key={s.id}>
                        <div className="relative">
                          <Imagen src={s.photos[0] ?? ''} url={s.photos[0] ? urls[s.photos[0]] : undefined} label={`${s.name} · ${tipo.name}`} bare />
                          {s.pano && urls[s.pano.src] ? (
                            <button
                              type="button"
                              onClick={() => openPano(s.id)}
                              className="absolute bottom-3 right-3 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--c360)] px-3.5 text-xs font-semibold text-[var(--c360-ink)] shadow-lg"
                            >
                              <Orbit className="h-3.5 w-3.5" aria-hidden /> 360°
                            </button>
                          ) : null}
                        </div>
                        <figcaption className={`mt-1.5 text-xs ${MUTED}`}>
                          {s.name} · {tipo.name}
                        </figcaption>
                        {/* donde se duerme se ven todas las fotos: una sola no muestra la cama y las ventanas */}
                        {s.type === 'dormitorio' ? s.photos.slice(1).map((f) => <div key={f} className="mt-4"><Imagen src={f} url={urls[f]} label={`${s.name} · ${tipo.name}`} bare /></div>) : null}
                      </figure>
                    ))
                  : tipo.interiors.map((im) => <Imagen key={im.src} src={im.src} url={urls[im.src]} label={`${im.label} · ${tipo.name}`} />)}
                {model && plan ? (
                  <button type="button" onClick={() => setTab('3D')} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[color:var(--p-line)] px-6 text-sm">
                    <Box className="h-4 w-4" aria-hidden /> {tr('Verla en 3D')}
                  </button>
                ) : null}
              </div>
            ) : (
              <div>
                <Imagen src={u.viewImage} url={urls[u.viewImage]} label={tr('Vista hacia {v}', { v: tr(VISTA_CORTA[u.view] ?? u.view.toLowerCase()) })} />
                <p className={`mt-3 text-sm ${MUTED}`}>
                  {tr('Desde el piso {n}, mirando al {o}: {v}.', { n: u.floor, o: tr(u.orientation), v: tr(VISTA_LARGA[u.view] ?? u.view.toLowerCase()) })}
                  {u.floor >= 9 ? ` ${tr('A esta altura la vista pasa por encima de los edificios vecinos.')}` : ''}
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 grid gap-2">
            {u.status === 'vendido' ? (
              <p className={`rounded-xl border border-[color:var(--p-line)] px-4 py-3 text-sm ${MUTED}`}>{tr('Ya se vendió. Hay más del mismo tipo disponibles en pisos cercanos.')}</p>
            ) : (
              <a
                href={waSeparar(p, u, lang)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[color:var(--p-cta)] px-6 text-sm font-medium tracking-wide text-[color:var(--p-ctaInk)]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
                {u.status === 'separado' ? tr('Preguntar si se libera') : tr('Separar {one} {id}', { one: unitNoun(p).one, id: u.id })}
              </a>
            )}
            <button
              type="button"
              onClick={onCompare}
              aria-pressed={comparing}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[color:var(--p-line)] px-6 text-sm"
            >
              {comparing ? <Check className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
              {comparing ? tr('En la comparación') : tr('Comparar')}
            </button>
          </div>
        </div>
      </div>
      {pano ? <PanoViewer url={pano.url} title={pano.title} yaw={pano.yaw} spaces={panos} onClose={() => setPano(null)} /> : null}
    </div>
  );
}

function Imagen({ src, url, label, bare = false }: { src: string; url?: string; label: string; bare?: boolean }) {
  const tr = useT();
  return (
    <figure>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={`${label} (${tr('imagen ilustrativa')})`} className="aspect-[16/10] w-full rounded-xl object-cover" loading="lazy" />
      ) : (
        <div className="flex aspect-[16/10] w-full items-center justify-center rounded-xl bg-[color:var(--p-bg)] p-4 text-center text-xs text-[color:var(--p-muted)]">
          {tr('Imagen pendiente')}: {src.replace('media/', '')}
        </div>
      )}
      {bare ? null : <figcaption className={`mt-1.5 text-xs ${MUTED}`}>{label}</figcaption>}
    </figure>
  );
}

/** Nombre corto si el largo no cabe en el recinto (aprox. 0,55 del alto de letra por carácter). */
const SHORT: Record<string, string> = {
  'Baño principal': 'Baño ppal.',
  'Alcoba principal': 'Alcoba ppal.',
  'Sala y comedor': 'Sala-comedor',
  'Ambiente (sala y alcoba)': 'Sala y alcoba',
};
const fit = (name: string, w: number, fs: number) => (name.length * fs * 0.56 > w * 0.92 ? (SHORT[name] ?? name) : name);

/** El plano del apartamento: sus recintos con nombre y metros, y las medidas de afuera. */
function PlanoUnidad({ u }: { u: ProyectoUnit }) {
  const tr = useT();
  const b = bbox(u.rects);
  const pad = 0.9;
  const fs = Math.max(0.26, Math.min(b.w, b.h) / 22);
  return (
    <figure>
      <svg viewBox={`${b.x - pad} ${b.y - pad} ${b.w + pad * 2} ${b.h + pad * 2}`} className="w-full rounded-xl bg-[color:var(--p-bg)]" role="img" aria-label={`${tr('Plano')} ${u.id}`}>
        {u.rects.map((r, i) => (
          <rect key={i} x={r[0]} y={r[1]} width={r[2]} height={r[3]} style={{ fill: 'var(--p-panel)' }} />
        ))}
        {u.rooms.map((room) => {
          const [x, y, w, h] = room.rect;
          return (
            <g key={room.name}>
              <rect x={x} y={y} width={w} height={h} fill="none" strokeWidth={0.05} style={{ stroke: 'var(--p-ink)', strokeOpacity: 0.55 }} />
              {/* un recinto sin nombre ni área (un hueco del plano) va sin letrero */}
              {room.name ? (
                <text x={x + w / 2} y={y + h / 2 - fs * 0.2} textAnchor="middle" fontSize={fs} style={{ fill: 'var(--p-ink)' }}>
                  {fit(room.name, w, fs)}
                </text>
              ) : null}
              {room.areaM2 > 0 ? (
                <text x={x + w / 2} y={y + h / 2 + fs * 1.1} textAnchor="middle" fontSize={fs * 0.85} style={{ fill: 'var(--p-accent)' }}>
                  {room.areaM2.toLocaleString('es-CO')} m²
                </text>
              ) : null}
            </g>
          );
        })}
        {u.rects.map((r, i) => (
          <rect key={`o${i}`} x={r[0]} y={r[1]} width={r[2]} height={r[3]} fill="none" strokeWidth={0.14} style={{ stroke: 'var(--p-ink)' }} />
        ))}
        {/* medidas de afuera */}
        <g fontSize={fs * 0.9} textAnchor="middle" style={{ fill: 'var(--p-muted)' }}>
          <line x1={b.x} x2={b.x + b.w} y1={b.y - pad * 0.45} y2={b.y - pad * 0.45} strokeWidth={0.03} style={{ stroke: 'var(--p-muted)' }} />
          <text x={b.x + b.w / 2} y={b.y - pad * 0.6}>{b.w.toLocaleString('es-CO')} m</text>
          <line x1={b.x - pad * 0.45} x2={b.x - pad * 0.45} y1={b.y} y2={b.y + b.h} strokeWidth={0.03} style={{ stroke: 'var(--p-muted)' }} />
          <text x={b.x - pad * 0.6} y={b.y + b.h / 2} transform={`rotate(-90 ${b.x - pad * 0.6} ${b.y + b.h / 2})`}>
            {b.h.toLocaleString('es-CO')} m
          </text>
        </g>
      </svg>
      <figcaption className={`mt-1.5 text-xs ${MUTED}`}>{tr('Plano esquemático, norte arriba. Medidas aproximadas.')}</figcaption>
    </figure>
  );
}

