'use client';

import { ChevronDown, List, Locate, MessageCircle, Minus, Plus, X } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { Aereo, Lote, Loteo, LoteStatus } from '@/lib/lotes';
import { lotesVars, temaLotes } from '@/lib/lotes-tema';

/**
 * Parcelación de lotes (2026-12-10, rehecha con las 7 reglas del orquestador): se entra por el aire
 * (la foto aérea a pantalla completa, que se acerca), el mapa es el protagonista (los lotes encima de
 * la foto, con pellizco y arrastre), tocar un lote abre su ficha con la foto de su vista y WhatsApp,
 * los filtros apagan los lotes que no son, la lista va detrás de "Ver lista" y las amenidades son
 * tarjetas con foto. Todo sale de lotes.json y aereo.json (regla 1); sin foto aérea, el mapa usa el
 * plano dibujado con los mismos datos (regla 2).
 */
type Props = {
  p: Loteo;
  aereo: Aereo | null;
  /** URL de la foto aérea (`aereo`) y de las fotos de amenidades y vistas que existen */
  urls: Record<string, string>;
};

const ESTADO: Record<LoteStatus, { label: string; color: string; map: string }> = {
  disponible: { label: 'Disponible', color: 'var(--l-free)', map: 'var(--l-mapFree)' },
  separado: { label: 'Separado', color: 'var(--l-reserved)', map: 'var(--l-mapReserved)' },
  vendido: { label: 'Vendido', color: 'var(--l-sold)', map: 'var(--l-mapSold)' },
};

type Pt = [number, number];
type Caja = [number, number, number, number];

const cop = (n: number) => `$${n.toLocaleString('es-CO')}`;
const millones = (n: number) => `$${Math.round(n / 1_000_000).toLocaleString('es-CO')}\u00a0M`;
const m2 = (n: number) => `${n.toLocaleString('es-CO')}\u00a0m²`;
const centro = (q: Pt[]): Pt => [q.reduce((a, v) => a + v[0], 0) / q.length, q.reduce((a, v) => a + v[1], 0) / q.length];
const pts = (a: Pt[]) => a.map(([x, y]) => `${x},${y}`).join(' ');
const caja = (q: Pt[]): Caja => [Math.min(...q.map((v) => v[0])), Math.min(...q.map((v) => v[1])), Math.max(...q.map((v) => v[0])), Math.max(...q.map((v) => v[1]))];
const numero = (code: string) => code.replace(/^[A-Za-z]+/, '');
const vistaDe = (v: string) => (v === 'Interior' ? 'Interior' : `Vista ${v.toLowerCase()}`);

function dentro([x, y]: Pt, poly: Pt[]) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ok = !ok;
  }
  return ok;
}

export function LotesView({ p, aereo, urls }: Props) {
  const tema = temaLotes(p);
  const [sel, setSel] = useState<string | null>(null);
  const [hoja, setHoja] = useState<'cerrada' | 'ficha' | 'lista'>('cerrada');
  const [vista, setVista] = useState<string>('todas');
  const [soloLibres, setSoloLibres] = useState(false);

  const vistas = useMemo(() => [...new Set(p.lots.map((l) => l.view))], [p.lots]);
  const libres = p.lots.filter((l) => l.status === 'disponible');
  const desde = libres.length ? Math.min(...libres.map((l) => l.priceCOP)) : null;
  const areaMin = Math.min(...p.lots.map((l) => l.areaM2));
  const filtro = vista !== 'todas' || soloLibres;
  const pasa = useCallback((l: Lote) => (vista === 'todas' || l.view === vista) && (!soloLibres || l.status === 'disponible'), [vista, soloLibres]);
  const lote = p.lots.find((l) => l.code === sel) ?? null;
  const wa = (texto: string) => `https://wa.me/${p.whatsapp}?text=${encodeURIComponent(texto)}`;

  const escoger = (code: string | null) => {
    setSel(code);
    setHoja(code ? 'ficha' : 'cerrada');
  };

  // el mapa trabaja en las coordenadas de la foto aérea o, si no hay, en las del plano
  const W = aereo?.width ?? p.site.width;
  const H = aereo?.height ?? p.site.height;
  const poly = useCallback((l: Lote): Pt[] => (aereo ? (aereo.lots[l.code] as Pt[]) : (l.polygon as Pt[])), [aereo]);
  const pinAmenidad = (id: string, at: Pt): Pt => (aereo ? ((aereo.amenities[id] as Pt | undefined) ?? at) : at);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && (setHoja('cerrada'), setSel(null));
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  return (
    <div style={lotesVars(tema)} className="bg-[var(--l-bg)] font-[family-name:var(--font-manrope)] text-[var(--l-ink)]">
      <Entrada p={p} url={urls.aereo} libres={libres.length} desde={desde} areaMin={areaMin} />

      <section id="mapa" aria-label={`Mapa de los lotes de ${p.name}`} className="relative h-svh overflow-hidden bg-[var(--l-deep)] text-[var(--l-onDeep)]">
        <Mapa
          p={p}
          W={W}
          H={H}
          url={urls.aereo}
          poly={poly}
          pasa={pasa}
          filtro={filtro}
          sel={sel}
          onSel={escoger}
          pines={p.amenities.map((a) => ({ id: a.id, name: a.name, at: pinAmenidad(a.id, a.at as Pt) }))}
          enfoque={`${vista}|${soloLibres}`}
          plano={!aereo}
        />

        {/* arriba: el nombre, la leyenda y los filtros (los toques aquí no mueven el mapa) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-[rgb(10_16_12/0.78)] via-[rgb(10_16_12/0.4)] to-transparent px-4 pt-4 pb-10 lg:px-8 lg:pr-[420px]">
          <div className="pointer-events-auto flex items-baseline justify-between gap-3">
            <h2 className="font-[family-name:var(--font-italiana)] text-[26px] leading-none lg:text-[34px]">Escoja su lote</h2>
            <ul className="flex gap-3 text-[12px] tabular-nums">
              {(Object.keys(ESTADO) as LoteStatus[]).map((s) => (
                <li key={s} className="flex items-center gap-1.5">
                  <span aria-hidden className="size-2.5 rounded-full ring-1 ring-white/70" style={{ background: ESTADO[s].map }} />
                  <span className="hidden sm:inline">{ESTADO[s].label}</span> {p.lots.filter((l) => l.status === s).length}
                </li>
              ))}
            </ul>
          </div>
          <div role="group" aria-label="Filtrar los lotes" className="pointer-events-auto -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0">
            {['todas', ...vistas].map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={vista === v}
                onClick={() => setVista(v)}
                className={`min-h-10 flex-none rounded-full border px-4 text-[14px] backdrop-blur-md transition-colors ${vista === v ? 'border-white bg-white text-[var(--l-deep)]' : 'border-white/35 bg-black/30 text-white'}`}
              >
                {v === 'todas' ? 'Todos' : vistaDe(v)}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={soloLibres}
              onClick={() => setSoloLibres((x) => !x)}
              className={`flex min-h-10 flex-none items-center gap-2 rounded-full border px-4 text-[14px] backdrop-blur-md transition-colors ${soloLibres ? 'border-white bg-white text-[var(--l-deep)]' : 'border-white/35 bg-black/30 text-white'}`}
            >
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: ESTADO.disponible.map }} />
              Solo disponibles
            </button>
          </div>
        </div>

        {/* la hoja: abajo en el celular, a la derecha en el computador */}
        <aside
          aria-label={hoja === 'lista' ? 'Lista de lotes' : 'Ficha del lote'}
          className={`absolute inset-x-0 bottom-0 z-30 flex max-h-[78svh] flex-col rounded-t-[18px] bg-[var(--l-panel)] text-[var(--l-ink)] shadow-[0_-18px_50px_rgba(0,0,0,0.35)] lg:inset-x-auto lg:top-6 lg:right-6 lg:bottom-6 lg:max-h-none lg:w-[380px] lg:rounded-[14px] ${hoja === 'lista' ? 'max-lg:h-[78svh]' : ''}`}
        >
          <span aria-hidden className="mx-auto mt-2.5 h-1 w-10 flex-none rounded-full bg-[var(--l-line)] lg:hidden" />
          {hoja === 'ficha' && lote ? (
            <Ficha
              p={p}
              lote={lote}
              foto={(() => {
                const v = p.views.find((x) => x.name === lote.view);
                return v?.image && urls[v.image] ? { src: urls[v.image]!, text: v.text } : null;
              })()}
              onClose={() => escoger(null)}
              onLista={() => setHoja('lista')}
              waHref={wa(fraseSeparar(p.name, lote))}
            />
          ) : hoja === 'lista' ? (
            <Lista p={p} pasa={pasa} filtro={filtro} sel={sel} onSel={escoger} onClose={() => setHoja(sel ? 'ficha' : 'cerrada')} />
          ) : (
            <div className="px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:flex lg:h-full lg:flex-col lg:pt-6">
              <p className="hidden text-[11px] tracking-[0.18em] text-[var(--l-muted)] uppercase lg:block">{p.tagline}</p>
              <p className="hidden font-[family-name:var(--font-italiana)] text-[34px] leading-tight lg:mt-2 lg:block">Toque un lote en el mapa</p>
              <p className="hidden text-[15px] leading-relaxed text-[var(--l-muted)] lg:mt-3 lg:block">
                Verá su área, hacia dónde mira, una foto de su vista y su precio. Los verdes están disponibles.
              </p>
              <div className="flex items-center gap-3 lg:mt-auto">
                <p className="min-w-0 flex-1 leading-tight">
                  <strong className="block text-[16px] font-semibold">{libres.length} lotes disponibles</strong>
                  {desde ? <span className="text-[13px] text-[var(--l-muted)]">desde {millones(desde)}</span> : null}
                </p>
                <button
                  type="button"
                  onClick={() => setHoja('lista')}
                  className="flex min-h-11 flex-none items-center gap-2 rounded-full border border-[var(--l-line)] px-4 text-[14px] font-medium"
                >
                  <List className="size-4" />
                  Ver lista
                </button>
                <a
                  href={wa(`Hola, quiero información de los lotes de ${p.name}.`)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Escribir por WhatsApp"
                  className="grid size-11 flex-none place-items-center rounded-full bg-[var(--l-accent)] text-[var(--l-accentInk)]"
                >
                  <MessageCircle className="size-5" />
                </a>
              </div>
            </div>
          )}
        </aside>
      </section>

      <Amenidades p={p} urls={urls} />

      <footer className="border-t border-[var(--l-line)] px-5 py-8 text-center text-[13px] text-[var(--l-muted)]">
        {p.notice} · {p.city} · Hecho con{' '}
        <Link href="/" className="underline underline-offset-4">
          Antesala
        </Link>
      </footer>
    </div>
  );
}

/* ------------------------------------------------------------------ la entrada, desde el aire */

function Entrada({ p, url, libres, desde, areaMin }: { p: Loteo; url?: string; libres: number; desde: number | null; areaMin: number }) {
  return (
    <header className="relative isolate h-svh overflow-hidden bg-[radial-gradient(120%_80%_at_50%_70%,#2b3d2c_0%,var(--l-deep)_70%)] text-[var(--l-onDeep)]">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- la foto aérea se sirve tal cual (la misma del mapa)
        <img src={url} alt={`Vista aérea ilustrativa de ${p.name}`} fetchPriority="high" className="lotes-acerca absolute inset-0 -z-10 h-full w-full object-cover [object-position:50%_64%]" />
      ) : null}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(10_16_12/0.55)_0%,transparent_28%,transparent_45%,rgb(10_16_12/0.88)_100%)]" />

      <p className="lotes-sube absolute inset-x-0 top-0 px-4 pt-4 text-center text-[11px] tracking-[0.16em] uppercase opacity-90 [--d:0.4s]">{p.notice}</p>

      <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-5 pb-[max(2rem,env(safe-area-inset-bottom))] lg:px-10 lg:pb-16">
        <p className="lotes-sube text-[12px] tracking-[0.24em] uppercase opacity-85 [--d:1.1s]">{p.tagline}</p>
        <h1 className="lotes-sube mt-2 font-[family-name:var(--font-italiana)] text-[68px] leading-[0.92] [--d:1.25s] lg:text-[128px]">{p.name}</h1>
        <p className="lotes-sube mt-4 max-w-md text-[16px] leading-relaxed opacity-90 [--d:1.45s] lg:text-[18px]">
          Recorra el terreno desde el aire, escoja su lote por la vista, el área y el precio, y sepárelo sin ir a la sala de ventas.
        </p>
        <p className="lotes-sube mt-4 text-[14px] tabular-nums opacity-85 [--d:1.55s]">
          {p.lots.length} lotes desde {m2(areaMin)} · {libres} disponibles{desde ? ` · desde ${millones(desde)}` : ''}
        </p>
        <a
          href="#mapa"
          className="lotes-sube mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--l-onDeep)] px-7 text-[16px] font-semibold text-[var(--l-deep)] [--d:1.7s]"
        >
          Ver los lotes
          <ChevronDown className="size-4" />
        </a>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ el mapa: foto + lotes, con pellizco y arrastre */

type MapaProps = {
  p: Loteo;
  W: number;
  H: number;
  url?: string;
  poly: (l: Lote) => Pt[];
  pasa: (l: Lote) => boolean;
  filtro: boolean;
  sel: string | null;
  onSel: (code: string | null) => void;
  pines: { id: string; name: string; at: Pt }[];
  /** cambia cuando cambia el filtro: el mapa se encuadra en los lotes que pasan */
  enfoque: string;
  plano: boolean;
};

function Mapa({ p, W, H, url, poly, pasa, filtro, sel, onSel, pines, enfoque, plano }: MapaProps) {
  const vp = useRef<HTMLDivElement>(null);
  const st = useRef<HTMLDivElement>(null);
  const t = useRef({ s: 1, x: 0, y: 0, vw: 0, vh: 0, min: 0.1, max: 2, top: 0, bottom: 0, right: 0, listo: false });
  const [escala, setEscala] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  const [pista, setPista] = useState(true);

  const todos = useMemo(() => caja(p.lots.flatMap(poly)), [p.lots, poly]);

  const aplicar = useCallback((animar = false) => {
    const el = st.current;
    if (!el) return;
    const v = t.current;
    el.style.transition = animar ? 'transform 0.7s cubic-bezier(0.22, 0.7, 0.2, 1)' : 'none';
    el.style.transform = `translate3d(${v.x}px, ${v.y}px, 0) scale(${v.s})`;
  }, []);

  /** que la foto no se pierda: con márgenes para las barras de arriba, abajo y el panel */
  const limitar = useCallback(() => {
    const v = t.current;
    v.s = Math.min(v.max, Math.max(v.min, v.s));
    const sw = W * v.s;
    const sh = H * v.s;
    const anchoUtil = v.vw - v.right;
    const altoUtil = v.vh - v.top - v.bottom;
    v.x = sw <= anchoUtil ? (anchoUtil - sw) / 2 : Math.min(0, Math.max(anchoUtil - sw, v.x));
    v.y = sh <= altoUtil ? v.top + (altoUtil - sh) / 2 : Math.min(v.top, Math.max(v.vh - v.bottom - sh, v.y));
  }, [W, H]);

  const encuadrar = useCallback(
    (b: Caja, animar: boolean, minimo = 0) => {
      const v = t.current;
      const bw = (b[2] - b[0]) * 1.25;
      const bh = (b[3] - b[1]) * 1.6;
      const anchoUtil = v.vw - v.right;
      const altoUtil = v.vh - v.top - v.bottom;
      v.s = Math.max(minimo, Math.min(anchoUtil / bw, altoUtil / bh, v.max));
      v.x = anchoUtil / 2 - ((b[0] + b[2]) / 2) * v.s;
      v.y = v.top + altoUtil / 2 - ((b[1] + b[3]) / 2) * v.s;
      limitar();
      aplicar(animar);
      setEscala(v.s);
    },
    [aplicar, limitar],
  );

  // tamaño de la ventana: límites del zoom y encuadre inicial
  useEffect(() => {
    const el = vp.current;
    if (!el) return;
    const medir = () => {
      const v = t.current;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const ancho = r.width >= 1024;
      v.vw = r.width;
      v.vh = r.height;
      v.top = ancho ? 120 : 118;
      v.bottom = ancho ? 24 : 96;
      v.right = ancho ? 410 : 0;
      v.min = Math.min((v.vw - v.right) / W, (v.vh - v.top - v.bottom) / H);
      v.max = Math.max(v.min * 6, (v.vw / W) * 2.4);
      if (!v.listo) {
        v.listo = true;
        // en el celular el loteo entero queda muy chico: se arranca más cerca (un lote de ~40 px)
        encuadrar(todos, false, ancho ? 0 : 40 / 95 / (W / 1800));
      } else {
        limitar();
        aplicar();
        setEscala(v.s);
      }
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [W, H, todos, encuadrar, limitar, aplicar]);

  // al filtrar, el mapa se va a los lotes que pasan
  // (se compara con el filtro anterior: en desarrollo React corre los efectos dos veces al montar)
  const antes = useRef(enfoque);
  useEffect(() => {
    if (antes.current === enfoque) return;
    antes.current = enfoque;
    const lotes = p.lots.filter(pasa);
    if (!lotes.length) return;
    // sin acercarse de más: el encuadre mide al menos la mitad del loteo
    const [x0, y0, x1, y1] = caja(lotes.flatMap(poly));
    const medio = Math.max(x1 - x0, (todos[2] - todos[0]) * 0.5) / 2;
    const cx = (x0 + x1) / 2;
    encuadrar([cx - medio, y0, cx + medio, y1], true, 0);
  }, [enfoque]); // eslint-disable-line react-hooks/exhaustive-deps -- solo cuando cambia el filtro

  // al escoger un lote: que quede a la vista (en el celular, arriba de la hoja)
  useEffect(() => {
    const l = p.lots.find((x) => x.code === sel);
    const v = t.current;
    if (!l || !v.listo) return;
    const [cx, cy] = centro(poly(l));
    const sx = v.x + cx * v.s;
    if (v.vw >= 1024) {
      if (sx > 40 && sx < v.vw - v.right - 40) return;
      v.x = (v.vw - v.right) / 2 - cx * v.s;
    } else {
      v.x = v.vw / 2 - cx * v.s;
      v.y = v.vh * 0.17 - cy * v.s;
    }
    limitar();
    aplicar(true);
  }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps -- solo cuando cambia el lote

  // la pista se va sola, o al primer toque
  useEffect(() => {
    const id = window.setTimeout(() => setPista(false), 5200);
    return () => window.clearTimeout(id);
  }, []);

  const zoom = (factor: number, cx?: number, cy?: number, animar = false) => {
    const v = t.current;
    const px = cx ?? (v.vw - v.right) / 2;
    const py = cy ?? v.top + (v.vh - v.top - v.bottom) / 2;
    const s1 = Math.min(v.max, Math.max(v.min, v.s * factor));
    v.x = px - ((px - v.x) * s1) / v.s;
    v.y = py - ((py - v.y) * s1) / v.s;
    v.s = s1;
    limitar();
    aplicar(animar);
    setEscala(v.s);
  };

  /** el lote bajo un punto de la pantalla: el que lo contiene o, si no, el más cercano */
  const loteEn = (clientX: number, clientY: number, cerca: number) => {
    const el = vp.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const v = t.current;
    const q: Pt = [(clientX - r.left - v.x) / v.s, (clientY - r.top - v.y) / v.s];
    const lotes = [...p.lots].sort((a, b) => Number(pasa(b)) - Number(pasa(a)));
    const hit = lotes.find((l) => dentro(q, poly(l)));
    if (hit) return hit.code;
    let mejor: string | null = null;
    let d0 = cerca / v.s;
    for (const l of lotes) {
      const [cx, cy] = centro(poly(l));
      const d = Math.hypot(cx - q[0], cy - q[1]);
      if (d < d0) {
        d0 = d;
        mejor = l.code;
      }
    }
    return mejor;
  };

  // gestos: un dedo arrastra, dos pellizcan; un toque sin moverse escoge el lote
  const punteros = useRef(new Map<number, { x: number; y: number }>());
  const gesto = useRef({ x0: 0, y0: 0, movio: false, dist: 0, s0: 1, mx: 0, my: 0, tx: 0, ty: 0 });

  const onDown = (e: React.PointerEvent) => {
    vp.current?.setPointerCapture(e.pointerId);
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesto.current;
    const v = t.current;
    setPista(false);
    if (punteros.current.size === 1) {
      g.x0 = e.clientX;
      g.y0 = e.clientY;
      g.movio = false;
      g.tx = v.x;
      g.ty = v.y;
    } else if (punteros.current.size === 2) {
      const [a, b] = [...punteros.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const r = vp.current!.getBoundingClientRect();
      g.dist = Math.hypot(a.x - b.x, a.y - b.y);
      g.s0 = v.s;
      g.mx = (a.x + b.x) / 2 - r.left;
      g.my = (a.y + b.y) / 2 - r.top;
      g.tx = v.x;
      g.ty = v.y;
      g.movio = true;
    }
  };

  const onMove = (e: React.PointerEvent) => {
    if (!punteros.current.has(e.pointerId)) {
      if (e.pointerType === 'mouse') setHover(loteEn(e.clientX, e.clientY, 0));
      return;
    }
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesto.current;
    const v = t.current;
    if (punteros.current.size === 1) {
      const dx = e.clientX - g.x0;
      const dy = e.clientY - g.y0;
      if (!g.movio && Math.hypot(dx, dy) < 7) return;
      g.movio = true;
      v.x = g.tx + dx;
      v.y = g.ty + dy;
    } else if (punteros.current.size === 2) {
      const [a, b] = [...punteros.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const r = vp.current!.getBoundingClientRect();
      const s1 = Math.min(v.max, Math.max(v.min, (g.s0 * Math.hypot(a.x - b.x, a.y - b.y)) / g.dist));
      const mx = (a.x + b.x) / 2 - r.left;
      const my = (a.y + b.y) / 2 - r.top;
      v.x = mx - ((g.mx - g.tx) * s1) / g.s0;
      v.y = my - ((g.my - g.ty) * s1) / g.s0;
      v.s = s1;
    }
    limitar();
    aplicar();
  };

  const onUp = (e: React.PointerEvent) => {
    const era = punteros.current.size;
    punteros.current.delete(e.pointerId);
    const g = gesto.current;
    if (era === 1 && !g.movio) onSel(loteEn(e.clientX, e.clientY, e.pointerType === 'mouse' ? 0 : 30));
    if (punteros.current.size === 1) {
      // del pellizco a arrastrar con el dedo que queda
      const [rest] = [...punteros.current.values()] as [{ x: number; y: number }];
      g.x0 = rest.x;
      g.y0 = rest.y;
      g.tx = t.current.x;
      g.ty = t.current.y;
    }
    setEscala(t.current.s);
  };

  // rueda: con Ctrl (o el pellizco del touchpad) acerca; sin Ctrl deja bajar la página
  useEffect(() => {
    const el = vp.current;
    if (!el) return;
    const rueda = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoom(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', rueda, { passive: false });
    return () => el.removeEventListener('wheel', rueda);
  });

  const s = escala || 1;
  const etiquetas = s * 95 >= 34;

  return (
    <div
      ref={vp}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}
      className={`absolute inset-0 touch-none select-none ${hover ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
    >
      {/* fondo: la misma foto, desenfocada, para cuando se aleja del todo */}
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- fondo decorativo
        <img aria-hidden src={url} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl" />
      ) : null}

      <div ref={st} className="absolute top-0 left-0 origin-top-left will-change-transform" style={{ width: W, height: H, opacity: escala ? 1 : 0 }}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- la foto se sirve tal cual, con los polígonos encima
          <img src={url} alt={`Foto aérea ilustrativa de ${p.name} con los lotes señalados`} width={W} height={H} draggable={false} className="block h-full w-full" />
        ) : null}
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
          {plano ? <PlanoBase p={p} /> : null}
          {/* con un filtro activo la foto se oscurece y solo se encienden los lotes que pasan */}
          <rect width={W} height={H} style={{ fill: '#05080a', opacity: filtro ? 0.5 : 0, transition: 'opacity 0.4s' }} />
          {p.lots.map((l) => {
            const ok = pasa(l);
            const on = sel === l.code || hover === l.code;
            const base = l.status === 'vendido' ? 0.4 : 0.42;
            return (
              <polygon
                key={l.code}
                points={pts(poly(l))}
                vectorEffect="non-scaling-stroke"
                style={{
                  fill: ESTADO[l.status].map,
                  fillOpacity: !ok ? 0.05 : on ? 0.85 : filtro ? 0.72 : base,
                  stroke: '#fff',
                  strokeWidth: on ? 3 : filtro && ok ? 2 : 1.2,
                  strokeOpacity: ok ? 0.95 : 0.22,
                  transition: 'fill-opacity 0.35s, stroke-opacity 0.35s',
                }}
              />
            );
          })}
          {etiquetas
            ? p.lots.map((l) => {
                const [cx, cy] = centro(poly(l));
                return (
                  <text
                    key={l.code}
                    x={cx}
                    y={cy}
                    dy="0.35em"
                    textAnchor="middle"
                    style={{
                      fontSize: 12 / s,
                      fontWeight: 700,
                      fill: '#fff',
                      stroke: 'rgb(0 0 0 / 0.55)',
                      strokeWidth: 3 / s,
                      paintOrder: 'stroke',
                      opacity: pasa(l) ? 1 : 0.3,
                    }}
                  >
                    {numero(l.code)}
                  </text>
                );
              })
            : null}
          {pines.map((a) => (
            <g key={a.id} style={{ opacity: filtro ? 0.45 : 1 }}>
              <circle cx={a.at[0]} cy={a.at[1]} r={4.5 / s} style={{ fill: '#fff', stroke: 'rgb(0 0 0 / 0.4)', strokeWidth: 1.5 / s }} />
              <text
                x={a.at[0] + 8 / s}
                y={a.at[1]}
                dy="0.35em"
                style={{ fontSize: 12 / s, fontWeight: 600, fill: '#fff', stroke: 'rgb(0 0 0 / 0.6)', strokeWidth: 3 / s, paintOrder: 'stroke' }}
              >
                {a.name}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* acercar, alejar y volver al loteo */}
      <div className="absolute top-1/2 right-3 z-20 flex -translate-y-1/2 flex-col gap-2 lg:right-[422px]" onPointerDown={(e) => e.stopPropagation()}>
        <BotonMapa label="Acercar" onClick={() => zoom(1.5, undefined, undefined, true)}>
          <Plus className="size-5" />
        </BotonMapa>
        <BotonMapa label="Alejar" onClick={() => zoom(1 / 1.5, undefined, undefined, true)}>
          <Minus className="size-5" />
        </BotonMapa>
        <BotonMapa label="Ver todo el loteo" onClick={() => encuadrar(todos, true, 0)}>
          <Locate className="size-5" />
        </BotonMapa>
      </div>

      {/* tooltip del computador */}
      {hover && hover !== sel ? <HoverTip p={p} code={hover} /> : null}

      <p
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 bottom-[118px] z-20 mx-auto w-max max-w-[88vw] rounded-full bg-black/60 px-4 py-2 text-center text-[13px] text-white backdrop-blur-md transition-opacity duration-500 lg:bottom-10 lg:left-0 lg:right-[410px] ${pista ? 'opacity-100' : 'opacity-0'}`}
      >
        Toque un lote · arrastre y pellizque para recorrer
      </p>
    </div>
  );
}

function BotonMapa({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-full border border-white/30 bg-black/45 text-white backdrop-blur-md"
    >
      {children}
    </button>
  );
}

function HoverTip({ p, code }: { p: Loteo; code: string }) {
  const l = p.lots.find((x) => x.code === code);
  if (!l) return null;
  return (
    <div className="pointer-events-none absolute top-[128px] left-8 z-20 hidden rounded-[10px] bg-[var(--l-panel)] px-4 py-3 text-[var(--l-ink)] shadow-xl lg:block">
      <p className="text-[12px] tracking-[0.14em] text-[var(--l-muted)] uppercase">
        Lote {l.code} · {ESTADO[l.status].label}
      </p>
      <p className="mt-1 text-[15px] font-medium">
        {l.name} · {m2(l.areaM2)} · {l.status === 'vendido' ? 'Vendido' : millones(l.priceCOP)}
      </p>
    </div>
  );
}

/** sin foto aérea: el plano dibujado con los mismos datos, dentro del mismo mapa */
function PlanoBase({ p }: { p: Loteo }) {
  const { width: W, height: H } = p.site;
  return (
    <g>
      <rect width={W} height={H} style={{ fill: 'var(--l-mountain)' }} />
      <polygon points={pts(p.site.boundary as Pt[])} style={{ fill: 'var(--l-field)' }} />
      {p.lake.length ? <polygon points={pts(p.lake as Pt[])} style={{ fill: 'var(--l-water)' }} /> : null}
      {p.roads.map((r) => (
        <polyline key={r.id} points={pts(r.points as Pt[])} style={{ fill: 'none', stroke: 'var(--l-road)', strokeWidth: p.site.roadWidth, strokeLinecap: 'round', strokeLinejoin: 'round' }} />
      ))}
    </g>
  );
}

/* ------------------------------------------------------------------ la hoja: ficha y lista */

function fraseSeparar(proyecto: string, l: Lote) {
  return l.status === 'vendido'
    ? `Hola, vi que el lote ${l.code} de ${proyecto} está vendido. ¿Hay alguno parecido disponible (${m2(l.areaM2)}, vista ${l.view.toLowerCase()})?`
    : l.status === 'separado'
      ? `Hola, el lote ${l.code} (${l.name}) de ${proyecto} aparece separado. ¿Me avisan si se libera?`
      : `Hola, quiero separar el lote ${l.code} (${l.name}) de ${proyecto}, de ${m2(l.areaM2)} por ${cop(l.priceCOP)}. ¿Sigue disponible?`;
}

function Ficha({
  p,
  lote: l,
  foto,
  onClose,
  onLista,
  waHref,
}: {
  p: Loteo;
  lote: Lote;
  foto: { src: string; text?: string } | null;
  onClose: () => void;
  onLista: () => void;
  waHref: string;
}) {
  const e = ESTADO[l.status];
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-3 pb-4 lg:pt-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[12px] tracking-[0.16em] text-[var(--l-muted)] uppercase">
              Lote {l.code} · Manzana {l.manzana.replace(/\D/g, '')}
            </p>
            <h3 className="mt-1 font-[family-name:var(--font-italiana)] text-[32px] leading-tight">{l.name}</h3>
            <p className="mt-1 inline-flex items-center gap-2 text-[14px]">
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: e.color }} />
              {e.label}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar la ficha" className="grid size-11 flex-none place-items-center rounded-full border border-[var(--l-line)]">
            <X className="size-4" />
          </button>
        </div>

        {foto ? (
          <figure className="mt-4 overflow-hidden rounded-[10px] bg-[var(--l-line)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- foto de contenido, ya optimizada en el pipeline */}
            <img src={foto.src} alt={`${vistaDe(l.view)} del lote ${l.code} (imagen ilustrativa)`} width={960} height={720} className="aspect-[16/9] w-full object-cover" />
            <figcaption className="bg-[var(--l-panel)] pt-2 text-[13px] text-[var(--l-muted)]">
              <strong className="font-semibold text-[var(--l-ink)]">{vistaDe(l.view)}.</strong> {foto.text} Imagen ilustrativa.
            </figcaption>
          </figure>
        ) : null}

        {l.status === 'vendido' ? (
          <p className="mt-4 text-[15px] leading-relaxed text-[var(--l-muted)]">Este lote ya tiene dueño. Le contamos cuáles se le parecen.</p>
        ) : (
          <div className="mt-4 flex items-baseline justify-between gap-3">
            <p className="text-[28px] font-medium tabular-nums">{cop(l.priceCOP)}</p>
            <p className="text-[13px] text-[var(--l-muted)] tabular-nums">{cop(Math.round(l.priceCOP / l.areaM2))} por m²</p>
          </div>
        )}
        <dl className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-[8px] border border-[var(--l-line)] bg-[var(--l-line)] text-center">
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
      </div>

      <div className="flex-none border-t border-[var(--l-line)] px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <a
          href={waHref}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--l-accent)] px-5 text-[16px] font-semibold text-[var(--l-accentInk)]"
        >
          <MessageCircle className="size-5" />
          {l.status === 'vendido' ? 'Preguntar por uno parecido' : l.status === 'separado' ? 'Avísenme si se libera' : 'Separar por WhatsApp'}
        </a>
        <button type="button" onClick={onLista} className="mt-1 flex min-h-11 w-full items-center justify-center gap-2 text-[14px] font-medium text-[var(--l-muted)]">
          <List className="size-4" />
          Ver lista de los {p.lots.length} lotes
        </button>
      </div>
    </div>
  );
}

function Lista({
  p,
  pasa,
  filtro,
  sel,
  onSel,
  onClose,
}: {
  p: Loteo;
  pasa: (l: Lote) => boolean;
  filtro: boolean;
  sel: string | null;
  onSel: (code: string) => void;
  onClose: () => void;
}) {
  const lotes = p.lots.filter(pasa);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-none items-center justify-between gap-3 px-5 pt-3 pb-3 lg:pt-5">
        <div>
          <h3 className="font-[family-name:var(--font-italiana)] text-[30px] leading-tight">{filtro ? `${lotes.length} de ${p.lots.length} lotes` : `Los ${p.lots.length} lotes`}</h3>
          {filtro ? <p className="text-[13px] text-[var(--l-muted)]">Con el filtro de arriba</p> : null}
        </div>
        <button type="button" onClick={onClose} aria-label="Cerrar la lista" className="grid size-11 flex-none place-items-center rounded-full border border-[var(--l-line)]">
          <X className="size-4" />
        </button>
      </div>
      <ul className="min-h-0 flex-1 divide-y divide-[var(--l-line)] overflow-y-auto overscroll-contain border-t border-[var(--l-line)] pb-[env(safe-area-inset-bottom)]">
        {lotes.map((l) => (
          <li key={l.code}>
            <button
              type="button"
              onClick={() => onSel(l.code)}
              aria-current={sel === l.code ? 'true' : undefined}
              className="grid min-h-14 w-full grid-cols-[14px_52px_1fr_auto] items-center gap-3 px-5 py-3 text-left hover:bg-[var(--l-bg)] aria-[current]:bg-[var(--l-bg)]"
            >
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: ESTADO[l.status].color }} />
              <span className="text-[15px] font-semibold tabular-nums">{l.code}</span>
              <span className="min-w-0">
                <span className="block truncate text-[15px]">{l.name}</span>
                <span className="block text-[13px] text-[var(--l-muted)]">
                  {m2(l.areaM2)} · {vistaDe(l.view)}
                </span>
              </span>
              <span className="text-right text-[14px] tabular-nums">{l.status === 'disponible' ? millones(l.priceCOP) : <span className="text-[var(--l-muted)]">{ESTADO[l.status].label}</span>}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ lo que se comparte, con fotos */

function Amenidades({ p, urls }: { p: Loteo; urls: Record<string, string> }) {
  if (!p.amenities.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-5 py-14 lg:px-10 lg:py-20">
      <p className="text-[12px] tracking-[0.22em] text-[var(--l-muted)] uppercase">Para todos los propietarios</p>
      <h2 className="mt-2 font-[family-name:var(--font-italiana)] text-[42px] leading-none lg:text-[60px]">Lo que se comparte</h2>
      <ul className="-mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
        {p.amenities.map((a) => {
          const src = a.image ? urls[a.image] : undefined;
          return (
            <li key={a.id} className="w-[78%] flex-none snap-start sm:w-[46%] lg:w-auto">
              <div className="relative overflow-hidden rounded-[12px] bg-[var(--l-deep)]">
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element -- fotos de contenido, ya optimizadas en el pipeline
                  <img src={src} alt={`${a.name} (imagen ilustrativa)`} width={960} height={720} loading="lazy" className="aspect-[4/5] w-full object-cover" />
                ) : (
                  <div className="aspect-[4/5] w-full bg-[radial-gradient(120%_90%_at_50%_80%,#2b3d2c,var(--l-deep))]" />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgb(10_16_12/0.85)] to-transparent p-4 pt-16 text-[var(--l-onDeep)]">
                  <h3 className="text-[19px] font-semibold">{a.name}</h3>
                  {a.text ? <p className="mt-1 text-[14px] leading-snug opacity-90">{a.text}</p> : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-10 flex flex-wrap items-center gap-3">
        <a href="#mapa" className="inline-flex min-h-12 items-center rounded-full bg-[var(--l-ink)] px-6 text-[15px] font-semibold text-[var(--l-bg)]">
          Volver al mapa
        </a>
        <a
          href={`https://wa.me/${p.whatsapp}?text=${encodeURIComponent(`Hola, quiero información de los lotes de ${p.name}.`)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-12 items-center gap-2 rounded-full border border-[var(--l-line)] px-6 text-[15px] font-medium"
        >
          <MessageCircle className="size-4" />
          Escribir a la sala de ventas
        </a>
      </div>
    </section>
  );
}
