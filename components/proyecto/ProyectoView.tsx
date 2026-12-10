'use client';

import Link from 'next/link';
import type { Route } from 'next';
import { MessageCircle, Move3d, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import type { Proyecto, ProyectoUnit } from '@/lib/proyecto';
import { unitNoun } from '@/lib/unit-noun';

import { cop, m2, millones, STATUS, waSeparar } from './estado';
import { Ficha } from './Ficha';

const PRICE_CAPS = [
  { label: 'Cualquier precio', max: Infinity },
  { label: 'Hasta $350 millones', max: 350e6 },
  { label: 'Hasta $500 millones', max: 500e6 },
  { label: 'Hasta $800 millones', max: 800e6 },
];

/**
 * Proyecto sobre planos (preventa, D-109). Se entra como comprador: la torre con lo que queda,
 * un piso con sus apartamentos por estado, y la ficha de cada uno con su plano, su vista, la cuota
 * inicial y "Separar" por WhatsApp. Hasta 3 apartamentos se comparan en una tabla.
 */
export function ProyectoView({ p, urls, guiada }: { p: Proyecto; urls: Record<string, string>; guiada?: Route }) {
  const N = unitNoun(p);
  const groups = useMemo(() => [...new Set(Object.values(p.tipos).map((t) => t.group))], [p]);
  const [group, setGroup] = useState<string | null>(null);
  const [cap, setCap] = useState(0);
  const [onlyFree, setOnlyFree] = useState(false);
  const firstFree = p.units.find((u) => u.status === 'disponible')?.floor ?? p.units[0]!.floor;
  const [floor, setFloor] = useState(firstFree);
  const [open, setOpen] = useState<ProyectoUnit | null>(null);
  const [compare, setCompare] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);

  const matches = (u: ProyectoUnit) =>
    (!group || p.tipos[u.tipo]!.group === group) && u.priceCOP <= PRICE_CAPS[cap]!.max && (!onlyFree || u.status === 'disponible');
  const total = p.units.length;
  const free = p.units.filter((u) => u.status === 'disponible').length;
  const shown = p.units.filter(matches).length;
  const fromPrice = Math.min(...p.units.filter((u) => u.status !== 'vendido').map((u) => u.priceCOP));
  const toggleCompare = (id: string) =>
    setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? [...c.slice(1), id] : [...c, id]));
  const waVentas = `https://wa.me/${p.whatsapp}?text=${encodeURIComponent(`Hola, quiero información del proyecto ${p.name}.`)}`;

  return (
    <main className="min-h-dvh bg-[#f4f1ea] pb-24 text-[#1c1b19] md:pb-0">
      <div className="bg-[#1c1b19] px-4 py-2 text-center text-[11px] tracking-wide text-[#f4f1ea]/85">{p.notice}</div>

      {/* portada: la torre dibujada, como un plano (el proyecto todavía es eso) */}
      <section className="relative overflow-hidden bg-[#16233b] text-[#f4f1ea]">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.13]"
          style={{ backgroundImage: 'linear-gradient(#9fb6d9 1px, transparent 1px), linear-gradient(90deg, #9fb6d9 1px, transparent 1px)', backgroundSize: '28px 28px' }}
        />
        <div className="relative mx-auto grid max-w-5xl gap-6 px-5 pb-10 pt-10 md:grid-cols-[1.2fr_1fr] md:items-end md:pt-16">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#f4f1ea]/70">
              {p.city} · {p.area}
            </p>
            <h1 className="mt-2 font-display text-6xl leading-none md:text-8xl">{p.name}</h1>
            <p className="mt-2 text-xl text-[#f4f1ea]/90">{p.tagline}</p>
            <dl className="mt-6 flex gap-8">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.16em] text-[#f4f1ea]/60">{N.Many}</dt>
                <dd className="font-display text-4xl">{total}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.16em] text-[#f4f1ea]/60">Disponibles</dt>
                <dd className="font-display text-4xl text-[#bfe0ae]">{free}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.16em] text-[#f4f1ea]/60">Desde</dt>
                <dd className="whitespace-nowrap font-display text-4xl">${Math.round(fromPrice / 1e6)} M</dd>
              </div>
            </dl>
            <p className="mt-3 text-sm text-[#f4f1ea]/70">{p.delivery}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              {/* primero la experiencia: recorrer la torre (vista guiada) */}
              {guiada ? (
                <Link href={guiada} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#e3c48f] px-6 text-sm font-semibold tracking-wide text-[#1c1b19]">
                  <Move3d className="h-4 w-4" aria-hidden /> Recorrer la torre
                </Link>
              ) : null}
              <a
                href="#torre"
                className={guiada ? 'inline-flex min-h-12 items-center rounded-full border border-[#f4f1ea]/50 px-6 text-sm font-medium tracking-wide' : 'inline-flex min-h-12 items-center rounded-full bg-[#f4f1ea] px-6 text-sm font-medium tracking-wide text-[#1c1b19]'}
              >
                Escoger mi {N.one}
              </a>
              <a
                href={waVentas}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center gap-2 rounded-full border border-[#f4f1ea]/50 px-6 text-sm font-medium tracking-wide"
              >
                <MessageCircle className="h-4 w-4" aria-hidden /> Hablar con la sala de ventas
              </a>
            </div>
          </div>
          <TorreDibujo p={p} />
        </div>
      </section>

      {/* la torre y el piso */}
      <section id="torre" className="mx-auto max-w-5xl scroll-mt-2 px-5 pt-12">
        <h2 className="font-display text-3xl md:text-4xl">Escoja su piso y su {N.one}</h2>
        <p className="mt-2 text-sm text-black/65">Toque un piso de la torre para ver su planta. Lo vendido ya no se puede abrir.</p>

        <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Filtros">
          {[null, ...groups].map((g) => (
            <button
              key={g ?? 'todas'}
              type="button"
              aria-pressed={group === g}
              onClick={() => setGroup(g)}
              className={`min-h-11 rounded-full border px-4 text-sm ${group === g ? 'border-[#1c1b19] bg-[#1c1b19] text-[#f4f1ea]' : 'border-[#d9d3c7] bg-white/60'}`}
            >
              {g ?? 'Todas'}
            </button>
          ))}
          <select
            value={cap}
            onChange={(e) => setCap(Number(e.target.value))}
            aria-label="Rango de precio"
            className="min-h-11 rounded-full border border-[#d9d3c7] bg-white/60 px-4 text-sm"
          >
            {PRICE_CAPS.map((c, i) => (
              <option key={c.label} value={i}>
                {c.label}
              </option>
            ))}
          </select>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#d9d3c7] bg-white/60 px-4 text-sm">
            <input type="checkbox" checked={onlyFree} onChange={(e) => setOnlyFree(e.target.checked)} className="h-4 w-4 accent-[#3f7a4a]" />
            Ver solo disponibles
          </label>
        </div>
        <p className="mt-2 text-xs text-black/55" aria-live="polite">
          {shown === total ? `${total} ${N.many}` : `${shown} de ${total} ${N.many} con estos filtros`}
        </p>

        <div className="mt-5 grid gap-6 md:grid-cols-[300px_1fr] md:items-start">
          <Torre p={p} floor={floor} onFloor={setFloor} matches={matches} />
          <Planta p={p} floor={floor} matches={matches} onOpen={setOpen} compare={compare} />
        </div>
        <Leyenda />
      </section>

      <footer className="mx-auto max-w-5xl px-5 pb-10 pt-12 text-center text-xs text-black/50">{p.notice}. Con tecnología de Antesala.</footer>

      {/* siempre a la mano (regla 4): sala de ventas y, si hay, la comparación */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-[#d9d3c7] bg-[#f4f1ea]/95 px-4 py-3 backdrop-blur md:inset-x-auto md:bottom-5 md:right-5 md:rounded-full md:border md:px-2 md:py-2 md:shadow-lg">
        {compare.length ? (
          <button
            type="button"
            onClick={() => setShowCompare(true)}
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full border border-[#1c1b19] px-5 text-sm font-medium md:flex-none"
          >
            Comparar ({compare.length})
          </button>
        ) : null}
        <a
          href={waVentas}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#1c1b19] px-5 text-sm font-medium text-[#f4f1ea] md:flex-none"
        >
          <MessageCircle className="h-4 w-4" aria-hidden /> Sala de ventas
        </a>
      </div>

      {open ? (
        <Ficha p={p} u={open} urls={urls} comparing={compare.includes(open.id)} onCompare={() => toggleCompare(open.id)} onClose={() => setOpen(null)} />
      ) : null}
      {showCompare ? (
        <Comparar
          p={p}
          ids={compare}
          onRemove={(id) => setCompare((c) => c.filter((x) => x !== id))}
          onOpen={(u) => {
            setShowCompare(false);
            setOpen(u);
          }}
          onClose={() => setShowCompare(false)}
        />
      ) : null}
    </main>
  );
}

/** La torre de la portada, en líneas de plano (decorativa). */
function TorreDibujo({ p }: { p: Proyecto }) {
  const n = p.building.floors;
  const fh = 18;
  const w = 120;
  const h = n * fh;
  return (
    <svg viewBox={`-40 -24 ${w + 80} ${h + 44}`} className="mx-auto h-64 w-auto md:h-80" aria-hidden>
      <g fill="none" stroke="#cfe0f7" strokeWidth={1}>
        <rect x={0} y={0} width={w} height={h} strokeWidth={1.6} />
        {Array.from({ length: n - 1 }, (_, i) => (
          <line key={i} x1={0} x2={w} y1={(i + 1) * fh} y2={(i + 1) * fh} strokeOpacity={0.6} />
        ))}
        {[30, 60, 90].map((x) => (
          <line key={x} x1={x} x2={x} y1={0} y2={h - 2 * fh} strokeOpacity={0.35} />
        ))}
        <rect x={44} y={h - fh + 4} width={32} height={fh - 4} strokeOpacity={0.8} />
        <line x1={-36} x2={w + 36} y1={h} y2={h} strokeWidth={1.4} />
        <path d={`M ${w * 0.25} 0 V -10 H ${w * 0.75} V 0`} strokeOpacity={0.7} />
      </g>
      <g fill="#cfe0f7" fontSize={7} fontFamily="ui-monospace, monospace" opacity={0.8}>
        <text x={w + 8} y={4}>+{(n * p.building.floorHeightM).toFixed(1)} m</text>
        <text x={w + 8} y={h}>±0,0</text>
        <text x={0} y={h + 16}>{p.building.width.toLocaleString('es-CO')} m</text>
      </g>
    </svg>
  );
}

/** La torre por pisos: cada apartamento es una celda del color de su estado. */
function Torre({ p, floor, onFloor, matches }: { p: Proyecto; floor: number; onFloor: (n: number) => void; matches: (u: ProyectoUnit) => boolean }) {
  const floors = [...p.floors].sort((a, b) => b.n - a.n);
  return (
    <div className="rounded-2xl border border-[#d9d3c7] bg-white/50 p-3" role="group" aria-label="Pisos de la torre">
      {floors.map((f) => {
        const us = p.units.filter((u) => u.floor === f.n);
        const freeHere = us.filter((u) => u.status === 'disponible').length;
        const on = f.n === floor;
        if (f.common)
          return (
            <div key={f.n} className="flex min-h-9 items-center gap-2 border-t border-[#d9d3c7]/70 px-1 text-[11px] text-black/45">
              <span className="w-6 text-right tabular-nums">{f.n}</span>
              <span className="truncate">{f.name}</span>
            </div>
          );
        return (
          <button
            key={f.n}
            type="button"
            onClick={() => {
              onFloor(f.n);
              if (window.innerWidth < 768) setTimeout(() => document.getElementById('planta')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
            }}
            aria-pressed={on}
            aria-label={`Piso ${f.n}: ${freeHere} disponibles de ${us.length}`}
            className={`flex min-h-9 w-full items-center gap-2 rounded-md px-1 py-1 text-left ${on ? 'bg-[#1c1b19] text-[#f4f1ea]' : 'hover:bg-black/5'}`}
          >
            <span className="w-6 text-right text-xs tabular-nums">{f.n}</span>
            <span className="flex flex-1 gap-1">
              {us.map((u) => (
                <span
                  key={u.id}
                  className="h-5 flex-1 rounded-sm transition-opacity"
                  style={{ background: STATUS[u.status].fill, outline: `1px solid ${STATUS[u.status].dot}`, opacity: matches(u) ? 1 : 0.22 }}
                />
              ))}
            </span>
            <span className={`w-16 text-right text-[11px] ${on ? 'text-[#f4f1ea]/80' : 'text-black/50'}`}>{freeHere ? `${freeHere} libre${freeHere > 1 ? 's' : ''}` : 'vendido'}</span>
          </button>
        );
      })}
    </div>
  );
}

/** La planta del piso escogido: los apartamentos por estado, el punto fijo y el norte. */
function Planta({
  p,
  floor,
  matches,
  onOpen,
  compare,
}: {
  p: Proyecto;
  floor: number;
  matches: (u: ProyectoUnit) => boolean;
  onOpen: (u: ProyectoUnit) => void;
  compare: string[];
}) {
  const us = p.units.filter((u) => u.floor === floor);
  const ph = us.some((u) => u.tipo === 'penthouse');
  const { width: W, depth: H } = p.building;
  const [cx, cy, cw, ch] = p.plan.core;
  return (
    <div id="planta" className="scroll-mt-4">
      <h3 className="font-display text-2xl">Piso {floor}</h3>
      <svg viewBox={`-1 -1.6 ${W + 2} ${H + 2.6}`} className="mt-2 w-full rounded-2xl bg-white" role="group" aria-label={`Planta del piso ${floor}`}>
        {(ph ? p.plan.corridors.ph : p.plan.corridors.std).map((r, i) => (
          <rect key={i} x={r[0]} y={r[1]} width={r[2]} height={r[3]} fill="#efebe3" />
        ))}
        <rect x={cx} y={cy} width={cw} height={ch} fill="#d9d3c7" />
        <text x={cx + cw / 2} y={cy + ch / 2 + 0.14} textAnchor="middle" fontSize={0.42} fill="#6b665c">
          Ascensores
        </text>
        {us.map((u) => {
          const st = STATUS[u.status];
          const ok = matches(u);
          const canOpen = u.status !== 'vendido';
          const [bx, by, bw, bh] = u.rects[0]!;
          const label = { x: bx + bw / 2, y: by + bh / 2 };
          return (
            <g
              key={u.id}
              role={canOpen ? 'button' : undefined}
              tabIndex={canOpen ? 0 : undefined}
              aria-label={`${unitNoun(p).One} ${u.id}, ${p.tipos[u.tipo]!.name}, ${m2(u.areaM2)}, ${st.label}${canOpen ? `, ${cop(u.priceCOP)}` : ''}`}
              onClick={canOpen ? () => onOpen(u) : undefined}
              onKeyDown={canOpen ? (e) => (e.key === 'Enter' || e.key === ' ') && onOpen(u) : undefined}
              className={canOpen ? 'cursor-pointer outline-none [&:focus-visible>rect]:stroke-[#7d5f3b] [&:focus-visible>rect]:[stroke-width:0.25]' : undefined}
              opacity={ok ? 1 : 0.28}
            >
              {u.rects.map((r, i) => (
                <rect key={i} x={r[0]} y={r[1]} width={r[2]} height={r[3]} fill={st.fill} />
              ))}
              {u.rects.map((r, i) => (
                <rect key={`s${i}`} x={r[0]} y={r[1]} width={r[2]} height={r[3]} fill="none" stroke="#1c1b19" strokeWidth={0.08} />
              ))}
              <text x={label.x} y={label.y - 0.35} textAnchor="middle" fontSize={0.62} fontWeight={600} fill={st.ink}>
                {u.id}
                {compare.includes(u.id) ? ' ✓' : ''}
              </text>
              <text x={label.x} y={label.y + 0.35} textAnchor="middle" fontSize={0.42} fill={st.ink}>
                {p.tipos[u.tipo]!.name}
              </text>
              <text x={label.x} y={label.y + 0.95} textAnchor="middle" fontSize={0.42} fill={st.ink}>
                {u.status === 'vendido' ? 'Vendido' : `${m2(u.areaM2)} · ${millones(u.priceCOP).replace(' millones', ' M')}`}
              </text>
            </g>
          );
        })}
        <rect x={0} y={0} width={W} height={H} fill="none" stroke="#1c1b19" strokeWidth={0.18} />
        <g transform={`translate(${W + 0.45} -0.9)`} fill="#1c1b19">
          <path d="M 0 -0.5 L 0.28 0.3 L 0 0.15 L -0.28 0.3 Z" />
          <text y={0.85} textAnchor="middle" fontSize={0.45}>
            N
          </text>
        </g>
        <text x={W / 2} y={-0.55} textAnchor="middle" fontSize={0.4} fill="#6b665c">
          Norte · Cerros al oriente (derecha)
        </text>
      </svg>
      <p className="mt-2 text-xs text-black/55">Toque uno para ver su ficha.</p>
    </div>
  );
}

function Leyenda() {
  return (
    <div className="mt-4 flex flex-wrap gap-4 text-xs text-black/65">
      {Object.values(STATUS).map((s) => (
        <span key={s.label} className="flex items-center gap-1.5">
          <i className="h-3 w-3 rounded-sm" style={{ background: s.fill, outline: `1px solid ${s.dot}` }} />
          {s.label}
        </span>
      ))}
    </div>
  );
}

/** Hasta 3 apartamentos lado a lado. */
function Comparar({
  p,
  ids,
  onRemove,
  onOpen,
  onClose,
}: {
  p: Proyecto;
  ids: string[];
  onRemove: (id: string) => void;
  onOpen: (u: ProyectoUnit) => void;
  onClose: () => void;
}) {
  const us = ids.map((id) => p.units.find((u) => u.id === id)!).filter(Boolean);
  const rows: [string, (u: ProyectoUnit) => string][] = [
    ['Tipología', (u) => p.tipos[u.tipo]!.name],
    ['Piso', (u) => String(u.floor)],
    ['Área construida', (u) => m2(u.areaM2)],
    ['Alcobas', (u) => String(p.tipos[u.tipo]!.alcobas)],
    ['Baños', (u) => String(p.tipos[u.tipo]!.banos)],
    ['Vista', (u) => u.view],
    ['Orientación', (u) => u.orientation[0]!.toUpperCase() + u.orientation.slice(1)],
    ['Precio de ejemplo', (u) => cop(u.priceCOP)],
    ['Precio por m²', (u) => cop(Math.round(u.priceCOP / u.areaM2))],
    ['Estado', (u) => STATUS[u.status].label],
  ];
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label="Comparar">
      <button type="button" aria-label="Cerrar" onClick={onClose} className="absolute inset-0 bg-black/40" />
      <div className="relative max-h-[90dvh] w-full max-w-3xl overflow-auto rounded-t-2xl bg-[#f4f1ea] p-5 text-[#1c1b19] animate-in slide-in-from-bottom md:rounded-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-3xl">Comparar</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5">
            <X className="h-5 w-5" />
          </button>
        </div>
        {us.length ? (
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr>
                <th className="w-28" />
                {us.map((u) => (
                  <th key={u.id} className="px-2 pb-2 text-left align-bottom">
                    <button type="button" onClick={() => onOpen(u)} className="font-display text-2xl underline decoration-[#7d5f3b]/40 underline-offset-4">
                      {u.id}
                    </button>
                    <button type="button" onClick={() => onRemove(u.id)} className="ml-1 text-xs text-black/45 underline">
                      quitar
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([k, f]) => (
                <tr key={k} className="border-t border-[#d9d3c7]">
                  <th className="py-2 pr-2 text-left text-[11px] font-normal uppercase tracking-[0.1em] text-black/50">{k}</th>
                  {us.map((u) => (
                    <td key={u.id} className="px-2 py-2">
                      {f(u)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-[#d9d3c7]">
                <th />
                {us.map((u) => (
                  <td key={u.id} className="px-2 pt-3">
                    {u.status !== 'vendido' ? (
                      <a href={waSeparar(p, u)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-full bg-[#1c1b19] px-4 text-xs font-medium text-[#f4f1ea]">
                        Separar
                      </a>
                    ) : null}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        ) : (
          <p className="mt-4 text-sm text-black/60">No hay nada para comparar.</p>
        )}
      </div>
    </div>
  );
}
