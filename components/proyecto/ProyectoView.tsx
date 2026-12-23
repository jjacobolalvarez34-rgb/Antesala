'use client';

import Link from 'next/link';
import type { Route } from 'next';
import { Box, ChevronDown, MessageCircle, Move3d, Rotate3d, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { VolverAntesala } from '@/components/brand/VolverAntesala';
import { useLang, useT } from '@/components/i18n/Lang';
import { LangSwitch } from '@/components/i18n/LangSwitch';
import type { Proyecto, ProyectoUnit } from '@/lib/proyecto';
import { temaDe, temaVars } from '@/lib/proyecto-tema';
import type { PlanGeometry } from '@/lib/types';
import { unitNoun } from '@/lib/unit-noun';
import { aplicarCambios, leerInventario, type Cambio } from '@/lib/inventario';

import { cop, m2, millones, STATUS, waSeparar } from './estado';
import { Ficha, type FichaTab } from './Ficha';

const PRICE_CAPS = [
  { label: 'Cualquier precio', max: Infinity },
  { label: 'Hasta $350 millones', max: 350e6 },
  { label: 'Hasta $500 millones', max: 500e6 },
  { label: 'Hasta $800 millones', max: 800e6 },
];

/** clases que se repiten: vidrio ahumado, botón principal y botón de vidrio */
const PANEL = 'rounded-2xl border border-[color:var(--p-line)] bg-[color:var(--p-panel)] backdrop-blur-md';
const BTN_MAIN = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[color:var(--p-cta)] px-6 text-sm font-medium tracking-wide text-[color:var(--p-ctaInk)] transition-transform hover:-translate-y-px';
const BTN_GLASS = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[color:var(--p-line)] bg-[color:var(--p-panel)] px-6 text-sm font-medium tracking-wide backdrop-blur-md transition-colors hover:border-[color:var(--p-accent)]';
/** los tres botones de cada tipo caben en una fila en el celular */
const BTN_CARTA = 'min-h-11! whitespace-nowrap px-4! max-md:flex-1 max-md:gap-1.5! max-md:px-2! max-md:text-[13px]! max-md:tracking-normal!';
const EYEBROW = 'text-[11px] uppercase tracking-[0.22em] text-[color:var(--p-muted)]';

/**
 * Proyecto sobre planos (preventa, D-109; diseño "noche de vidrio", D-111). Se entra como comprador:
 * la torre de vidrio con cada unidad como una ventana (encendida si está disponible), cómo es por dentro
 * (fotos, 3D y 360°), un piso con sus unidades por estado y la ficha de cada una con su plano, su vista,
 * la cuota inicial y "Separar" por WhatsApp. Hasta 3 se comparan en una tabla.
 */
type ViewProps = { p: Proyecto; urls: Record<string, string>; plans: Record<string, PlanGeometry>; guiada?: Route };

/** la página sale de proyecto.json y, al cargar, aplica el inventario que la sala de ventas guardó en su panel */
export function ProyectoView(props: ViewProps) {
  const [cambios, setCambios] = useState<Cambio[]>([]);
  useEffect(() => {
    let vivo = true;
    leerInventario(props.p.slug).then((c) => vivo && setCambios(c));
    return () => {
      vivo = false;
    };
  }, [props.p.slug]);
  const p = useMemo(() => (cambios.length ? { ...props.p, units: aplicarCambios(props.p.units, cambios) } : props.p), [props.p, cambios]);
  return <Vista {...props} p={p} />;
}

function Vista({ p, urls, plans, guiada }: ViewProps) {
  const N = unitNoun(p);
  const tr = useT();
  const tema = useMemo(() => temaVars(temaDe(p)), [p]);
  const groups = useMemo(() => [...new Set(Object.values(p.tipos).map((t) => t.group))], [p]);
  const [group, setGroup] = useState<string | null>(null);
  const [cap, setCap] = useState(0);
  const [onlyFree, setOnlyFree] = useState(false);
  const firstFree = p.units.find((u) => u.status === 'disponible')?.floor ?? p.units[0]!.floor;
  const [floor, setFloor] = useState(firstFree);
  const [open, setOpen] = useState<{ u: ProyectoUnit; tab?: FichaTab } | null>(null);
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
  const waVentas = `https://wa.me/${p.whatsapp}?text=${encodeURIComponent(tr('Hola, quiero información del proyecto {name}.', { name: p.name }))}`;
  const goFloor = (n: number) => {
    setFloor(n);
    window.setTimeout(() => document.getElementById(window.innerWidth < 768 ? 'planta' : 'torre')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
  };

  return (
    <main style={tema} className="min-h-dvh bg-[color:var(--p-bg)] pb-24 text-[color:var(--p-ink)] md:pb-0">
      <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 border-b border-[color:var(--p-line)] px-3 py-1 text-[11px] tracking-wide text-[color:var(--p-muted)] md:grid-cols-[1fr_auto_1fr] md:px-6">
        <VolverAntesala className="justify-self-start" srLabel={tr(': volver a la página de Antesala')} />
        <span className="order-last col-span-2 min-w-0 pb-1 text-center md:order-none md:col-span-1 md:pb-0">{p.notice}</span>
        {/* el selector usa los colores del hotel (bone, ink): aquí se los dan los de la página */}
        <span className="justify-self-end" style={{ '--hotel-base': 'var(--p-ink)', '--hotel-ink': 'var(--p-bg)' } as CSSProperties}>
          <LangSwitch />
        </span>
      </div>

      {/* portada: la torre de vidrio, cada ventana es una unidad */}
      <section className="relative flex min-h-[calc(100svh-34px)] flex-col overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_75%_10%,var(--p-bg2),transparent_60%)]" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
          style={{ backgroundImage: 'linear-gradient(var(--p-accent) 1px, transparent 1px), linear-gradient(90deg, var(--p-accent) 1px, transparent 1px)', backgroundSize: '56px 56px' }}
        />
        <div className="relative mx-auto grid w-full max-w-6xl flex-1 gap-4 px-5 pb-6 pt-10 md:grid-cols-[1.15fr_1fr] md:items-center md:gap-10 md:pt-12">
          <div className="proy-entra">
            <p className={EYEBROW}>
              {p.city} · {p.area}
            </p>
            <h1 className="mt-3 font-display text-[4.25rem] leading-[0.9] tracking-tight md:text-[7.5rem]">{p.name}</h1>
            <p className="mt-4 max-w-md text-lg text-[color:var(--p-ink)]/85 md:text-xl">{p.tagline}</p>
            <dl className="mt-8 grid max-w-md grid-cols-3 divide-x divide-[color:var(--p-line)] border-y border-[color:var(--p-line)]">
              {[
                [N.Many, String(total), undefined],
                [tr('Disponibles'), String(free), 'var(--p-free)'],
                [tr('Desde'), `$${Math.round(fromPrice / 1e6)} M`, undefined],
              ].map(([k, v, c]) => (
                <div key={k} className="px-3 py-3 first:pl-0">
                  <dt className={EYEBROW}>{k}</dt>
                  <dd className="mt-1 whitespace-nowrap font-display text-3xl tabular-nums md:text-4xl" style={c ? { color: c } : undefined}>
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-[color:var(--p-muted)]">{p.delivery}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {/* primero la experiencia: recorrer la torre (vista guiada) */}
              {guiada ? (
                <Link href={guiada} className={BTN_MAIN}>
                  <Move3d className="h-4 w-4" aria-hidden /> {tr('Recorrer la torre')}
                </Link>
              ) : null}
              <a href="#torre" className={guiada ? BTN_GLASS : BTN_MAIN}>
                {tr('Escoger mi {one}', { one: N.one })}
              </a>
            </div>
            <a href={waVentas} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm text-[color:var(--p-muted)] underline-offset-4 hover:text-[color:var(--p-ink)] hover:underline">
              <MessageCircle className="h-4 w-4" aria-hidden /> {tr('Hablar con la sala de ventas')}
            </a>
          </div>
          <TorreVidrio p={p} floor={floor} onFloor={goFloor} />
        </div>
        {/* sin cortes secos: un aviso que invita a bajar y lleva, deslizando, a los pisos */}
        <button
          type="button"
          onClick={() => document.getElementById('torre')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="proy-entra relative mx-auto mb-5 flex min-h-11 flex-col items-center gap-1 px-4 text-[11px] uppercase tracking-[0.24em] text-[color:var(--p-muted)] transition-colors [animation-delay:700ms] hover:text-[color:var(--p-ink)]"
        >
          {tr('Mire cada piso')}
          <ChevronDown className="proy-baja h-5 w-5" aria-hidden />
        </button>
        <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[color:var(--p-bg)]" />
      </section>

      {/* la foto principal: la torre en su entorno (si el proyecto la tiene) */}
      {p.cover && urls[p.cover.src] ? (
        <Revela className="mx-auto max-w-6xl px-5 pt-4 md:pt-8">
          <figure className="overflow-hidden rounded-[10px] border border-[color:var(--p-line)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urls[p.cover.src]} alt={p.cover.alt} width={1600} height={1000} loading="lazy" decoding="async" className="aspect-[4/5] w-full object-cover object-[47%_50%] sm:aspect-[16/10]" />
          </figure>
          <p className="mt-2 text-xs text-[color:var(--p-muted)]">{p.cover.alt}</p>
        </Revela>
      ) : null}

      {/* cómo es por dentro: un tipo por tarjeta, con su 3D y su 360° */}
      <Tipos p={p} urls={urls} plans={plans} onOpen={(u, tab) => setOpen({ u, tab })} />

      {/* la torre y el piso */}
      <Revela id="torre" className="mx-auto max-w-6xl scroll-mt-4 px-5 pt-16 md:pt-24">
        <p className={EYEBROW}>{tr('Disponibilidad')}</p>
        <h2 className="mt-2 font-display text-4xl md:text-5xl">{tr('Escoja su piso y su {one}', { one: N.one })}</h2>
        <p className="mt-2 text-sm text-[color:var(--p-muted)]">{tr('Toque un piso para ver su planta. Lo vendido ya no se puede abrir.')}</p>

        <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label={tr('Filtros')}>
          {[null, ...groups].map((g) => (
            <button
              key={g ?? 'todas'}
              type="button"
              aria-pressed={group === g}
              onClick={() => setGroup(g)}
              className={`min-h-11 rounded-full border px-4 text-sm transition-colors max-md:px-3 max-md:text-[13px] ${group === g ? 'border-[color:var(--p-cta)] bg-[color:var(--p-cta)] text-[color:var(--p-ctaInk)]' : 'border-[color:var(--p-line)] bg-[color:var(--p-panel)] hover:border-[color:var(--p-accent)]'}`}
            >
              {g ?? tr('Todas')}
            </button>
          ))}
          <select
            value={cap}
            onChange={(e) => setCap(Number(e.target.value))}
            aria-label={tr('Rango de precio')}
            className="min-h-11 rounded-full border border-[color:var(--p-line)] bg-[color:var(--p-bg2)] px-4 text-sm max-md:px-3 max-md:text-[13px]"
          >
            {PRICE_CAPS.map((c, i) => (
              <option key={c.label} value={i}>
                {tr(c.label)}
              </option>
            ))}
          </select>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[color:var(--p-line)] bg-[color:var(--p-panel)] px-4 text-sm max-md:px-3 max-md:text-[13px]">
            <input type="checkbox" checked={onlyFree} onChange={(e) => setOnlyFree(e.target.checked)} className="h-4 w-4 accent-[color:var(--p-free)]" />
            {tr('Solo disponibles')}
          </label>
        </div>
        <p className="mt-2 text-xs text-[color:var(--p-muted)]" aria-live="polite">
          {shown === total ? `${total} ${N.many}` : tr('{shown} de {total} {many} con estos filtros', { shown, total, many: N.many })}
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-[300px_1fr] md:items-start">
          <Torre p={p} floor={floor} onFloor={setFloor} matches={matches} />
          <Planta p={p} floor={floor} matches={matches} onOpen={(u) => setOpen({ u })} compare={compare} />
        </div>
        <Leyenda />
      </Revela>

      <footer className="mx-auto mt-16 max-w-6xl border-t border-[color:var(--p-line)] px-5 py-8 text-center text-xs text-[color:var(--p-muted)]">
        {p.notice}. {tr('Con tecnología de Antesala.')}
      </footer>

      {/* siempre a la mano (regla 4): sala de ventas y, si hay, la comparación */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-[color:var(--p-line)] bg-[color:var(--p-bg)]/85 px-4 py-3 backdrop-blur-lg md:inset-x-auto md:bottom-5 md:right-5 md:rounded-full md:border md:px-2 md:py-2 md:shadow-[0_20px_50px_-20px_rgb(0_0_0/0.8)]">
        {compare.length ? (
          <button type="button" onClick={() => setShowCompare(true)} className={`${BTN_GLASS} flex-1 md:flex-none`}>
            {tr('Comparar')} ({compare.length})
          </button>
        ) : null}
        <a href={waVentas} target="_blank" rel="noopener noreferrer" className={`${BTN_MAIN} flex-1 md:flex-none`}>
          <MessageCircle className="h-4 w-4" aria-hidden /> {tr('Sala de ventas')}
        </a>
      </div>

      {open ? (
        <Ficha
          key={open.u.id}
          p={p}
          u={open.u}
          urls={urls}
          plan={open.u.variant ? plans[open.u.variant] : undefined}
          initialTab={open.tab}
          style={tema}
          comparing={compare.includes(open.u.id)}
          onCompare={() => toggleCompare(open.u.id)}
          onClose={() => setOpen(null)}
        />
      ) : null}
      {showCompare ? (
        <Comparar
          p={p}
          ids={compare}
          onRemove={(id) => setCompare((c) => c.filter((x) => x !== id))}
          onOpen={(u) => {
            setShowCompare(false);
            setOpen({ u });
          }}
          onClose={() => setShowCompare(false)}
        />
      ) : null}
    </main>
  );
}

/**
 * La torre de la portada, de vidrio y en volumen (frente y costado). Cada ventana del frente es una
 * unidad: encendida si está disponible, ámbar si está separada y oscura si se vendió. Al entrar, los
 * pisos se encienden de abajo hacia arriba y un reflejo cruza el vidrio. Tocar un piso lo abre abajo.
 */
function TorreVidrio({ p, floor, onFloor }: { p: Proyecto; floor: number; onFloor: (n: number) => void }) {
  const tr = useT();
  const [on, setOn] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const t = window.setTimeout(() => setOn(true), 150);
    return () => window.clearTimeout(t);
  }, []);
  const floors = [...p.floors].sort((a, b) => a.n - b.n);
  const n = floors.length;
  const W = 150;
  const fh = 20;
  const H = n * fh;
  // el costado, en escorzo: más angosto y subiendo hacia la derecha
  const D = 46;
  const rise = 16;
  const side = `matrix(${D / 60} ${-rise / 60} 0 1 ${W} 0)`;
  const shown = hover ?? floor;
  const info = (() => {
    const us = p.units.filter((u) => u.floor === shown);
    const f = floors.find((x) => x.n === shown);
    if (!f) return '';
    if (f.common) return `${tr('Piso {n}', { n: f.n })} · ${f.name}`;
    const libres = us.filter((u) => u.status === 'disponible').length;
    return `${tr('Piso {n}', { n: f.n })} · ${libres ? tr(libres > 1 ? '{n} disponibles' : '{n} disponible', { n: libres }) : tr('vendido')}`;
  })();
  const yOf = (k: number) => H - (k + 1) * fh;
  // la etiqueta del piso flota junto a él (Jacobo, 2026-12-09: "abajo no la ven si apuntan a los pisos de arriba")
  const VB = { x: -34, y: -40, w: W + D + 70, h: H + 70 };
  const kShown = floors.findIndex((f) => f.n === shown);
  const tagTop = kShown < 0 ? 0 : ((yOf(kShown) - VB.y) / VB.h) * 100;
  const tagLeft = ((W / 2 - VB.x) / VB.w) * 100;
  return (
    <figure className="proy-entra relative mx-auto w-full max-w-[min(420px,52svh)] [animation-delay:120ms]">
      <svg viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} className="h-auto w-full" role="group" aria-label={tr('La torre de {name}: {n} pisos. Toque un piso para verlo.', { name: p.name, n })}>
        <defs>
          <linearGradient id="pv-frente" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--p-glassHi)" />
            <stop offset="1" stopColor="var(--p-glass)" />
          </linearGradient>
          <linearGradient id="pv-reflejo" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <clipPath id="pv-clip">
            <rect x={0} y={0} width={W} height={H} />
          </clipPath>
        </defs>
        {/* sombra en el piso */}
        <ellipse cx={W / 2 + D / 2} cy={H + 6} rx={W * 0.8} ry={9} fill="#000" opacity={0.45} />
        {/* costado */}
        <g transform={side}>
          <rect x={0} y={0} width={60} height={H} fill="var(--p-glass)" stroke="var(--p-ink)" strokeOpacity={0.55} strokeWidth={1} />
          {floors.map((f, k) => (
            <g key={f.n}>
              <line x1={0} x2={60} y1={yOf(k)} y2={yOf(k)} stroke="var(--p-ink)" strokeOpacity={0.18} strokeWidth={0.8} />
              {[0, 1, 2].map((i) => (
                <rect key={i} x={4 + i * 19} y={yOf(k) + 3} width={15} height={fh - 6} fill="var(--p-bg)" opacity={0.55} />
              ))}
            </g>
          ))}
        </g>
        {/* frente */}
        <rect x={0} y={0} width={W} height={H} fill="url(#pv-frente)" />
        {floors.map((f, k) => {
          const y = yOf(k);
          const us = p.units.filter((u) => u.floor === f.n);
          const bays = f.common ? 1 : Math.max(us.length, 1);
          const bw = (W - 8) / bays;
          const active = f.n === shown;
          return (
            <g
              key={f.n}
              role="button"
              tabIndex={0}
              aria-label={f.common ? `${tr('Piso {n}', { n: f.n })}, ${f.name}` : tr('Piso {n}', { n: f.n })}
              onClick={() => onFloor(f.n)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onFloor(f.n)}
              onPointerEnter={() => setHover(f.n)}
              onPointerLeave={() => setHover((h) => (h === f.n ? null : h))}
              onFocus={() => setHover(f.n)}
              onBlur={() => setHover(null)}
              className="cursor-pointer outline-none"
            >
              <rect x={0} y={y} width={W} height={fh} fill="transparent" />
              {Array.from({ length: bays }, (_, i) => {
                const u = us[i];
                const lit = f.common || u?.status === 'disponible';
                const color = f.common ? 'var(--p-light)' : u?.status === 'separado' ? 'var(--p-reserved)' : lit ? 'var(--p-light)' : 'var(--p-bg)';
                return (
                  <rect
                    key={i}
                    x={4 + i * bw + 2}
                    y={y + 3}
                    width={bw - 4}
                    height={fh - 6}
                    style={{
                      fill: color,
                      opacity: on ? (lit || u?.status === 'separado' ? (f.common ? 0.55 : 0.85) : 0.5) : 0.08,
                      transition: `opacity 700ms ease ${k * 70 + i * 25}ms`,
                    }}
                  />
                );
              })}
              <line x1={0} x2={W} y1={y} y2={y} stroke="var(--p-ink)" strokeOpacity={0.35} strokeWidth={0.8} />
              {active ? <rect x={-1.5} y={y - 0.5} width={W + 3} height={fh + 1} fill="none" stroke="var(--p-accent)" strokeWidth={1.6} /> : null}
            </g>
          );
        })}
        {/* el reflejo que cruza el vidrio */}
        <g clipPath="url(#pv-clip)" pointerEvents="none">
          <rect className="proy-reflejo" x={-80} y={-20} width={70} height={H + 40} fill="url(#pv-reflejo)" transform="skewX(-18)" />
        </g>
        <rect x={0} y={0} width={W} height={H} fill="none" stroke="var(--p-ink)" strokeWidth={1.4} pointerEvents="none" />
        {/* remate: pérgola de la terraza */}
        <g stroke="var(--p-ink)" strokeOpacity={0.7} strokeWidth={1} pointerEvents="none">
          <line x1={W * 0.18} x2={W * 0.82} y1={-12} y2={-12} />
          {Array.from({ length: 9 }, (_, i) => (
            <line key={i} x1={W * 0.18 + (i * W * 0.64) / 8} x2={W * 0.18 + (i * W * 0.64) / 8} y1={-12} y2={0} />
          ))}
        </g>
        <line x1={-30} x2={W + D + 30} y1={H} y2={H} stroke="var(--p-ink)" strokeOpacity={0.5} strokeWidth={1} />
        <g fill="var(--p-muted)" fontSize={8} fontFamily="ui-monospace, monospace" pointerEvents="none">
          <text x={W + D + 6} y={-rise + 8}>+{(p.building.floors * p.building.floorHeightM).toFixed(1)} m</text>
          <text x={W + D + 6} y={H - rise / 2}>±0,0</text>
        </g>
      </svg>
      {/* aparece como humo junto al piso señalado, y se va y vuelve en cada piso nuevo */}
      {info ? (
        <span
          key={shown}
          aria-live="polite"
          className="proy-humo pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border border-[color:var(--p-line)] bg-[color:var(--p-bg)]/75 px-3.5 py-1.5 text-xs tabular-nums text-[color:var(--p-ink)] shadow-[0_10px_30px_-10px_rgb(0_0_0/0.8)] backdrop-blur-md"
          style={{ top: `${tagTop}%`, left: `${tagLeft}%` }}
        >
          {info}
        </span>
      ) : null}
      <figcaption className="mt-1 text-center text-xs text-[color:var(--p-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-2 w-3 rounded-[1px] bg-[color:var(--p-light)]" /> {tr('encendida, disponible')}
        </span>
      </figcaption>
    </figure>
  );
}

/** Cómo es por dentro: una tarjeta por tipo, con la foto, el área, desde cuánto y sus 3D y 360°. */
function Tipos({
  p,
  urls,
  plans,
  onOpen,
}: {
  p: Proyecto;
  urls: Record<string, string>;
  plans: Record<string, PlanGeometry>;
  onOpen: (u: ProyectoUnit, tab: FichaTab) => void;
}) {
  const N = unitNoun(p);
  const tr = useT();
  const tipos = Object.entries(p.tipos);
  return (
    <Revela id="por-dentro" className="mx-auto max-w-6xl scroll-mt-4 px-5 pt-10">
      <p className={EYEBROW}>{tr('Por dentro')}</p>
      <h2 className="mt-2 font-display text-4xl md:text-5xl">{tr('Así es cada {one}', { one: N.one })}</h2>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {tipos.map(([id, t]) => {
          const us = p.units.filter((u) => u.tipo === id);
          const libres = us.filter((u) => u.status === 'disponible');
          // la que se abre: la disponible más económica (si no queda ninguna, la primera)
          const best = [...libres].sort((a, b) => a.priceCOP - b.priceCOP)[0] ?? us[0];
          if (!best) return null;
          const v = best.variant ? p.variants?.[best.variant] : undefined;
          const has3d = !!(v?.model && urls[v.model] && best.variant && plans[best.variant]);
          const has360 = !!v?.spaces.some((s) => s.pano && urls[s.pano.src]);
          const cover = t.interiors[0];
          const areas = us.map((u) => u.areaM2);
          return (
            <article key={id} className={`${PANEL} group overflow-hidden`}>
              <button type="button" onClick={() => onOpen(best, 'Por dentro')} className="relative block w-full overflow-hidden text-left" aria-label={tr('Ver {name} por dentro', { name: t.name })}>
                {cover && urls[cover.src] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urls[cover.src]} alt={`${cover.label} · ${t.name} (${tr('imagen ilustrativa')})`} className="aspect-[16/10] w-full object-cover transition-transform duration-[1600ms] ease-out group-hover:scale-[1.04]" loading="lazy" />
                ) : (
                  <div className="flex aspect-[16/10] items-center justify-center bg-[color:var(--p-bg2)] text-xs text-[color:var(--p-muted)]">{tr('Imagen en preparación')}</div>
                )}
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[color:var(--p-bg)]/80 to-transparent" />
                <span className="absolute bottom-3 left-4 text-[11px] uppercase tracking-[0.2em] text-[color:var(--p-ink)]/90">
                  {libres.length ? tr(libres.length > 1 ? '{n} disponibles' : '{n} disponible', { n: libres.length }) : tr('Agotado')}
                </span>
              </button>
              <div className="p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-3xl">{t.name}</h3>
                  <p className="whitespace-nowrap text-sm text-[color:var(--p-muted)]">
                    {tr('desde')} <b className="font-display text-xl font-normal text-[color:var(--p-ink)]">{millones(Math.min(...(libres.length ? libres : us).map((u) => u.priceCOP))).replace(' millones', ' M')}</b>
                  </p>
                </div>
                <p className="mt-1 text-sm text-[color:var(--p-muted)]">
                  {m2(Math.min(...areas))}
                  {Math.max(...areas) > Math.min(...areas) ? ` ${tr('a')} ${m2(Math.max(...areas))}` : ''} · {tr(t.alcobas > 1 ? '{n} alcobas' : '{n} alcoba', { n: t.alcobas })} · {tr(t.banos > 1 ? '{n} baños' : '{n} baño', { n: t.banos })}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {has3d ? (
                    <button type="button" onClick={() => onOpen(best, '3D')} className={`${BTN_GLASS} ${BTN_CARTA}`}>
                      <Box className="h-4 w-4" aria-hidden /> {tr('Ver en 3D')}
                    </button>
                  ) : null}
                  {has360 ? (
                    <button type="button" onClick={() => onOpen(best, 'Por dentro')} className={`boton-360 inline-flex items-center justify-center gap-2 rounded-full border text-sm ${BTN_CARTA}`}>
                      <Rotate3d className="icono-360 h-4 w-4" aria-hidden /> {tr('Ver en 360°')}
                    </button>
                  ) : null}
                  <button type="button" onClick={() => onOpen(best, 'Plano')} className={`${BTN_GLASS} ${BTN_CARTA}`}>
                    {tr('Plano')}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </Revela>
  );
}

/** Una sección que entra suave (sube y aparece) cuando llega a la pantalla: sin cortes secos entre partes. */
function Revela({ id, className, children }: { id?: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={ref} id={id} data-on={on ? '' : undefined} className={`proy-revela ${className ?? ''}`}>
      {children}
    </section>
  );
}

/** La torre por pisos: cada unidad es una celda del color de su estado. */
function Torre({ p, floor, onFloor, matches }: { p: Proyecto; floor: number; onFloor: (n: number) => void; matches: (u: ProyectoUnit) => boolean }) {
  const tr = useT();
  const floors = [...p.floors].sort((a, b) => b.n - a.n);
  return (
    <div className={`${PANEL} p-3`} role="group" aria-label={tr('Pisos de la torre')}>
      {floors.map((f) => {
        const us = p.units.filter((u) => u.floor === f.n);
        const freeHere = us.filter((u) => u.status === 'disponible').length;
        const on = f.n === floor;
        if (f.common)
          return (
            <div key={f.n} className="flex min-h-9 items-center gap-2 border-t border-[color:var(--p-line)] px-1 text-[11px] text-[color:var(--p-muted)]">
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
            aria-label={tr('Piso {n}: {free} disponibles de {total}', { n: f.n, free: freeHere, total: us.length })}
            className={`flex min-h-9 w-full items-center gap-2 rounded-md px-1 py-1 text-left transition-colors ${on ? 'bg-[color:var(--p-cta)] text-[color:var(--p-ctaInk)]' : 'hover:bg-white/5'}`}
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
            <span className={`w-16 text-right text-[11px] ${on ? 'opacity-70' : 'text-[color:var(--p-muted)]'}`}>{freeHere ? tr(freeHere > 1 ? '{n} libres' : '{n} libre', { n: freeHere }) : tr('vendido')}</span>
          </button>
        );
      })}
    </div>
  );
}

/** La planta del piso escogido: las unidades por estado, el punto fijo y el norte. */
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
  const tr = useT();
  const us = p.units.filter((u) => u.floor === floor);
  const ph = us.some((u) => u.tipo === 'penthouse');
  const { width: W, depth: H } = p.building;
  const [cx, cy, cw, ch] = p.plan.core;
  return (
    <div id="planta" className="scroll-mt-4">
      <h3 className="font-display text-3xl">{tr('Piso {n}', { n: floor })}</h3>
      <svg viewBox={`-1 -1.6 ${W + 2} ${H + 2.6}`} className={`${PANEL} mt-3 w-full`} role="group" aria-label={tr('Planta del piso {n}', { n: floor })}>
        {(ph ? p.plan.corridors.ph : p.plan.corridors.std).map((r, i) => (
          <rect key={i} x={r[0]} y={r[1]} width={r[2]} height={r[3]} style={{ fill: 'var(--p-bg2)' }} />
        ))}
        <rect x={cx} y={cy} width={cw} height={ch} style={{ fill: 'var(--p-glass)' }} />
        <text x={cx + cw / 2} y={cy + ch / 2 + 0.14} textAnchor="middle" className="text-[0.56px] md:text-[0.42px]" style={{ fill: 'var(--p-muted)' }}>
          {tr('Ascensores')}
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
              aria-label={`${unitNoun(p).One} ${u.id}, ${p.tipos[u.tipo]!.name}, ${m2(u.areaM2)}, ${tr(st.label)}${canOpen ? `, ${cop(u.priceCOP)}` : ''}`}
              onClick={canOpen ? () => onOpen(u) : undefined}
              onKeyDown={canOpen ? (e) => (e.key === 'Enter' || e.key === ' ') && onOpen(u) : undefined}
              className={canOpen ? 'proy-unidad cursor-pointer outline-none' : undefined}
              opacity={ok ? 1 : 0.28}
            >
              {u.rects.map((r, i) => (
                <rect key={i} x={r[0]} y={r[1]} width={r[2]} height={r[3]} style={{ fill: st.fill }} />
              ))}
              {u.rects.map((r, i) => (
                <rect key={`s${i}`} className="proy-borde" x={r[0]} y={r[1]} width={r[2]} height={r[3]} fill="none" strokeWidth={0.06} style={{ stroke: st.dot }} />
              ))}
              <text x={label.x} y={label.y - 0.35} textAnchor="middle" className="text-[0.86px] md:text-[0.62px]" fontWeight={600} style={{ fill: 'var(--p-ink)' }}>
                {u.id}
                {compare.includes(u.id) ? ' ✓' : ''}
              </text>
              {/* en el celular el tipo no se lee a este tamaño: queda el número, el área y el precio */}
              <text x={label.x} y={label.y + 1.05} textAnchor="middle" fontSize={0.42} className="max-md:hidden" style={{ fill: 'var(--p-muted)' }}>
                {p.tipos[u.tipo]!.name}
              </text>
              <text x={label.x} y={label.y + 0.45} textAnchor="middle" className="text-[0.6px] md:text-[0.45px]" style={{ fill: st.ink }}>
                {u.status === 'vendido' ? tr('Vendido') : `${m2(u.areaM2)} · ${millones(u.priceCOP).replace(' millones', ' M')}`}
              </text>
            </g>
          );
        })}
        <rect x={0} y={0} width={W} height={H} fill="none" strokeWidth={0.12} style={{ stroke: 'var(--p-ink)' }} />
        <g transform={`translate(${W + 0.45} -0.9)`} style={{ fill: 'var(--p-ink)' }}>
          <path d="M 0 -0.5 L 0.28 0.3 L 0 0.15 L -0.28 0.3 Z" />
          <text y={0.85} textAnchor="middle" fontSize={0.45}>
            N
          </text>
        </g>
        <text x={W / 2} y={-0.55} textAnchor="middle" className="text-[0.58px] md:text-[0.4px]" style={{ fill: 'var(--p-muted)' }}>
          {tr('Norte · Cerros al oriente (derecha)')}
        </text>
      </svg>
      <p className="mt-2 text-xs text-[color:var(--p-muted)]">{tr('Toque una para ver su ficha.')}</p>
    </div>
  );
}

function Leyenda() {
  const tr = useT();
  return (
    <div className="mt-4 flex flex-wrap gap-4 text-xs text-[color:var(--p-muted)]">
      {Object.values(STATUS).map((s) => (
        <span key={s.label} className="flex items-center gap-1.5">
          <i className="h-3 w-3 rounded-sm" style={{ background: s.fill, outline: `1px solid ${s.dot}` }} />
          {tr(s.label)}
        </span>
      ))}
    </div>
  );
}

/** Hasta 3 unidades lado a lado. */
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
  const tr = useT();
  const lang = useLang();
  const us = ids.map((id) => p.units.find((u) => u.id === id)!).filter(Boolean);
  const rows: [string, (u: ProyectoUnit) => string][] = [
    ['Tipo', (u) => p.tipos[u.tipo]!.name],
    ['Piso', (u) => String(u.floor)],
    ['Área construida', (u) => m2(u.areaM2)],
    ['Alcobas', (u) => String(p.tipos[u.tipo]!.alcobas)],
    ['Baños', (u) => String(p.tipos[u.tipo]!.banos)],
    ['Vista', (u) => tr(u.view)],
    ['Orientación', (u) => tr(u.orientation[0]!.toUpperCase() + u.orientation.slice(1))],
    ['Precio de ejemplo', (u) => cop(u.priceCOP)],
    ['Precio por m²', (u) => cop(Math.round(u.priceCOP / u.areaM2))],
    ['Estado', (u) => tr(STATUS[u.status].label)],
  ];
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={tr('Comparar')}>
      <button type="button" aria-label={tr('Cerrar')} onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative max-h-[90dvh] w-full max-w-3xl overflow-auto rounded-t-2xl border border-[color:var(--p-line)] bg-[color:var(--p-bg2)] p-5 animate-in slide-in-from-bottom md:rounded-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-3xl">{tr('Comparar')}</h2>
          <button type="button" onClick={onClose} aria-label={tr('Cerrar')} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/5">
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
                    <button type="button" onClick={() => onOpen(u)} className="font-display text-2xl underline decoration-[color:var(--p-accent)]/50 underline-offset-4">
                      {u.id}
                    </button>
                    <button type="button" onClick={() => onRemove(u.id)} className="ml-1 text-xs text-[color:var(--p-muted)] underline">
                      {tr('quitar')}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([k, f]) => (
                <tr key={k} className="border-t border-[color:var(--p-line)]">
                  <th className="py-2 pr-2 text-left text-[11px] font-normal uppercase tracking-[0.1em] text-[color:var(--p-muted)]">{tr(k)}</th>
                  {us.map((u) => (
                    <td key={u.id} className="px-2 py-2">
                      {f(u)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-[color:var(--p-line)]">
                <th />
                {us.map((u) => (
                  <td key={u.id} className="px-2 pt-3">
                    {u.status !== 'vendido' ? (
                      <a href={waSeparar(p, u, lang)} target="_blank" rel="noopener noreferrer" className={`${BTN_MAIN} min-h-11 px-4 text-xs`}>
                        {tr('Separar')}
                      </a>
                    ) : null}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        ) : (
          <p className="mt-4 text-sm text-[color:var(--p-muted)]">{tr('No hay nada para comparar.')}</p>
        )}
      </div>
    </div>
  );
}
