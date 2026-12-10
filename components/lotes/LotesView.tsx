'use client';

import { MessageCircle, X } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import type { Aereo, Lote, Loteo, LoteStatus } from '@/lib/lotes';
import { lotesVars, temaLotes } from '@/lib/lotes-tema';

/**
 * Parcelación de lotes (2026-12-10): el loteo visto desde arriba (plano dibujado con los datos, o la
 * foto aérea si existe), la ficha de cada lote y separarlo por WhatsApp. Funciona sin 3D (regla 3)
 * y todo sale de lotes.json (regla 1).
 */
type Props = {
  p: Loteo;
  aereo: Aereo | null;
  /** URL de la foto aérea y de las fotos de amenidades que existen */
  urls: Record<string, string>;
};

const ESTADO: Record<LoteStatus, { label: string; color: string }> = {
  disponible: { label: 'Disponible', color: 'var(--l-free)' },
  separado: { label: 'Separado', color: 'var(--l-reserved)' },
  vendido: { label: 'Vendido', color: 'var(--l-sold)' },
};

const cop = (n: number) => `$${n.toLocaleString('es-CO')}`;
const millones = (n: number) => `$${Math.round(n / 1_000_000).toLocaleString('es-CO')} M`;
const m2 = (n: number) => `${n.toLocaleString('es-CO')} m²`;
const centro = (pts: [number, number][]) => [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length] as const;
const pts = (a: [number, number][]) => a.map(([x, y]) => `${x},${y}`).join(' ');
/** en el plano, la manzana y el número ("1-05"): los números se repiten entre manzanas */
const numero = (code: string) => code.replace(/^[A-Za-z]+/, '');

export function LotesView({ p, aereo, urls }: Props) {
  const tema = temaLotes(p);
  const [sel, setSel] = useState<string | null>(null);
  const [vista, setVista] = useState<string>('todas');
  const [soloLibres, setSoloLibres] = useState(false);
  const [modo, setModo] = useState<'plano' | 'aereo'>(aereo ? 'aereo' : 'plano');

  const vistas = useMemo(() => [...new Set(p.lots.map((l) => l.view))], [p.lots]);
  const libres = p.lots.filter((l) => l.status === 'disponible');
  const cuenta = (s: LoteStatus) => p.lots.filter((l) => l.status === s).length;
  const visible = (l: Lote) => (vista === 'todas' || l.view === vista) && (!soloLibres || l.status === 'disponible');
  const lote = p.lots.find((l) => l.code === sel) ?? null;
  const desde = libres.length ? Math.min(...libres.map((l) => l.priceCOP)) : null;
  const areaMin = Math.min(...p.lots.map((l) => l.areaM2));

  const wa = (texto: string) => `https://wa.me/${p.whatsapp}?text=${encodeURIComponent(texto)}`;
  const abrir = (code: string) => {
    setSel(code);
    document.getElementById('loteo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const { width: W, height: H } = p.site;

  return (
    <div style={lotesVars(tema)} className="min-h-svh bg-[var(--l-bg)] pb-24 font-[family-name:var(--font-manrope)] text-[var(--l-ink)] lg:pb-0">
      <p className="bg-[var(--l-ink)] px-4 py-2 text-center text-[11px] tracking-[0.14em] text-[var(--l-bg)] uppercase">{p.notice}</p>

      {/* portada */}
      <header className="mx-auto max-w-6xl px-5 pt-8 pb-6 lg:px-10 lg:pt-14">
        <p className="text-[12px] tracking-[0.22em] text-[var(--l-muted)] uppercase">{p.tagline}</p>
        <h1 className="mt-3 font-[family-name:var(--font-italiana)] text-[56px] leading-[0.95] lg:text-[104px]">{p.name}</h1>
        <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-[var(--l-muted)]">
          Mire el loteo desde arriba, escoja el lote por su vista, su área y su precio, y sepárelo sin ir a la sala de ventas.
        </p>
        <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[2px] border border-[var(--l-line)] bg-[var(--l-line)] sm:grid-cols-4">
          {[
            ['Lotes', String(p.lots.length)],
            ['Disponibles', String(libres.length)],
            ['Desde', m2(areaMin)],
            ['Precio desde', desde ? millones(desde) : 'Consultar'],
          ].map(([k, v]) => (
            <div key={k} className="bg-[var(--l-panel)] px-4 py-4">
              <dt className="text-[11px] tracking-[0.16em] text-[var(--l-muted)] uppercase">{k}</dt>
              <dd className="mt-1 text-[22px] font-medium tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-[13px] text-[var(--l-muted)]">{p.city}</p>
      </header>

      {/* el loteo */}
      <section id="loteo" className="mx-auto max-w-6xl scroll-mt-4 px-5 pb-12 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[var(--l-line)] pt-6">
          <h2 className="font-[family-name:var(--font-italiana)] text-[34px] leading-none lg:text-[44px]">El loteo</h2>
          {aereo ? (
            <div role="group" aria-label="Cómo ver el loteo" className="flex rounded-full border border-[var(--l-line)] bg-[var(--l-panel)] p-1 text-[13px]">
              {(['aereo', 'plano'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={modo === m}
                  onClick={() => setModo(m)}
                  className={`min-h-9 rounded-full px-4 transition-colors ${modo === m ? 'bg-[var(--l-ink)] text-[var(--l-bg)]' : 'text-[var(--l-muted)]'}`}
                >
                  {m === 'aereo' ? 'Foto aérea' : 'Plano'}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* filtros */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {['todas', ...vistas].map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={vista === v}
              onClick={() => setVista(v)}
              className={`min-h-10 flex-none rounded-full border px-4 text-[14px] transition-colors ${vista === v ? 'border-[var(--l-ink)] bg-[var(--l-ink)] text-[var(--l-bg)]' : 'border-[var(--l-line)] bg-[var(--l-panel)]'}`}
            >
              {v === 'todas' ? 'Todas las vistas' : `Vista ${v.toLowerCase()}`}
            </button>
          ))}
          <label className="flex min-h-10 flex-none cursor-pointer items-center gap-2 rounded-full border border-[var(--l-line)] bg-[var(--l-panel)] px-4 text-[14px]">
            <input type="checkbox" checked={soloLibres} onChange={(e) => setSoloLibres(e.target.checked)} className="accent-[var(--l-free)]" />
            Solo disponibles
          </label>
        </div>

        <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div>
            <div className="relative overflow-hidden rounded-[3px] border border-[var(--l-line)] bg-[var(--l-field)]">
              {modo === 'aereo' && aereo ? (
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element -- la foto se sirve tal cual, con los polígonos encima */}
                  <img src={urls.aereo} alt={`Foto aérea ilustrativa de ${p.name}`} width={aereo.width} height={aereo.height} className="block h-auto w-full" />
                  <svg viewBox={`0 0 ${aereo.width} ${aereo.height}`} className="absolute inset-0 h-full w-full">
                    {p.lots.map((l) => (
                      <polygon
                        key={l.code}
                        points={pts(aereo.lots[l.code]!)}
                        onClick={() => setSel(l.code)}
                        style={{
                          fill: ESTADO[l.status].color,
                          fillOpacity: !visible(l) ? 0 : sel === l.code ? 0.62 : 0.34,
                          stroke: sel === l.code ? 'var(--l-panel)' : ESTADO[l.status].color,
                          strokeWidth: sel === l.code ? 2.4 : 1.2,
                          strokeOpacity: visible(l) ? 1 : 0.25,
                        }}
                        className="cursor-pointer transition-[fill-opacity] duration-300"
                      >
                        <title>{`Lote ${l.code} · ${ESTADO[l.status].label}`}</title>
                      </polygon>
                    ))}
                  </svg>
                </div>
              ) : (
                <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`Plano del loteo de ${p.name}`}>
                  <rect width={W} height={H} style={{ fill: 'var(--l-mountain)' }} />
                  <polygon points={pts(p.site.boundary)} style={{ fill: 'var(--l-field)', stroke: 'var(--l-fieldEdge)', strokeWidth: 1 }} />
                  {p.trail.length ? (
                    <polyline points={pts(p.trail)} style={{ fill: 'none', stroke: 'var(--l-road)', strokeWidth: 1.4, strokeDasharray: '3 3' }} />
                  ) : null}
                  {p.lake.length ? <polygon points={pts(p.lake)} style={{ fill: 'var(--l-water)' }} /> : null}
                  {p.club ? (
                    <g>
                      <rect x={p.club.area[0]} y={p.club.area[1]} width={p.club.area[2]} height={p.club.area[3]} style={{ fill: 'var(--l-fieldEdge)' }} />
                      <rect x={p.club.house[0]} y={p.club.house[1]} width={p.club.house[2]} height={p.club.house[3]} style={{ fill: 'var(--l-accent)' }} />
                      <rect x={p.club.pool[0]} y={p.club.pool[1]} width={p.club.pool[2]} height={p.club.pool[3]} style={{ fill: 'var(--l-water)' }} />
                    </g>
                  ) : null}
                  {p.roads.map((r) => (
                    <polyline key={r.id} points={pts(r.points)} style={{ fill: 'none', stroke: 'var(--l-road)', strokeWidth: p.site.roadWidth, strokeLinecap: 'round', strokeLinejoin: 'round' }} />
                  ))}
                  {p.turnarounds.map(([x, y], i) => (
                    <circle key={i} cx={x} cy={y} r={p.site.roadWidth * 0.95} style={{ fill: 'var(--l-road)' }} />
                  ))}
                  {p.gate ? <rect x={p.gate[0]} y={p.gate[1]} width={p.gate[2]} height={p.gate[3]} style={{ fill: 'var(--l-ink)' }} /> : null}
                  {p.lots.map((l) => {
                    const [cx, cy] = centro(l.polygon);
                    const on = sel === l.code;
                    return (
                      <g key={l.code} onClick={() => setSel(l.code)} className="cursor-pointer">
                        <polygon
                          points={pts(l.polygon)}
                          style={{
                            fill: ESTADO[l.status].color,
                            fillOpacity: !visible(l) ? 0.08 : on ? 0.95 : l.status === 'vendido' ? 0.45 : 0.72,
                            stroke: on ? 'var(--l-ink)' : 'var(--l-road)',
                            strokeWidth: on ? 2 : 0.8,
                          }}
                          className="transition-[fill-opacity] duration-300"
                        >
                          <title>{`Lote ${l.code} · ${l.name} · ${ESTADO[l.status].label}`}</title>
                        </polygon>
                        <text
                          x={cx}
                          y={cy + 3}
                          textAnchor="middle"
                          className="pointer-events-none select-none"
                          style={{ fontSize: 8, fontWeight: 600, fill: l.status === 'vendido' ? 'var(--l-ink)' : 'var(--l-panel)', opacity: visible(l) ? 0.9 : 0.25 }}
                        >
                          {numero(l.code)}
                        </text>
                      </g>
                    );
                  })}
                  {p.amenities.map((a, i) => (
                    <g key={a.id} className="pointer-events-none">
                      <circle cx={a.at[0]} cy={a.at[1]} r={6.5} style={{ fill: 'var(--l-ink)' }} />
                      <text x={a.at[0]} y={a.at[1] + 3} textAnchor="middle" style={{ fontSize: 8, fontWeight: 600, fill: 'var(--l-bg)' }}>
                        {String.fromCharCode(65 + i)}
                      </text>
                    </g>
                  ))}
                </svg>
              )}
            </div>
            {/* leyenda */}
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-[var(--l-muted)]">
              {(Object.keys(ESTADO) as LoteStatus[]).map((s) => (
                <li key={s} className="flex items-center gap-2">
                  <span aria-hidden className="size-3 rounded-[2px]" style={{ background: ESTADO[s].color }} />
                  {ESTADO[s].label} · {cuenta(s)}
                </li>
              ))}
              <li>Toque un lote para ver su ficha</li>
            </ul>
          </div>

          {/* la ficha: hoja de abajo en el celular, columna fija en el computador */}
          <aside
            aria-label="Ficha del lote"
            className={`${lote ? 'translate-y-0' : 'translate-y-full lg:translate-y-0'} fixed inset-x-0 bottom-0 z-40 max-h-[78svh] overflow-y-auto rounded-t-[14px] border-t border-[var(--l-line)] bg-[var(--l-panel)] p-5 shadow-[0_-12px_40px_rgba(0,0,0,0.12)] transition-transform duration-300 lg:sticky lg:top-6 lg:z-auto lg:max-h-none lg:self-start lg:rounded-[3px] lg:border lg:shadow-none`}
          >
            {lote ? (
              <Ficha lote={lote} onClose={() => setSel(null)} waHref={wa(fraseSeparar(p.name, lote))} />
            ) : (
              <div className="hidden lg:block">
                <p className="text-[11px] tracking-[0.16em] text-[var(--l-muted)] uppercase">Ficha del lote</p>
                <p className="mt-3 font-[family-name:var(--font-italiana)] text-[30px] leading-tight">Escoja un lote en el plano</p>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--l-muted)]">
                  Verá su área, su frente y su fondo, hacia dónde mira y su precio. Los verdes están disponibles.
                </p>
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* todos los lotes */}
      <section className="mx-auto max-w-6xl px-5 pb-14 lg:px-10">
        <h2 className="border-t border-[var(--l-line)] pt-6 font-[family-name:var(--font-italiana)] text-[34px] leading-none lg:text-[44px]">Todos los lotes</h2>
        <ul className="mt-5 divide-y divide-[var(--l-line)] border-y border-[var(--l-line)]">
          {p.lots.filter(visible).map((l) => (
            <li key={l.code}>
              <button type="button" onClick={() => abrir(l.code)} className="grid min-h-14 w-full grid-cols-[52px_1fr_auto] items-center gap-3 py-3 text-left hover:bg-[var(--l-panel)] sm:grid-cols-[64px_1fr_120px_110px_120px]">
                <span className="text-[15px] font-semibold tabular-nums">{l.code}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px]">{l.name}</span>
                  <span className="block text-[13px] text-[var(--l-muted)] sm:hidden">
                    {m2(l.areaM2)} · {millones(l.priceCOP)}
                  </span>
                </span>
                <span className="hidden text-[14px] tabular-nums sm:block">{m2(l.areaM2)}</span>
                <span className="hidden text-[14px] text-[var(--l-muted)] sm:block">Vista {l.view.toLowerCase()}</span>
                <span className="flex items-center justify-end gap-2 text-[13px]">
                  <span aria-hidden className="size-2.5 rounded-full" style={{ background: ESTADO[l.status].color }} />
                  <span className="hidden sm:inline">{ESTADO[l.status].label}</span>
                  <span className="tabular-nums sm:hidden">{l.status === 'disponible' ? '' : ESTADO[l.status].label}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* lo que se comparte */}
      {p.amenities.length ? (
        <section className="mx-auto max-w-6xl px-5 pb-16 lg:px-10">
          <h2 className="border-t border-[var(--l-line)] pt-6 font-[family-name:var(--font-italiana)] text-[34px] leading-none lg:text-[44px]">Lo que se comparte</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {p.amenities.map((a, i) => (
              <li key={a.id} className="overflow-hidden rounded-[3px] border border-[var(--l-line)] bg-[var(--l-panel)]">
                {a.image && urls[a.image] ? (
                  // eslint-disable-next-line @next/next/no-img-element -- fotos de contenido, ya optimizadas en el pipeline
                  <img src={urls[a.image]} alt={a.name} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                ) : null}
                <div className="flex items-center gap-3 p-4">
                  <span className="grid size-8 flex-none place-items-center rounded-full bg-[var(--l-ink)] text-[13px] font-semibold text-[var(--l-bg)]">
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span className="text-[16px]">{a.name}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[13px] text-[var(--l-muted)]">Las letras son las del plano.</p>
        </section>
      ) : null}

      <footer className="border-t border-[var(--l-line)] px-5 py-8 text-center text-[13px] text-[var(--l-muted)]">
        {p.notice} · Hecho con{' '}
        <Link href="/" className="underline underline-offset-4">
          Antesala
        </Link>
      </footer>

      {/* barra de abajo en el celular: siempre se puede escoger o escribir (regla 4) */}
      {!lote ? (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-[var(--l-line)] bg-[var(--l-panel)] px-4 py-3 lg:hidden">
          <p className="min-w-0 flex-1 text-[13px] leading-tight">
            <strong className="block text-[15px] font-semibold">{libres.length} lotes disponibles</strong>
            {desde ? <span className="text-[var(--l-muted)]">desde {millones(desde)}</span> : null}
          </p>
          <a
            href={wa(`Hola, quiero información de los lotes de ${p.name}.`)}
            className="grid size-11 flex-none place-items-center rounded-full border border-[var(--l-line)]"
            aria-label="Escribir por WhatsApp"
          >
            <MessageCircle className="size-5" />
          </a>
          <button
            type="button"
            onClick={() => document.getElementById('loteo')?.scrollIntoView({ behavior: 'smooth' })}
            className="min-h-11 rounded-full bg-[var(--l-accent)] px-5 text-[15px] font-medium text-[var(--l-accentInk)]"
          >
            Escoger lote
          </button>
        </div>
      ) : null}
    </div>
  );
}

function fraseSeparar(proyecto: string, l: Lote) {
  return l.status === 'vendido'
    ? `Hola, vi que el lote ${l.code} de ${proyecto} está vendido. ¿Hay alguno parecido disponible (${m2(l.areaM2)}, vista ${l.view.toLowerCase()})?`
    : `Hola, me interesa separar el lote ${l.code} (${l.name}) de ${proyecto}, de ${m2(l.areaM2)}. ¿Sigue disponible?`;
}

function Ficha({ lote: l, onClose, waHref }: { lote: Lote; onClose: () => void; waHref: string }) {
  const e = ESTADO[l.status];
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[12px] tracking-[0.16em] text-[var(--l-muted)] uppercase">
            Lote {l.code} · Manzana {l.manzana.replace(/\D/g, '')}
          </p>
          <h3 className="mt-1 font-[family-name:var(--font-italiana)] text-[32px] leading-tight">{l.name}</h3>
        </div>
        <button type="button" onClick={onClose} aria-label="Cerrar la ficha" className="grid size-10 flex-none place-items-center rounded-full border border-[var(--l-line)]">
          <X className="size-4" />
        </button>
      </div>
      <p className="mt-2 inline-flex items-center gap-2 text-[14px]">
        <span aria-hidden className="size-2.5 rounded-full" style={{ background: e.color }} />
        {e.label}
      </p>
      {l.status === 'vendido' ? (
        <p className="mt-4 text-[15px] leading-relaxed text-[var(--l-muted)]">Este lote ya tiene dueño. Le contamos cuáles se le parecen.</p>
      ) : (
        <>
          <p className="mt-4 text-[30px] font-medium tabular-nums">{cop(l.priceCOP)}</p>
          <p className="text-[13px] text-[var(--l-muted)]">{cop(Math.round(l.priceCOP / l.areaM2))} por m²</p>
        </>
      )}
      <dl className="mt-5 grid grid-cols-3 gap-px overflow-hidden rounded-[2px] border border-[var(--l-line)] bg-[var(--l-line)] text-center">
        {[
          ['Área', m2(l.areaM2)],
          ['Frente × fondo', `${l.frontM} × ${l.depthM} m`],
          ['Vista', l.view],
        ].map(([k, v]) => (
          <div key={k} className="bg-[var(--l-panel)] px-2 py-3">
            <dt className="text-[10px] tracking-[0.14em] text-[var(--l-muted)] uppercase">{k}</dt>
            <dd className="mt-1 text-[15px] font-medium tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {l.tags.length ? (
        <ul className="mt-4 flex flex-wrap gap-2">
          {l.tags.map((t) => (
            <li key={t} className="rounded-full border border-[var(--l-line)] px-3 py-1 text-[13px]">
              {t}
            </li>
          ))}
        </ul>
      ) : null}
      <a
        href={waHref}
        target="_blank"
        rel="noreferrer"
        className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--l-accent)] px-5 text-[15px] font-medium text-[var(--l-accentInk)]"
      >
        <MessageCircle className="size-4" />
        {l.status === 'vendido' ? 'Preguntar por uno parecido' : l.status === 'separado' ? 'Preguntar si se libera' : 'Separar este lote'}
      </a>
      <p className="mt-3 text-center text-[12px] text-[var(--l-muted)]">Le responde la sala de ventas por WhatsApp</p>
    </div>
  );
}
