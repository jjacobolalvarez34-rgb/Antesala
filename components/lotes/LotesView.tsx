'use client';

import { ArrowRight, ChevronDown, Hand, List, Maximize2, Minimize2, PanelRightClose, PanelRightOpen, Locate, MessageCircle, Minus, Plus, Rotate3d, SlidersHorizontal, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { Route } from 'next';
import { type CSSProperties, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import type { Aereo, Lote, Loteo, LoteStatus } from '@/lib/lotes';
import { medioLote } from '@/lib/lotes-tema';
import { type Lang, t } from '@/lib/i18n';
import { lotesVars, temaLotes } from '@/lib/lotes-tema';
import { urlZona, type VistaZona } from '@/lib/mapa-zona';
import { VolverAntesala } from '@/components/brand/VolverAntesala';

// el 360° de cada vista (el mismo visor de los salones), solo si existe y solo en el navegador
const Visor360 = dynamic(() => import('@/components/salon/MontajeViewer').then((m) => m.MontajeViewer), { ssr: false });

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
  /** el loteo desde arriba (cenital): horizontal para pantallas anchas y vertical para el celular */
  arriba?: { h: Aereo | null; v: Aereo | null };
  /** URL de la foto aérea (`aereo`) y de las fotos de amenidades y vistas que existen */
  urls: Record<string, string>;
  lang?: Lang;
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
/** el idioma de la página (inglés en /en/l/..., D-094): los textos de la interfaz van con t() */
const LangCtx = createContext<Lang>('es');
function useTr() {
  const lang = useContext(LangCtx);
  return {
    lang,
    tr: (es: string, vars?: Record<string, string | number>) => t(lang, es, vars),
    vistaDe: (v: string) => (lang === 'en' ? `${v} view` : `Vista ${v.toLowerCase()}`),
  };
}

function dentro([x, y]: Pt, poly: Pt[]) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ok = !ok;
  }
  return ok;
}

export function LotesView({ p, aereo, arriba, urls, lang = 'es' }: Props) {
  return (
    <LangCtx.Provider value={lang}>
      <Vista p={p} aereo={aereo} arriba={arriba} urls={urls} />
    </LangCtx.Provider>
  );
}

const verticalQ = '(max-aspect-ratio: 1/1)';
const suscribir = (cb: () => void) => {
  const m = window.matchMedia(verticalQ);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

function Vista({ p, aereo: perspectiva, arriba, urls }: Props) {
  const { tr, vistaDe } = useTr();
  const tema = temaLotes(p);
  const [sel, setSel] = useState<string | null>(null);
  const [hoja, setHoja] = useState<'cerrada' | 'ficha' | 'lista'>('cerrada');
  // en el computador el panel de la derecha se puede esconder para ver el mapa entero (Jacobo, 2026-12-10)
  const [oculto, setOculto] = useState(false);
  const escondido = oculto && hoja === 'cerrada';
  // la ficha en grande, con el 360° de la vista del lote ahí mismo (solo en el computador)
  const [amplio, setAmplio] = useState(false);
  // el ancho también se cambia arrastrando el borde izquierdo del panel (Jacobo, 2026-12-10)
  const [anchoPx, setAnchoPx] = useState<number | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const grande = hoja === 'ficha' && (amplio || (anchoPx ?? 0) >= 600);
  // 'ver en el mapa' desde abajo: el lote se ilumina y lo demás se oscurece un momento
  const [foco, setFoco] = useState<{ code: string; n: number } | null>(null);
  const anchoPanel = escondido ? '0px' : anchoPx ? `${anchoPx}px` : amplio && hoja === 'ficha' ? 'min(820px, calc(100vw - 140px))' : '380px';
  const [vista, setVista] = useState<string>('todas');
  const [soloLibres, setSoloLibres] = useState(false);

  const vistas = useMemo(() => [...new Set(p.lots.map((l) => l.view))], [p.lots]);
  const libres = p.lots.filter((l) => l.status === 'disponible');
  const desde = libres.length ? Math.min(...libres.map((l) => l.priceCOP)) : null;
  const areaMin = Math.min(...p.lots.map((l) => l.areaM2));
  const filtro = vista !== 'todas' || soloLibres;
  // los filtros van detrás de un solo botón (celular y computador): la fila de chips saturaba la pantalla
  const [verFiltros, setVerFiltros] = useState(false);
  const pasa = useCallback((l: Lote) => (vista === 'todas' || l.view === vista) && (!soloLibres || l.status === 'disponible'), [vista, soloLibres]);
  const lote = p.lots.find((l) => l.code === sel) ?? null;
  const wa = (texto: string) => `https://wa.me/${p.whatsapp}?text=${encodeURIComponent(texto)}`;

  const escoger = (code: string | null) => {
    setSel(code);
    setHoja(code ? 'ficha' : 'cerrada');
    if (code) setOculto(false);
    else setAmplio(false);
  };

  // dos modos (Jacobo, 2026-12-10): en perspectiva y desde arriba; el de arriba, vertical en el celular
  const vertical = useSyncExternalStore(suscribir, () => window.matchMedia(verticalQ).matches, () => false);
  const cenital = (vertical ? (arriba?.v ?? arriba?.h) : (arriba?.h ?? arriba?.v)) ?? null;
  const [modo, setModo] = useState<'perspectiva' | 'arriba'>('perspectiva');
  const aereo = (modo === 'arriba' && cenital) || perspectiva || cenital;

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
    <div style={lotesVars(tema)} className="bg-[var(--l-bg)] font-[family-name:var(--l-text)] text-[var(--l-ink)]">
      <Entrada p={p} url={urls.aereo ?? (cenital ? urls[cenital.image] : undefined)} libres={libres.length} desde={desde} areaMin={areaMin} />

      <section id="mapa" aria-label={tr('Mapa de los lotes de {name}', { name: p.name })} style={{ '--panel': anchoPanel, '--hoja': `calc(${anchoPanel} + 8px)` } as CSSProperties} className="relative h-svh overflow-hidden bg-[var(--l-deep)] text-[var(--l-onDeep)]">
        <Mapa
          key={aereo?.image ?? 'plano'}
          p={p}
          W={W}
          H={H}
          url={aereo ? urls[aereo.image] : undefined}
          poly={poly}
          pasa={pasa}
          filtro={filtro}
          sel={sel}
          onSel={escoger}
          pines={p.amenities.map((a) => ({ id: a.id, name: a.name, at: pinAmenidad(a.id, a.at as Pt) }))}
          enfoque={`${vista}|${soloLibres}`}
          plano={!aereo}
          panel={escondido ? 'oculto' : grande ? 'amplio' : 'normal'}
          foco={foco}
        />

        {/* arriba: el nombre, la leyenda y los filtros (los toques aquí no mueven el mapa) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-[rgb(10_16_12/0.78)] via-[rgb(10_16_12/0.4)] to-transparent px-4 pt-4 pb-10 lg:px-8 lg:pr-[calc(var(--hoja)+32px)]">
          <div className="pointer-events-auto flex items-baseline justify-between gap-3">
            <h2 className="font-[family-name:var(--l-display)] text-[28px] leading-none italic lg:text-[36px] lg:whitespace-nowrap">{tr('Escoja su lote')}</h2>
            {perspectiva && cenital ? (
              <div role="group" aria-label={tr('Cómo ver el mapa')} className="flex flex-none rounded-[4px] border border-white/30 bg-black/35 p-0.5 font-[family-name:var(--l-mono)] text-[11px] tracking-[0.08em] uppercase backdrop-blur-md">
                {(['perspectiva', 'arriba'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={modo === m}
                    onClick={() => setModo(m)}
                    className={`min-h-9 rounded-[3px] px-2.5 transition-colors ${modo === m ? 'bg-white text-[var(--l-deep)]' : 'text-white'}`}
                  >
                    {tr(m === 'perspectiva' ? 'Perspectiva' : 'Desde arriba')}
                  </button>
                ))}
              </div>
            ) : null}
            <ul className="hidden gap-3 sm:flex font-[family-name:var(--l-mono)] text-[11.5px] tabular-nums">
              {(Object.keys(ESTADO) as LoteStatus[]).map((s) => (
                <li key={s} className="flex items-center gap-1.5">
                  <span aria-hidden className="size-2.5 rounded-full ring-1 ring-white/70" style={{ background: ESTADO[s].map }} />
                  <span className="hidden sm:inline">{tr(ESTADO[s].label)}</span> {p.lots.filter((l) => l.status === s).length}
                </li>
              ))}
            </ul>
          </div>
          <div className="pointer-events-auto mt-3 flex items-center gap-2">
            <button
              type="button"
              aria-expanded={verFiltros}
              onClick={() => setVerFiltros((x) => !x)}
              className={`flex min-h-10 items-center gap-2 rounded-[4px] border px-3.5 font-[family-name:var(--l-mono)] text-[11.5px] tracking-[0.1em] uppercase backdrop-blur-md transition-colors ${filtro || verFiltros ? 'border-white bg-white text-[var(--l-deep)]' : 'border-white/35 bg-black/30 text-white'}`}
            >
              <SlidersHorizontal className="size-3.5" />
              {tr('Filtrar')}
              {filtro ? <span className="rounded-[3px] bg-[var(--l-deep)] px-1.5 text-white">{(vista !== 'todas' ? 1 : 0) + (soloLibres ? 1 : 0)}</span> : null}
            </button>
            {filtro ? (
              <button
                type="button"
                onClick={() => {
                  setVista('todas');
                  setSoloLibres(false);
                }}
                className="min-h-10 px-2 font-[family-name:var(--l-mono)] text-[11px] tracking-[0.1em] text-white/85 uppercase underline underline-offset-4"
              >
                {tr('Quitar filtros')}
              </button>
            ) : null}
          </div>
          <div role="group" aria-label={tr('Filtrar los lotes')} className={`pointer-events-auto -mx-4 mt-2 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0 ${verFiltros ? 'flex' : 'hidden'}`}>
            {['todas', ...vistas].map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={vista === v}
                onClick={() => setVista(v)}
                className={`min-h-10 flex-none rounded-[4px] border px-3.5 font-[family-name:var(--l-mono)] text-[11.5px] tracking-[0.1em] uppercase backdrop-blur-md transition-colors ${vista === v ? 'border-white bg-white text-[var(--l-deep)]' : 'border-white/35 bg-black/30 text-white'}`}
              >
                {v === 'todas' ? tr('Todos') : vistaDe(v)}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={soloLibres}
              onClick={() => setSoloLibres((x) => !x)}
              className={`flex min-h-10 flex-none items-center gap-2 rounded-[4px] border px-3.5 font-[family-name:var(--l-mono)] text-[11.5px] tracking-[0.1em] uppercase backdrop-blur-md transition-colors ${soloLibres ? 'border-white bg-white text-[var(--l-deep)]' : 'border-white/35 bg-black/30 text-white'}`}
            >
              <span aria-hidden className="size-2 bg-[var(--l-mapFree)]" />
              {tr('Solo disponibles')}
            </button>
          </div>
        </div>

        {/* la hoja: abajo en el celular, a la derecha en el computador */}
        <aside
          data-hoja
          aria-label={tr(hoja === 'lista' ? 'Lista de lotes' : 'Ficha del lote')}
          className={`absolute inset-x-0 bottom-0 z-30 flex max-h-[80svh] flex-col overflow-hidden rounded-t-[10px] bg-[var(--l-panel)] text-[var(--l-ink)] shadow-[0_-18px_50px_rgba(0,0,0,0.35)] lg:inset-x-auto lg:top-6 lg:right-6 lg:bottom-6 lg:max-h-none lg:w-[var(--panel)] lg:rounded-[8px] ${arrastrando ? '' : 'lg:transition-[width] lg:duration-500 lg:ease-[cubic-bezier(0.22,0.7,0.2,1)]'} ${escondido ? 'lg:hidden' : ''} ${hoja === 'lista' ? 'max-lg:h-[78svh]' : hoja === 'ficha' ? 'max-lg:max-h-[60svh]' : ''}`}
        >
          {hoja !== 'ficha' ? <span aria-hidden className="mx-auto mt-2.5 h-1 w-10 flex-none rounded-full bg-[var(--l-line)] lg:hidden" /> : null}
          {/* el borde izquierdo se arrastra para hacer el panel más ancho o más angosto (computador) */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label={tr('Arrastre para cambiar el ancho del panel')}
            title={tr('Arrastre para cambiar el ancho del panel')}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setArrastrando(true);
            }}
            onPointerMove={(e) => {
              if (!arrastrando) return;
              setAnchoPx(Math.round(Math.max(340, Math.min(window.innerWidth - 220, window.innerWidth - 24 - e.clientX))));
            }}
            onPointerUp={() => setArrastrando(false)}
            onPointerCancel={() => setArrastrando(false)}
            className="group absolute inset-y-0 left-0 z-20 hidden w-3 cursor-ew-resize touch-none lg:block"
          >
            <span aria-hidden className={`absolute top-1/2 left-1 h-14 w-1 -translate-y-1/2 rounded-full transition-colors ${arrastrando ? 'bg-[var(--l-accent)]' : 'bg-[var(--l-ink)]/20 group-hover:bg-[var(--l-accent)]'}`} />
          </div>
          {hoja === 'ficha' && lote ? (
            <Ficha
              p={p}
              lote={lote}
              foto={(() => {
                const v = p.views.find((x) => x.name === lote.view);
                return v?.image && urls[v.image] ? { src: urls[v.image]!, text: v.text } : null;
              })()}
              pano={(() => {
                // el 360° del lote con su casa de ejemplo, si existe; si no, el de su vista
                const propio = medioLote(lote.code, '360');
                if (urls[propio]) return { url: urls[propio]!, file: propio };
                const v = p.views.find((x) => x.name === lote.view);
                return v?.pano && urls[v.pano] ? { url: urls[v.pano]!, file: v.pano } : null;
              })()}
              dentro={(() => {
                const pano = medioLote(lote.code, '360');
                const lado = urls[medioLote(lote.code, 'lado')];
                return urls[pano] || lado ? { pano: urls[pano] ? { url: urls[pano]!, file: pano } : null, lado: lado ?? null } : null;
              })()}
              amplio={grande}
              onAmpliar={() => {
                setAnchoPx(null);
                setAmplio(!grande);
              }}
              similares={p.lots
                .filter((x) => x.status === 'disponible' && x.code !== lote.code)
                .sort((a, b) => Number(a.view !== lote.view) - Number(b.view !== lote.view) || Math.abs(a.areaM2 - lote.areaM2) - Math.abs(b.areaM2 - lote.areaM2))
                .slice(0, 3)}
              onSel={escoger}
              onClose={() => escoger(null)}
              onLista={() => setHoja('lista')}
              waHref={wa(fraseSeparar(tr, p.name, lote))}
            />
          ) : hoja === 'lista' ? (
            <Lista p={p} pasa={pasa} filtro={filtro} sel={sel} onSel={escoger} onClose={() => setHoja(sel ? 'ficha' : 'cerrada')} />
          ) : (
            <div className="relative px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:flex lg:h-full lg:flex-col lg:pt-6">
              <button
                type="button"
                onClick={() => setOculto(true)}
                aria-label={tr('Esconder el panel')}
                title={tr('Esconder el panel')}
                className="absolute top-3 right-3 hidden size-10 place-items-center rounded-[4px] text-[var(--l-muted)] transition-colors hover:bg-[var(--l-line)]/50 hover:text-[var(--l-ink)] lg:grid"
              >
                <PanelRightClose className="size-5" />
              </button>
              <p className="hidden pr-10 font-[family-name:var(--l-mono)] text-[11px] tracking-[0.18em] text-[var(--l-ocre)] uppercase lg:block">{p.tagline}</p>
              <p className="hidden font-[family-name:var(--l-display)] text-[34px] leading-[1.02] italic lg:mt-2 lg:block">{tr('Toque un lote en el mapa')}</p>
              <p className="hidden text-[15px] leading-relaxed text-[var(--l-muted)] lg:mt-3 lg:block">
                {tr('Verá su área, hacia dónde mira, una foto de su vista y su precio. Los verdes están disponibles.')}
              </p>
              {/* en computador hay espacio: los disponibles de una vez, sin buscar el botón de la lista */}
              <ul className="-mx-5 mt-5 mb-4 hidden min-h-0 flex-1 divide-y divide-dashed divide-[var(--l-line)] overflow-y-auto overscroll-contain border-y border-[var(--l-line)] lg:block">
                {libres.filter(pasa).map((l) => (
                  <li key={l.code}>
                    <FilaLote l={l} onSel={escoger} />
                  </li>
                ))}
              </ul>
              <div className="flex items-center gap-3 lg:mt-auto">
                <p className="min-w-0 flex-1 leading-tight">
                  <strong className="block font-[family-name:var(--l-display)] text-[19px] leading-tight font-medium italic">{tr('{n} lotes disponibles', { n: libres.length })}</strong>
                  {desde ? <span className="font-[family-name:var(--l-mono)] text-[11.5px] tracking-[0.06em] text-[var(--l-muted)] uppercase">{tr('desde {p}', { p: millones(desde) })}</span> : null}
                </p>
                <button
                  type="button"
                  onClick={() => setHoja('lista')}
                  className="flex min-h-11 flex-none items-center gap-2 rounded-[4px] border border-[var(--l-ink)]/30 px-3 font-[family-name:var(--l-mono)] text-[11.5px] tracking-[0.1em] uppercase"
                >
                  <List className="size-4" />
                  {tr('Ver lista')}
                </button>
                <a
                  href={wa(tr('Hola, quiero información de los lotes de {name}.', { name: p.name }))}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={tr('Escribir por WhatsApp')}
                  className="grid size-11 flex-none place-items-center rounded-[4px] bg-[var(--l-accent)] text-[var(--l-accentInk)]"
                >
                  <MessageCircle className="size-5" />
                </a>
              </div>
            </div>
          )}
        </aside>

        {escondido ? (
          <button
            type="button"
            onClick={() => setOculto(false)}
            className="absolute right-6 bottom-6 z-30 hidden min-h-12 items-center gap-3 rounded-[6px] bg-[var(--l-panel)] py-2 pr-3 pl-4 text-left text-[var(--l-ink)] shadow-[0_12px_40px_rgba(0,0,0,0.35)] lg:flex"
          >
            <span className="leading-tight">
              <strong className="block font-[family-name:var(--l-display)] text-[17px] font-medium italic">{tr('{n} lotes disponibles', { n: libres.length })}</strong>
              {desde ? <span className="font-[family-name:var(--l-mono)] text-[11px] tracking-[0.06em] text-[var(--l-muted)] uppercase">{tr('desde {p}', { p: millones(desde) })}</span> : null}
            </span>
            <span className="grid size-9 place-items-center rounded-[4px] bg-[var(--l-accent)] text-[var(--l-accentInk)]" aria-hidden>
              <PanelRightOpen className="size-[18px]" />
            </span>
            <span className="sr-only">{tr('Mostrar el panel')}</span>
          </button>
        ) : null}
      </section>

      {/* sin el mapa (Jacobo, 2026-12-10: quien no quiera la experiencia baja y tiene todo): los
          lotes en tarjetas, las vistas en grande o en 360° y lo que se comparte */}
      <LotesSinMapa
        p={p}
        urls={urls}
        vistas={vistas}
        vista={vista}
        setVista={setVista}
        soloLibres={soloLibres}
        setSoloLibres={setSoloLibres}
        pasa={pasa}
        wa={wa}
        onMapa={(code) => {
          escoger(code);
          // sube despacio (sin el salto seco del navegador) y al llegar ilumina el lote
          const el = document.getElementById('mapa');
          if (!el) return;
          const y0 = window.scrollY;
          const dur = Math.min(1700, 750 + Math.abs(el.getBoundingClientRect().top) * 0.22);
          const t0 = performance.now();
          const paso = (now: number) => {
            const k = Math.min(1, (now - t0) / dur);
            const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
            // el destino se mide en cada cuadro: mientras sube cargan fotos y la página cambia de alto
            const y1 = window.scrollY + el.getBoundingClientRect().top;
            window.scrollTo({ top: y0 + (y1 - y0) * e, behavior: 'instant' });
            if (k < 1) requestAnimationFrame(paso);
            else {
              const n = Math.round(now);
              setFoco({ code, n });
              window.setTimeout(() => setFoco((x) => (x?.n === n ? null : x)), 3800);
            }
          };
          requestAnimationFrame(paso);
        }}
      />
      <Vistas p={p} urls={urls} />
      <Zona p={p} foto={cenital ? urls[cenital.image] : urls.aereo} />
      <Amenidades p={p} urls={urls} />

      <footer className="border-t border-[var(--l-line)] px-5 py-8 text-center text-[13px] text-[var(--l-muted)]">
        {p.notice} · {p.city} · {tr('Hecho con')}{' '}
        <Link href="/" className="underline underline-offset-4">
          Antesala
        </Link>
      </footer>
    </div>
  );
}

/* ------------------------------------------------------------------ la entrada, desde el aire */

function Entrada({ p, url, libres, desde, areaMin }: { p: Loteo; url?: string; libres: number; desde: number | null; areaMin: number }) {
  const { tr, lang } = useTr();
  return (
    <header className="relative isolate h-svh overflow-hidden bg-[radial-gradient(120%_80%_at_50%_70%,#2b3d2c_0%,var(--l-deep)_70%)] text-[var(--l-onDeep)]">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- la foto aérea se sirve tal cual (la misma del mapa)
        <img src={url} alt={tr('Vista aérea ilustrativa de {name}', { name: p.name })} fetchPriority="high" className="lotes-acerca absolute inset-0 -z-10 h-full w-full object-cover [object-position:50%_64%]" />
      ) : null}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(10_16_12/0.55)_0%,transparent_28%,transparent_45%,rgb(10_16_12/0.88)_100%)]" />

      <div className="lotes-sube absolute inset-x-0 top-0 flex flex-col items-start gap-1 pt-2.5 pr-28 pl-3.5 [--d:0.4s] lg:px-9">
        <VolverAntesala srLabel={lang === 'en' ? ': back to the Antesala page' : undefined} />
        <p className="pl-1.5 text-left font-[family-name:var(--l-mono)] text-[10.5px] tracking-[0.14em] uppercase opacity-90">{p.notice}</p>
      </div>
      {/* ES · EN (D-094): la misma página en el otro idioma */}
      <nav aria-label={tr("Idioma")} className="lotes-sube absolute top-3 right-3 flex rounded-[4px] border border-white/30 bg-black/30 p-0.5 font-[family-name:var(--l-mono)] text-[11px] backdrop-blur-md [--d:0.4s]">
        {(['es', 'en'] as const).map((l) => (
          <Link
            key={l}
            href={(l === 'en' ? `/en/l/${p.slug}` : `/l/${p.slug}`) as Route}
            aria-current={lang === l ? 'page' : undefined}
            className={`grid min-h-9 min-w-9 place-items-center rounded-[3px] px-2 uppercase ${lang === l ? 'bg-white text-[var(--l-deep)]' : 'text-white'}`}
          >
            {l}
          </Link>
        ))}
      </nav>

      <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-5 pb-[max(2rem,env(safe-area-inset-bottom))] lg:px-10 lg:pb-16">
        <p className="lotes-sube font-[family-name:var(--l-mono)] text-[12px] tracking-[0.22em] uppercase opacity-85 [--d:1.1s]">{p.tagline}</p>
        <h1 className="lotes-sube mt-2 font-[family-name:var(--l-display)] text-[72px] leading-[0.9] tracking-[-0.02em] italic [font-variation-settings:'SOFT'_100] [--d:1.25s] lg:text-[136px]">{p.name}</h1>
        <p className="lotes-sube mt-4 max-w-md text-[16px] leading-relaxed opacity-90 [--d:1.45s] lg:text-[18px]">
          {tr('Recorra el terreno desde el aire, escoja su lote por la vista, el área y el precio, y sepárelo sin ir a la sala de ventas.')}
        </p>
        <p className="lotes-sube mt-4 font-[family-name:var(--l-mono)] text-[12px] tracking-[0.06em] uppercase tabular-nums opacity-85 [--d:1.55s]">
          {tr('{n} lotes desde {a} · {l} disponibles', { n: p.lots.length, a: m2(areaMin), l: libres })}
          {desde ? ` · ${tr('desde {p}', { p: millones(desde) })}` : ''}
        </p>
        <a
          href="#mapa"
          className="lotes-sube group mt-7 inline-flex min-h-[54px] items-center gap-4 rounded-[6px] bg-[var(--l-onDeep)] pr-1.5 pl-5 text-[16px] font-semibold text-[var(--l-deep)] [--d:1.7s]"
        >
          {tr('Ver los lotes')}
          <span className="grid size-[42px] place-items-center rounded-[4px] bg-[var(--l-accent)] text-[var(--l-accentInk)] transition-transform group-hover:translate-y-0.5">
            <ChevronDown className="size-5" />
          </span>
        </a>
        <a href="#lotes" className="lotes-sube mt-4 block w-max font-[family-name:var(--l-mono)] text-[11.5px] tracking-[0.12em] uppercase underline decoration-white/40 underline-offset-4 opacity-85 [--d:1.85s]">
          {tr('O vea la información sin el mapa')}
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
  /** el panel de la derecha (computador): escondido, normal o en grande */
  panel: 'oculto' | 'normal' | 'amplio';
  foco: { code: string; n: number } | null;
};

function Mapa({ p, W, H, url, poly, pasa, filtro, sel, onSel, pines, enfoque, plano, panel, foco }: MapaProps) {
  const { tr } = useTr();
  const vp = useRef<HTMLDivElement>(null);
  const st = useRef<HTMLDivElement>(null);
  const t = useRef({ s: 1, x: 0, y: 0, vw: 0, vh: 0, min: 0.1, max: 2, top: 0, bottom: 0, right: 0, listo: false });
  const [escala, setEscala] = useState(0);
  const [minimo, setMinimo] = useState(1);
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
    // la foto siempre cubre la pantalla (Jacobo, 2026-12-10: sin franjas vacías); solo puede quedar
    // un borde debajo del panel o de la barra de abajo, que lo tapan
    v.x = sw <= v.vw ? (v.vw - sw) / 2 : Math.min(0, Math.max(v.vw - v.right - sw, v.x));
    v.y = sh <= v.vh ? (v.vh - sh) / 2 : Math.min(0, Math.max(v.vh - v.bottom - sh, v.y));
  }, [W, H]);

  const encuadrar = useCallback(
    (b: Caja, animar: boolean, piso = 0) => {
      const v = t.current;
      const bw = (b[2] - b[0]) * 1.25;
      const bh = (b[3] - b[1]) * 1.6;
      const anchoUtil = v.vw - v.right;
      const altoUtil = v.vh - v.top - v.bottom;
      // la escala se limita antes de centrar (si no, el centro se calcula para otra escala)
      v.s = Math.min(v.max, Math.max(v.min, piso, Math.min(anchoUtil / bw, altoUtil / bh)));
      v.x = anchoUtil / 2 - ((b[0] + b[2]) / 2) * v.s;
      v.y = v.top + altoUtil / 2 - ((b[1] + b[3]) / 2) * v.s;
      limitar();
      aplicar(animar);
      setEscala(v.s);
      setMinimo(v.min);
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
      const hojaEl = document.querySelector<HTMLElement>('[data-hoja]');
      const anchoHoja = hojaEl && getComputedStyle(hojaEl).display !== 'none' ? hojaEl.getBoundingClientRect().width : 0;
      v.right = !ancho ? 0 : panel === 'oculto' || !anchoHoja ? 24 : anchoHoja + 30;
      v.min = Math.max(v.vw / W, v.vh / H);
      v.max = Math.max(v.min * 4, (v.vw / W) * 2.4);
      if (!v.listo) {
        v.listo = true;
        encuadrar(todos, false, 0);
      } else {
        limitar();
        aplicar();
        setEscala(v.s);
        setMinimo(v.min);
      }
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    // la hoja también: al arrastrar su borde o mientras se anima su ancho, la cámara le deja espacio
    const hoja = document.querySelector<HTMLElement>('[data-hoja]');
    if (hoja) ro.observe(hoja);
    return () => ro.disconnect();
  }, [W, H, todos, encuadrar, limitar, aplicar, panel]);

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
      const s1 = Math.max(v.s, v.min * 1.5);
      v.x = v.vw / 2 - cx * s1;
      v.y = v.vh * 0.2 - cy * s1;
      v.s = s1;
    }
    limitar();
    aplicar(true);
    setEscala(v.s);
  }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps -- solo cuando cambia el lote

  // 'ver en el mapa': en el computador la cámara se acerca al lote (en el celular ya lo centra la ficha)
  useEffect(() => {
    const l = foco && p.lots.find((x) => x.code === foco.code);
    const v = t.current;
    if (!l || !v.listo || v.vw < 1024) return;
    const [x0, y0, x1, y1] = caja(poly(l));
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const r = Math.max(x1 - x0, y1 - y0) * 0.85;
    encuadrar([cx - r, cy - r * 0.55, cx + r, cy + r * 0.55], true, 0);
  }, [foco]); // eslint-disable-line react-hooks/exhaustive-deps -- solo cuando se pide el foco

  // la pista (y en el celular la manito que va y viene) aparece cuando el mapa entra en pantalla y
  // se va sola o al primer toque (Jacobo, 2026-12-10: sin ella no se entiende que se puede mover)
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = vp.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && e.intersectionRatio > 0.5 && setVisto(true), { threshold: [0.5] });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!visto) return;
    const id = window.setTimeout(() => setPista(false), 6500);
    return () => window.clearTimeout(id);
  }, [visto]);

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
  // del todo alejado, arrastrar hacia arriba o abajo baja la página; acercado, el dedo mueve el mapa
  const libre = escala <= minimo * 1.02;

  return (
    <div
      ref={vp}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={(e) => punteros.current.delete(e.pointerId)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}
      className={`lotes-aparece absolute inset-0 select-none ${libre ? 'touch-pan-y' : 'touch-none'} ${hover ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
    >
      {/* fondo: la misma foto, desenfocada, para cuando se aleja del todo */}
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- fondo decorativo
        <img aria-hidden src={url} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl" />
      ) : null}

      <div ref={st} className="absolute top-0 left-0 origin-top-left will-change-transform" style={{ width: W, height: H, opacity: escala ? 1 : 0 }}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- la foto se sirve tal cual, con los polígonos encima
          <img src={url} alt={tr('Foto aérea ilustrativa de {name} con los lotes señalados', { name: p.name })} width={W} height={H} draggable={false} className="block h-full w-full" />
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
          {foco && p.lots.some((l) => l.code === foco.code) ? (
            <g key={foco.n} style={{ pointerEvents: 'none' }}>
              <mask id={`foco-${foco.n}`}>
                <rect width={W} height={H} fill="#fff" />
                <polygon points={pts(poly(p.lots.find((l) => l.code === foco.code)!))} fill="#000" />
              </mask>
              <rect width={W} height={H} mask={`url(#foco-${foco.n})`} className="lotes-foco-sombra" style={{ fill: '#05080a' }} />
              <polygon
                points={pts(poly(p.lots.find((l) => l.code === foco.code)!))}
                vectorEffect="non-scaling-stroke"
                className="lotes-foco-brillo"
                style={{ fill: 'none', stroke: '#fff', strokeLinejoin: 'round' }}
              />
            </g>
          ) : null}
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
      <div className="absolute top-1/2 right-3 z-20 flex -translate-y-1/2 flex-col gap-2 lg:right-[calc(var(--hoja)+34px)]" onPointerDown={(e) => e.stopPropagation()}>
        <BotonMapa label={tr('Acercar')} onClick={() => zoom(1.5, undefined, undefined, true)}>
          <Plus className="size-5" />
        </BotonMapa>
        <BotonMapa label={tr('Alejar')} onClick={() => zoom(1 / 1.5, undefined, undefined, true)}>
          <Minus className="size-5" />
        </BotonMapa>
        <BotonMapa label={tr('Ver todo el loteo')} onClick={() => encuadrar(todos, true, 0)}>
          <Locate className="size-5" />
        </BotonMapa>
      </div>

      {/* tooltip del computador */}
      {hover && hover !== sel ? <HoverTip p={p} code={hover} /> : null}

      <p
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 bottom-[118px] z-20 mx-auto w-max max-w-[88vw] rounded-[4px] bg-black/65 px-3.5 py-2 text-center font-[family-name:var(--l-mono)] text-[11px] tracking-[0.08em] text-white uppercase backdrop-blur-md transition-opacity duration-500 lg:bottom-10 lg:left-0 lg:right-[calc(var(--hoja)+22px)] ${pista && visto ? 'opacity-100' : 'opacity-0'}`}
      >
        {tr('Toque un lote · arrastre y pellizque para recorrer')}
      </p>
      {pista && visto ? (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[42%] z-20 flex justify-center lg:hidden">
          <span className="montaje-manito grid size-16 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm">
            <Hand className="size-8" />
          </span>
        </div>
      ) : null}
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
      className="grid size-11 place-items-center rounded-[6px] border border-white/30 bg-black/45 text-white backdrop-blur-md"
    >
      {children}
    </button>
  );
}

function HoverTip({ p, code }: { p: Loteo; code: string }) {
  const { tr } = useTr();
  const l = p.lots.find((x) => x.code === code);
  if (!l) return null;
  return (
    <div className="pointer-events-none absolute top-[128px] left-8 z-20 hidden rounded-[6px] border-l-4 border-[var(--l-accent)] bg-[var(--l-panel)] px-4 py-3 text-[var(--l-ink)] shadow-xl lg:block">
      <p className="font-[family-name:var(--l-mono)] text-[11px] tracking-[0.14em] text-[var(--l-ocre)] uppercase">
        {tr('Lote {code}', { code: l.code })} · {tr(ESTADO[l.status].label)}
      </p>
      <p className="mt-1 text-[15px] font-medium">
        {l.name} · {m2(l.areaM2)} · {l.status === 'vendido' ? tr('Vendido') : millones(l.priceCOP)}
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

function fraseSeparar(tr: (es: string, vars?: Record<string, string | number>) => string, proyecto: string, l: Lote) {
  const v = { code: l.code, name: l.name, p: proyecto, a: m2(l.areaM2), vista: l.view.toLowerCase(), precio: cop(l.priceCOP) };
  return l.status === 'vendido'
    ? tr('Hola, vi que el lote {code} de {p} está vendido. ¿Hay alguno parecido disponible ({a}, vista {vista})?', v)
    : l.status === 'separado'
      ? tr('Hola, el lote {code} ({name}) de {p} aparece separado. ¿Me avisan si se libera?', v)
      : tr('Hola, quiero separar el lote {code} ({name}) de {p}, de {a} por {precio}. ¿Sigue disponible?', v);
}

const MONO = 'font-[family-name:var(--l-mono)]';
const DISPLAY = 'font-[family-name:var(--l-display)]';

function Ficha({
  p,
  lote: l,
  foto,
  pano,
  dentro,
  amplio,
  onAmpliar,
  similares,
  onSel,
  onClose,
  onLista,
  waHref,
}: {
  p: Loteo;
  lote: Lote;
  foto: { src: string; text?: string } | null;
  pano: { url: string; file: string } | null;
  /** el lote por dentro: su 360° con una casa de ejemplo y la toma desde la vía (lotes.py -- dentro) */
  dentro: { pano: { url: string; file: string } | null; lado: string | null } | null;
  amplio: boolean;
  onAmpliar: () => void;
  /** si está vendido: los disponibles que más se le parecen (misma vista, área parecida) */
  similares: Lote[];
  onSel: (code: string) => void;
  onClose: () => void;
  onLista: () => void;
  waHref: string;
}) {
  const { tr, vistaDe, lang } = useTr();
  const e = ESTADO[l.status];
  const en360 = amplio && pano;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
        {/* cabecera: la vista del lote, con su sello y su nombre encima */}
        <div className="relative isolate overflow-hidden">
          {en360 ? (
            <div className="aspect-[16/9] w-full border-t-[64px] border-[var(--l-deep)] bg-[var(--l-deep)] box-content">
              <Visor360 key={pano.file} url={pano.url} file={pano.file} alt={tr('{vista} en 360° (imagen ilustrativa)', { vista: vistaDe(l.view) })} lang={lang} />
            </div>
          ) : foto ? (
            // eslint-disable-next-line @next/next/no-img-element -- foto de contenido, ya optimizada en el pipeline
            <img
              src={foto.src}
              alt={tr('{vista} del lote {code} (imagen ilustrativa)', { vista: vistaDe(l.view), code: l.code })}
              width={960}
              height={640}
              className="aspect-[16/8] w-full object-cover lg:aspect-[16/10]"
            />
          ) : (
            <div className="aspect-[16/8] w-full bg-[radial-gradient(120%_90%_at_50%_85%,#2b3d2c,var(--l-deep))] lg:aspect-[16/10]" />
          )}
          {en360 ? null : <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgb(10_16_12/0.45)_0%,transparent_32%,transparent_48%,rgb(10_16_12/0.86)_100%)]" />}
          <span aria-hidden className="absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-white/60 lg:hidden" />
          <span className={`${MONO} absolute top-3.5 left-4 z-10 inline-flex items-center gap-1.5 rounded-[2px] px-2 py-1 text-[11px] tracking-[0.14em] text-white uppercase`} style={{ background: e.color }}>
            <span aria-hidden className="size-1.5 bg-white" />
            {tr(e.label)}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Cerrar la ficha')}
            className="absolute top-2.5 right-2.5 z-10 grid size-11 place-items-center rounded-[6px] border border-white/25 bg-black/35 text-white backdrop-blur-md"
          >
            <X className="size-4" />
          </button>
          <button
            type="button"
            onClick={onAmpliar}
            aria-pressed={amplio}
            aria-label={amplio ? tr('Reducir') : pano ? tr('Ver en grande y en 360°') : tr('Ver en grande')}
            title={amplio ? tr('Reducir') : pano ? tr('Ver en grande y en 360°') : tr('Ver en grande')}
            className={`${MONO} absolute top-2.5 right-[62px] z-10 hidden min-h-11 items-center gap-2 rounded-[6px] border px-3 text-[11px] tracking-[0.12em] uppercase transition-colors lg:flex ${!amplio && pano ? 'boton-360' : 'border-white/25 bg-black/35 text-white backdrop-blur-md hover:bg-black/55'}`}
          >
            {amplio ? <Minimize2 className="size-4" /> : pano ? <Rotate3d className="icono-360 size-4" /> : <Maximize2 className="size-4" />}
            <span aria-hidden>{amplio ? tr('Reducir') : pano ? tr('Ver en 360°') : tr('Ampliar')}</span>
          </button>
          <div className={en360 ? 'px-5 pt-4 text-[var(--l-ink)]' : 'pointer-events-none absolute inset-x-0 bottom-0 px-5 pb-4 text-[var(--l-onDeep)]'}>
            <p className={`${MONO} text-[11px] tracking-[0.18em] uppercase opacity-85`}>
              {tr('Lote {code} · Manzana {m}', { code: l.code, m: l.manzana.replace(/\D/g, '') })}
            </p>
            <h3 className={`${DISPLAY} mt-1 text-[36px] leading-[0.95] italic [font-variation-settings:'SOFT'_100]`}>{l.name}</h3>
          </div>
        </div>
        {foto ? (
          <p className={`${DISPLAY} px-5 pt-3 text-[14px] leading-snug text-[var(--l-muted)] italic`}>
            {vistaDe(l.view)}. {foto.text} {tr('Imagen ilustrativa.')}
          </p>
        ) : null}

        {/* el precio */}
        <div className="px-5 pt-4">
          {l.status === 'vendido' ? (
            <p className={`${DISPLAY} text-[20px] leading-snug`}>{tr(similares.length ? 'Este lote ya tiene dueño. Estos se le parecen y están disponibles:' : 'Este lote ya tiene dueño.')}</p>
          ) : (
            <div>
              <p className={`${MONO} text-[11px] tracking-[0.16em] text-[var(--l-ocre)] uppercase`}>{tr('Precio')}</p>
              <p className={`${DISPLAY} mt-1 text-[clamp(26px,8vw,34px)] leading-none tracking-[-0.01em] tabular-nums`}>{cop(l.priceCOP)}</p>
              <p className={`${MONO} mt-1.5 text-[12px] text-[var(--l-muted)]`}>{tr('{p} por m²', { p: cop(Math.round(l.priceCOP / l.areaM2)) })}</p>
            </div>
          )}
        </div>


        {l.status === 'vendido' && similares.length ? (
          <ul className="mx-5 mt-3 grid gap-2">
            {similares.map((x) => (
              <li key={x.code}>
                <button
                  type="button"
                  onClick={() => onSel(x.code)}
                  className="group flex min-h-12 w-full items-center gap-3 rounded-[6px] border border-[var(--l-ink)]/15 bg-white/50 px-3 py-2 text-left transition-colors hover:border-[var(--l-accent)]"
                >
                  <span aria-hidden className="size-2.5 flex-none rounded-full" style={{ background: ESTADO.disponible.map }} />
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-[14.5px] font-medium">
                      {x.code} · {x.name}
                    </span>
                    <span className={`${MONO} text-[11.5px] text-[var(--l-muted)]`}>
                      {m2(x.areaM2)} · {vistaDe(x.view)} · {millones(x.priceCOP)}
                    </span>
                  </span>
                  <ArrowRight className="size-4 flex-none text-[var(--l-accent)] transition-transform group-hover:translate-x-0.5" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {/* el plano del lote con sus medidas: lo que más mira quien compra; crece con el panel */}
        <figure className="mx-5 mt-5 rounded-[6px] border border-[var(--l-ink)]/12 bg-white/40 px-2 py-3">
          <PlanoLote p={p} lote={l} grande={amplio} />
          <figcaption className={`${MONO} mt-2 text-center text-[11.5px] tracking-[0.12em] text-[var(--l-muted)] uppercase`}>
            {tr('{a} de frente × {b} de fondo', { a: `${l.frontM} m`, b: `${l.depthM} m` })}
          </figcaption>
        </figure>

        {/* libro de medidas */}
        <dl className="mx-5 mt-4 border-t-2 border-[var(--l-ink)]">
          {[
            [tr('Área'), m2(l.areaM2)],
            [tr('Frente × fondo'), `${l.frontM} × ${l.depthM} m`],
            [tr('Vista'), l.view],
          ].map(([k, v]) => (
            <div key={k} className="flex items-baseline gap-2 border-b border-dashed border-[var(--l-line)] py-2.5">
              <dt className={`${MONO} text-[11px] tracking-[0.14em] text-[var(--l-ocre)] uppercase`}>{k}</dt>
              <span aria-hidden className="flex-1" />
              <dd className="text-[15px] font-medium tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        {l.tags.length ? (
          <ul className="flex flex-wrap gap-1.5 px-5 pt-4 pb-5">
            {l.tags.map((t) => (
              <li key={t} className={`${MONO} inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--l-ink)]/25 px-2 py-1 text-[11px] tracking-[0.08em] uppercase`}>
                <span aria-hidden className="size-1.5 rotate-45 bg-[var(--l-accent)]" />
                {t}
              </li>
            ))}
          </ul>
        ) : (
          <div className="h-5" />
        )}

        {/* el lote por dentro: así se vería con una casa (de ejemplo) */}
        {dentro ? (
          <section className="border-t border-[var(--l-line)] px-5 pt-4 pb-5">
            <p className={`${MONO} text-[11px] tracking-[0.16em] text-[var(--l-ocre)] uppercase`}>{tr('El lote por dentro')}</p>
            <h4 className={`${DISPLAY} mt-1 text-[24px] leading-tight italic`}>{tr('Así se vería con su casa')}</h4>
            {dentro.pano && !en360 ? (
              <div className="mt-3 aspect-[16/10] overflow-hidden rounded-[6px] bg-[var(--l-deep)]">
                <Visor360 key={dentro.pano.file} url={dentro.pano.url} file={dentro.pano.file} alt={tr('El lote {code} en 360°, con una casa de ejemplo (imagen ilustrativa)', { code: l.code })} lang={lang} />
              </div>
            ) : null}
            {dentro.lado ? (
              // eslint-disable-next-line @next/next/no-img-element -- foto de contenido, ya optimizada en el pipeline
              <img src={dentro.lado} alt={tr('El lote {code} desde la vía, con una casa de ejemplo (imagen ilustrativa)', { code: l.code })} width={1638} height={1024} loading="lazy" decoding="async" className="mt-3 aspect-[16/10] w-full rounded-[6px] object-cover" />
            ) : null}
            <p className="mt-2 text-[12.5px] leading-snug text-[var(--l-muted)]">{tr('La casa es un ejemplo para imaginar el lote: no viene incluida. Imagen ilustrativa.')}</p>
          </section>
        ) : null}
      </div>

      {/* acciones */}
      <div className="flex-none border-t border-[var(--l-line)] bg-[var(--l-panel)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <a
          href={waHref}
          target="_blank"
          rel="noreferrer"
          className="group flex min-h-[54px] items-center gap-3 rounded-[6px] bg-[var(--l-deep)] pr-1.5 pl-4 text-[var(--l-onDeep)] transition-colors hover:bg-[var(--l-ink)]"
        >
          <MessageCircle className="size-5 flex-none opacity-80" />
          <span className="flex-1 text-[15px] font-semibold">
            {tr(l.status === 'vendido' ? 'Preguntar por uno parecido' : l.status === 'separado' ? 'Avísenme si se libera' : 'Separar por WhatsApp')}
          </span>
          <span className="grid size-[42px] flex-none place-items-center rounded-[4px] bg-[var(--l-accent)] text-[var(--l-accentInk)] transition-transform group-hover:translate-x-0.5">
            <ArrowRight className="size-5" />
          </span>
        </a>
        <button
          type="button"
          onClick={onLista}
          className={`${MONO} mt-1 flex min-h-11 w-full items-center justify-between px-1 text-[11px] tracking-[0.14em] text-[var(--l-muted)] uppercase hover:text-[var(--l-ink)]`}
        >
          {tr('Ver lista de los {n} lotes', { n: p.lots.length })}
          <List className="size-4" />
        </button>
      </div>
    </div>
  );
}

/** distancia de un punto a un segmento */
function aSegmento([px, py]: Pt, [ax, ay]: Pt, [bx, by]: Pt) {
  const dx = bx - ax;
  const dy = by - ay;
  const k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + k * dx), py - (ay + k * dy));
}

/** el lote dibujado con sus medidas y el lado que da a la vía (sale del plano de lotes.json) */
function PlanoLote({ p, lote: l, grande = false }: { p: Loteo; lote: Lote; grande?: boolean }) {
  const { tr } = useTr();
  const q = l.polygon as Pt[];
  const [x0, y0, x1, y1] = caja(q);
  const w = x1 - x0;
  const h = y1 - y0;
  // grande (panel ancho): el plano crece y las medidas se leen de lejos, que es lo que mira quien compra
  const G = grande ? 4.5 : 1.7;
  const fs = grande ? 17 : 13; // medidas
  const fa = grande ? 15 : 12; // área
  const fv = grande ? 10 : 8; // VÍA
  const k = (86 * G) / Math.max(w, h);
  const a = ([x, y]: Pt): Pt => [ox + (x - x0) * k, oy + (y - y0) * k];
  // el lado más cercano a una vía es el frente
  const lados = { izq: [x0, (y0 + y1) / 2], der: [x1, (y0 + y1) / 2], arr: [(x0 + x1) / 2, y0], aba: [(x0 + x1) / 2, y1] } as Record<string, Pt>;
  const segs = p.roads.flatMap((r) => (r.points as Pt[]).slice(1).map((b, i) => [(r.points as Pt[])[i]!, b] as [Pt, Pt]));
  const lado = (Object.keys(lados) as (keyof typeof lados)[]).reduce(
    (m, n) => {
      const d = Math.min(...segs.map(([s0, s1]) => aSegmento(lados[n]!, s0, s1)));
      return d < m.d ? { n, d } : m;
    },
    { n: 'aba', d: Infinity },
  ).n;
  const horizontal = lado === 'arr' || lado === 'aba';
  // el lienzo se ajusta a la forma del lote: margen solo donde va una cota o la vía
  const pc = fs + 10 + 6 * G; // cota
  const pv = 10 * G + 4; // vía
  const p0 = 6;
  const pTop = lado === 'arr' ? pv : pc;
  const pBot = lado === 'arr' ? pc : lado === 'aba' ? pv : p0;
  const pIzq = lado === 'izq' ? pv : pc;
  const pDer = lado === 'izq' ? pc : lado === 'der' ? pv : p0;
  const VW = w * k + pIzq + pDer;
  const VH = h * k + pTop + pBot;
  const ox = pIzq;
  const oy = pTop;
  const mAncho = horizontal ? l.frontM : l.depthM;
  const mAlto = horizontal ? l.depthM : l.frontM;
  const [bx0, by0] = a([x0, y0]);
  const [bx1, by1] = a([x1, y1]);
  const gv = 7 * G; // grueso de la vía
  const sep = 3 * G;
  const via =
    lado === 'aba'
      ? { x: bx0, y: by1 + sep, w: bx1 - bx0, h: gv }
      : lado === 'arr'
        ? { x: bx0, y: by0 - sep - gv, w: bx1 - bx0, h: gv }
        : lado === 'izq'
          ? { x: bx0 - sep - gv, y: by0, w: gv, h: by1 - by0 }
          : { x: bx1 + sep, y: by0, w: gv, h: by1 - by0 };
  // las cotas van del lado contrario a la vía
  const cy = lado === 'arr' ? by1 + 6 * G : by0 - 6 * G;
  const cx = lado === 'izq' ? bx1 + 6 * G : bx0 - 6 * G;
  const ty = lado === 'arr' ? cy + fs + 2 : cy - 5;
  const tx = lado === 'izq' ? cx + fs + 2 : cx - 5;
  return (
    <svg
      viewBox={`0 0 ${VW} ${VH}`}
      className={grande ? 'mx-auto h-auto w-full max-w-[680px]' : 'mx-auto h-auto w-full max-w-[340px]'}
      role="img"
      aria-label={tr('Plano del lote {code}: {a} de frente por {b} de fondo', { code: l.code, a: `${l.frontM} m`, b: `${l.depthM} m` })}
    >
      <rect x={via.x} y={via.y} width={via.w} height={via.h} style={{ fill: 'var(--l-ink)', opacity: 0.14 }} />
      <text
        x={via.x + via.w / 2}
        y={via.y + via.h / 2}
        dy="0.35em"
        textAnchor="middle"
        transform={horizontal ? undefined : `rotate(-90 ${via.x + via.w / 2} ${via.y + via.h / 2})`}
        style={{ fontFamily: 'var(--l-mono)', fontSize: fv, letterSpacing: 1.2, fill: 'var(--l-ink)', opacity: 0.7 }}
      >
        {tr('VÍA')}
      </text>
      <polygon points={pts(q.map(a))} style={{ fill: 'var(--l-accent)', fillOpacity: 0.12, stroke: 'var(--l-ink)', strokeWidth: grande ? 2 : 1.4, strokeLinejoin: 'round' }} />
      {/* cotas */}
      <g style={{ stroke: 'var(--l-ocre)', strokeWidth: grande ? 1.2 : 0.8 }}>
        <line x1={bx0} y1={cy} x2={bx1} y2={cy} />
        <line x1={bx0} y1={cy - 3} x2={bx0} y2={cy + 3} />
        <line x1={bx1} y1={cy - 3} x2={bx1} y2={cy + 3} />
        <line x1={cx} y1={by0} x2={cx} y2={by1} />
        <line x1={cx - 3} y1={by0} x2={cx + 3} y2={by0} />
        <line x1={cx - 3} y1={by1} x2={cx + 3} y2={by1} />
      </g>
      <text x={(bx0 + bx1) / 2} y={ty} textAnchor="middle" style={{ fontFamily: 'var(--l-mono)', fontSize: fs, fill: 'var(--l-ocre)', fontWeight: 500 }}>
        {mAncho} m
      </text>
      <text x={tx} y={(by0 + by1) / 2} textAnchor="middle" transform={`rotate(-90 ${tx} ${(by0 + by1) / 2})`} style={{ fontFamily: 'var(--l-mono)', fontSize: fs, fill: 'var(--l-ocre)', fontWeight: 500 }}>
        {mAlto} m
      </text>
      <text x={(bx0 + bx1) / 2} y={(by0 + by1) / 2} dy="0.35em" textAnchor="middle" style={{ fontFamily: 'var(--l-mono)', fontSize: fa, fill: 'var(--l-ink)', opacity: 0.8 }}>
        {m2(l.areaM2)}
      </text>
    </svg>
  );
}

/** un lote en una fila: su estado, su vista y su precio (la lista completa y el panel del mapa en computador) */
function FilaLote({ l, activo = false, onSel }: { l: Lote; activo?: boolean; onSel: (code: string) => void }) {
  const { tr, vistaDe } = useTr();
  return (
    <button
      type="button"
      onClick={() => onSel(l.code)}
      aria-current={activo ? 'true' : undefined}
      className="grid min-h-14 w-full grid-cols-[14px_52px_1fr_auto] items-center gap-3 px-5 py-3 text-left hover:bg-[var(--l-bg)] aria-[current]:bg-[var(--l-bg)]"
    >
      <span aria-hidden className="size-2.5" style={{ background: ESTADO[l.status].color }} />
      <span className="font-[family-name:var(--l-mono)] text-[13px] font-medium">{l.code}</span>
      <span className="min-w-0">
        <span className="block truncate font-[family-name:var(--l-display)] text-[17px] italic">{l.name}</span>
        <span className="block text-[13px] text-[var(--l-muted)]">
          {m2(l.areaM2)} · {vistaDe(l.view)}
        </span>
      </span>
      <span className="text-right font-[family-name:var(--l-mono)] text-[12.5px] tabular-nums">{l.status === 'disponible' ? millones(l.priceCOP) : <span className="text-[var(--l-muted)]">{tr(ESTADO[l.status].label)}</span>}</span>
    </button>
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
  const { tr } = useTr();
  const lotes = p.lots.filter(pasa);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-none items-center justify-between gap-3 px-5 pt-3 pb-3 lg:pt-5">
        <div>
          <h3 className="font-[family-name:var(--l-display)] text-[30px] leading-tight italic">{filtro ? tr('{a} de {b} lotes', { a: lotes.length, b: p.lots.length }) : tr('Los {n} lotes', { n: p.lots.length })}</h3>
          {filtro ? <p className="font-[family-name:var(--l-mono)] text-[11px] tracking-[0.1em] text-[var(--l-ocre)] uppercase">{tr('Con el filtro de arriba')}</p> : null}
        </div>
        <button type="button" onClick={onClose} aria-label={tr('Cerrar la lista')} className="grid size-11 flex-none place-items-center rounded-[6px] border border-[var(--l-ink)]/25">
          <X className="size-4" />
        </button>
      </div>
      <ul className="min-h-0 flex-1 divide-y divide-dashed divide-[var(--l-line)] overflow-y-auto overscroll-contain border-t-2 border-[var(--l-ink)] pb-[env(safe-area-inset-bottom)]">
        {lotes.map((l) => (
          <li key={l.code}>
            <FilaLote l={l} activo={sel === l.code} onSel={onSel} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ sin el mapa: tarjetas y vistas */

function LotesSinMapa({
  p,
  urls,
  vistas,
  vista,
  setVista,
  soloLibres,
  setSoloLibres,
  pasa,
  wa,
  onMapa,
}: {
  p: Loteo;
  urls: Record<string, string>;
  vistas: string[];
  vista: string;
  setVista: (v: string) => void;
  soloLibres: boolean;
  setSoloLibres: (f: (x: boolean) => boolean) => void;
  pasa: (l: Lote) => boolean;
  wa: (texto: string) => string;
  onMapa: (code: string) => void;
}) {
  const { tr, vistaDe } = useTr();
  // primero lo que se puede comprar; lo vendido se abre aparte, para no obligar a pasar por ahí
  const [verVendidos, setVerVendidos] = useState(false);
  const ORDEN = { disponible: 0, separado: 1, vendido: 2 };
  const todos = p.lots.filter(pasa).sort((a, b) => ORDEN[a.status] - ORDEN[b.status]);
  const enVenta = todos.filter((l) => l.status !== 'vendido');
  const vendidos = todos.length - enVenta.length;
  const lotes = verVendidos || !enVenta.length ? todos : enVenta;
  const foto = (l: Lote) => {
    const v = p.views.find((x) => x.name === l.view);
    return v?.image ? urls[v.image] : undefined;
  };
  const chip = (on: boolean) =>
    `${MONO} min-h-10 flex-none rounded-[4px] border px-3.5 text-[11.5px] tracking-[0.1em] uppercase transition-colors ${on ? 'border-[var(--l-ink)] bg-[var(--l-ink)] text-[var(--l-bg)]' : 'border-[var(--l-ink)]/25 bg-[var(--l-panel)]'}`;
  return (
    <section id="lotes" className="mx-auto max-w-6xl scroll-mt-2 px-5 pt-14 lg:px-10 lg:pt-20">
      <p className={`${MONO} text-[11.5px] tracking-[0.2em] text-[var(--l-ocre)] uppercase`}>{tr('Sin mapa')}</p>
      <h2 className={`${DISPLAY} mt-2 text-[44px] leading-none tracking-[-0.01em] italic lg:text-[64px]`}>{tr('Todos los lotes')}</h2>
      <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-[var(--l-muted)]">
        {tr('La misma información del mapa, en una lista: la vista de cada lote, su área, su precio y cómo separarlo.')}
      </p>

      <div role="group" aria-label={tr('Filtrar los lotes')} className="sticky top-0 z-10 -mx-5 mt-6 flex gap-2 overflow-x-auto bg-[var(--l-bg)]/95 px-5 py-3 backdrop-blur-md [scrollbar-width:none] lg:mx-0 lg:px-0">
        {['todas', ...vistas].map((v) => (
          <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)} className={chip(vista === v)}>
            {v === 'todas' ? tr('Todos') : vistaDe(v)}
          </button>
        ))}
        <button type="button" aria-pressed={soloLibres} onClick={() => setSoloLibres((x) => !x)} className={`${chip(soloLibres)} flex items-center gap-2`}>
          <span aria-hidden className="size-2" style={{ background: ESTADO.disponible.color }} />
          {tr('Solo disponibles')}
        </button>
      </div>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {lotes.map((l) => {
          const src = foto(l);
          const e = ESTADO[l.status];
          return (
            <li key={l.code} className="flex flex-col overflow-hidden rounded-[6px] border border-[var(--l-line)] bg-[var(--l-panel)]">
              <div className="relative">
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element -- foto de contenido, ya optimizada en el pipeline
                  <img src={src} alt={tr('{vista} del lote {code} (imagen ilustrativa)', { vista: vistaDe(l.view), code: l.code })} width={960} height={640} loading="lazy" className="aspect-[16/8] w-full object-cover" />
                ) : (
                  <div className="aspect-[16/8] w-full bg-[radial-gradient(120%_90%_at_50%_85%,#2b3d2c,var(--l-deep))]" />
                )}
                <span className={`${MONO} absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-[2px] px-2 py-1 text-[10.5px] tracking-[0.14em] text-white uppercase`} style={{ background: e.color }}>
                  <span aria-hidden className="size-1.5 bg-white" />
                  {tr(e.label)}
                </span>
              </div>
              <div className="flex flex-1 flex-col px-4 pt-3 pb-4">
                <p className={`${MONO} text-[11px] tracking-[0.16em] text-[var(--l-ocre)] uppercase`}>
                  {tr('Lote {code} · Manzana {m}', { code: l.code, m: l.manzana.replace(/\D/g, '') })}
                </p>
                <h3 className={`${DISPLAY} mt-1 text-[24px] leading-tight italic`}>{l.name}</h3>
                <p className={`${MONO} mt-2 text-[12px] text-[var(--l-muted)]`}>
                  {m2(l.areaM2)} · {l.frontM} × {l.depthM} m · {vistaDe(l.view)}
                </p>
                <p className={`${DISPLAY} mt-3 text-[24px] leading-none tabular-nums`}>{l.status === 'vendido' ? tr('Vendido') : cop(l.priceCOP)}</p>
                <div className="mt-4 flex gap-2 pt-1">
                  <a
                    href={wa(fraseSeparar(tr, p.name, l))}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[6px] bg-[var(--l-deep)] px-3 text-[14px] font-semibold text-[var(--l-onDeep)]"
                  >
                    <MessageCircle className="size-4" />
                    {tr(l.status === 'vendido' ? 'Preguntar por uno parecido' : l.status === 'separado' ? 'Avísenme si se libera' : 'Separar')}
                  </a>
                  <button
                    type="button"
                    onClick={() => onMapa(l.code)}
                    className={`${MONO} min-h-11 rounded-[6px] border border-[var(--l-ink)]/25 px-3 text-[11px] tracking-[0.1em] uppercase`}
                  >
                    {tr('En el mapa')}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {vendidos && enVenta.length ? (
        <button type="button" aria-expanded={verVendidos} onClick={() => setVerVendidos((x) => !x)} className="mt-6 min-h-12 w-full rounded-[6px] border border-[var(--l-ink)]/25 px-5 text-[14px] sm:w-auto">
          {verVendidos ? tr('Ocultar los vendidos') : vendidos > 1 ? tr('Ver también los {n} vendidos', { n: vendidos }) : tr('Ver también el vendido')}
        </button>
      ) : null}
    </section>
  );
}

/** cada vista en grande, o en 360° si el lugar lo trae (`views[].pano`) */
function Vistas({ p, urls }: { p: Loteo; urls: Record<string, string> }) {
  const { tr, vistaDe, lang } = useTr();
  const vistas = p.views.filter((v) => (v.pano && urls[v.pano]) || (v.image && urls[v.image]));
  if (!vistas.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-5 pt-16 lg:px-10 lg:pt-24">
      <p className={`${MONO} text-[11.5px] tracking-[0.2em] text-[var(--l-ocre)] uppercase`}>{tr('Parado en el lote')}</p>
      <h2 className={`${DISPLAY} mt-2 text-[44px] leading-none tracking-[-0.01em] italic lg:text-[64px]`}>{tr('Lo que se ve desde cada lote')}</h2>
      <ul className="mt-8 grid gap-6 lg:grid-cols-2">
        {vistas.map((v) => {
          const pano = v.pano ? urls[v.pano] : undefined;
          return (
            <li key={v.name}>
              <div className="relative aspect-[16/10] overflow-hidden rounded-[6px] bg-[var(--l-deep)]">
                {pano ? (
                  <Visor360 url={pano} file={v.pano!} alt={tr('{vista} en 360° (imagen ilustrativa)', { vista: vistaDe(v.name) })} lang={lang} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- foto de contenido, ya optimizada en el pipeline
                  <img src={urls[v.image!]} alt={tr('{vista} (imagen ilustrativa)', { vista: vistaDe(v.name) })} width={960} height={640} loading="lazy" className="h-full w-full object-cover" />
                )}
              </div>
              <h3 className={`${DISPLAY} mt-3 text-[26px] leading-tight italic`}>
                {vistaDe(v.name)}
                {pano ? <span className={`${MONO} marca-360 ml-2 align-middle text-[11px] tracking-[0.12em] not-italic`}>360°</span> : null}
              </h3>
              {v.text ? <p className="mt-1 text-[15px] leading-relaxed text-[var(--l-muted)]">{v.text}</p> : null}
              <p className={`${MONO} mt-2 text-[11px] tracking-[0.1em] text-[var(--l-muted)] uppercase`}>
                {tr('{n} lotes con esta vista', { n: p.lots.filter((l) => l.view === v.name).length })}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ la zona en el satélite */

const minutos = (m: number) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`);

/**
 * Dónde queda: la imagen satelital de Mapbox con la zona aproximada y los lugares numerados, con dos
 * encuadres (cerca y región) y la lista con los minutos en carro al lado; tocar un lugar encuadra la
 * zona y ese lugar. Sin token de Mapbox queda la lista sola (regla 2).
 */
type NivelZona = 'pais' | 'region' | 'cerca' | 'loteo';
const anchoQ = '(min-width: 640px)';
const suscribirAncho = (cb: () => void) => {
  const m = window.matchMedia(anchoQ);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};
/** los cuadritos de la transición: columnas × filas, con un retraso al azar fijo por cuadrito */
const MOSAICO = { c: 14, f: 10 };
const retrasos = Array.from({ length: MOSAICO.c * MOSAICO.f }, (_, i) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return Math.round((x - Math.floor(x)) * 320);
});

/**
 * La imagen que cambia como un acercamiento (Jacobo, 2026-12-10: "que se aleja… una transición de
 * cubitos blancos y luego otra vez la imagen"): la imagen se acerca o se aleja mientras la tapan
 * cuadritos blancos en desorden; cuando la siguiente ya cargó, entra desde el otro lado y los
 * cuadritos se van. Corre aunque el sistema pida menos movimiento (D-067).
 */
function ImagenZoom({ src, alt, dir, onLista }: { src: string; alt: string; dir: 1 | -1; onLista?: () => void }) {
  const [shown, setShown] = useState(src);
  const [tapado, setTapado] = useState(false);
  const [escala, setEscala] = useState({ v: 1, anim: false });
  const pedido = useRef(src);
  // 1) se va: se acerca (o se aleja) y se tapa (en el render, al cambiar la imagen pedida)
  const [anterior, setAnterior] = useState(src);
  if (src !== anterior) {
    setAnterior(src);
    setTapado(true);
    setEscala({ v: dir > 0 ? 1.45 : 0.72, anim: true });
  }
  useEffect(() => {
    if (src === shown) return;
    pedido.current = src;
    let vivo = true;
    const img = new Image();
    img.src = src;
    const carga = img.decode().catch(() => undefined);
    const salida = new Promise((r) => window.setTimeout(r, 560));
    Promise.all([carga, salida]).then(() => {
      if (!vivo || pedido.current !== src) return;
      // 2) la nueva entra desde el otro lado, todavía tapada
      setShown(src);
      setEscala({ v: dir > 0 ? 0.78 : 1.3, anim: false });
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!vivo) return;
          setEscala({ v: 1, anim: true });
          setTapado(false);
          onLista?.();
        }),
      );
    });
    return () => {
      vivo = false;
    };
  }, [src, shown, dir, onLista]);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- imagen estática de Mapbox o la foto aérea del loteo */}
      <img
        src={shown}
        alt={alt}
        decoding="async"
        draggable={false}
        className="h-full w-full object-cover"
        style={{
          transform: `scale(${escala.v})`,
          transition: escala.anim ? 'transform 620ms cubic-bezier(.4,0,.2,1)' : 'none',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 grid"
        style={{ gridTemplateColumns: `repeat(${MOSAICO.c}, 1fr)`, gridTemplateRows: `repeat(${MOSAICO.f}, 1fr)` }}
      >
        {retrasos.map((d, i) => (
          <span
            key={i}
            className="bg-white"
            style={{
              opacity: tapado ? 0.96 : 0,
              transform: tapado ? 'scale(1.02)' : 'scale(0.6)',
              transition: 'opacity 140ms linear, transform 180ms ease-out',
              transitionDelay: `${tapado ? d * 0.7 : d}ms`,
            }}
          />
        ))}
      </div>
    </>
  );
}

/**
 * Dónde queda (D-115, rehecha el 2026-12-10): una escalera de acercamientos, del país hasta los lotes
 * (Jacobo: "debería ser más de hacer zoom… una imagen satelital continental… poder acercarme hasta ver
 * la imagen que veo arriba"). País, región y cerca son la imagen satelital de Mapbox; el último escalón
 * es la foto de los lotes desde arriba. Se cambia con + y −, con los nombres de cada nivel o con doble
 * toque sobre la imagen; tocar un lugar de la lista encuadra la zona y ese lugar. Sin token de Mapbox
 * queda la lista sola (regla 2).
 */
function Zona({ p, foto }: { p: Loteo; foto?: string }) {
  const { tr, lang } = useTr();
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const niveles: NivelZona[] = foto ? ['pais', 'region', 'cerca', 'loteo'] : ['pais', 'region', 'cerca'];
  const [nivel, setNivel] = useState(2);
  const [lugarSel, setLugarSel] = useState<number | null>(null);
  const [dir, setDir] = useState<1 | -1>(1);
  const ancho = useSyncExternalStore(suscribirAncho, () => window.matchMedia(anchoQ).matches, () => true);
  const z = p.zone;
  if (!z) return null;
  const tema = temaLotes(p);
  const n = niveles[nivel] ?? 'cerca';
  const vista: VistaZona = lugarSel ?? (n === 'loteo' ? 'cerca' : n);
  const [w, h] = ancho ? [960, 600] : [600, 750];
  const src =
    n === 'loteo' && lugarSel === null && foto
      ? foto
      : urlZona({ token: token!, zone: z, vista, ancho: w, alto: h, lang, relleno: tema.accent, pin: tema.deep });
  const lugar = lugarSel !== null ? z.places[lugarSel] : undefined;
  const alt =
    n === 'loteo' && !lugar
      ? tr('Los lotes desde arriba (imagen ilustrativa)')
      : lugar
        ? tr('Imagen satelital: la zona aproximada de {name} y {lugar}', { name: p.name, lugar: lugar.name })
        : tr('Imagen satelital de la zona aproximada de {name} y los lugares cercanos', { name: p.name });
  const ir = (k: number) => {
    const destino = Math.max(0, Math.min(niveles.length - 1, k));
    if (destino === nivel && lugarSel === null) return;
    setDir(destino >= nivel ? 1 : -1);
    setLugarSel(null);
    setNivel(destino);
  };
  const etiqueta: Record<NivelZona, string> = { pais: tr('País'), region: tr('Región'), cerca: tr('Cerca'), loteo: tr('Los lotes') };
  return (
    <section className="mx-auto max-w-6xl px-5 pt-16 lg:px-10 lg:pt-24">
      <p className={`${MONO} text-[11.5px] tracking-[0.2em] text-[var(--l-ocre)] uppercase`}>{tr('Dónde queda')}</p>
      <h2 className={`${DISPLAY} mt-2 text-[44px] leading-none tracking-[-0.01em] italic lg:text-[64px]`}>{tr('La zona')}</h2>
      <p className="mt-3 text-[15px] text-[var(--l-muted)]">{p.city}</p>
      <div className={`mt-8 grid gap-6 ${token ? 'lg:grid-cols-[1fr_340px]' : ''}`}>
        {token ? (
          <div
            className="relative aspect-[4/5] overflow-hidden rounded-[6px] bg-[var(--l-deep)] select-none sm:aspect-[16/10]"
            onDoubleClick={() => ir(nivel + 1)}
          >
            <ImagenZoom src={src} alt={alt} dir={dir} />
            {/* los escalones: dónde se está y a dónde se puede ir */}
            <div className="absolute top-3 left-3 flex rounded-[4px] border border-[var(--l-onDeep)]/40 bg-[var(--l-deep)]/80 p-0.5 backdrop-blur">
              {niveles.map((nv, k) => (
                <button
                  key={nv}
                  type="button"
                  onClick={() => ir(k)}
                  aria-pressed={k === nivel && lugarSel === null}
                  className={`${MONO} min-h-10 px-2.5 text-[10.5px] tracking-[0.12em] uppercase transition-colors sm:px-3.5 sm:text-[11px] ${k === nivel && lugarSel === null ? 'bg-[var(--l-onDeep)] text-[var(--l-deep)]' : 'text-[var(--l-onDeep)]'}`}
                >
                  {etiqueta[nv]}
                </button>
              ))}
            </div>
            <div className="absolute right-3 bottom-10 flex flex-col overflow-hidden rounded-[4px] border border-[var(--l-onDeep)]/40 bg-[var(--l-deep)]/80 text-[var(--l-onDeep)] backdrop-blur">
              <button type="button" onClick={() => ir(nivel + 1)} disabled={nivel >= niveles.length - 1 && lugarSel === null} aria-label={tr('Acercar')} className="grid size-11 place-items-center disabled:opacity-35">
                <Plus aria-hidden className="size-4" />
              </button>
              <span aria-hidden className="mx-2 h-px bg-[var(--l-onDeep)]/30" />
              <button type="button" onClick={() => ir(nivel - 1)} disabled={nivel <= 0 && lugarSel === null} aria-label={tr('Alejar')} className="grid size-11 place-items-center disabled:opacity-35">
                <Minus aria-hidden className="size-4" />
              </button>
            </div>
          </div>
        ) : null}
        <div>
          <p className={`${MONO} text-[11px] tracking-[0.14em] text-[var(--l-muted)] uppercase`}>{tr('En carro, más o menos')}</p>
          <ul className="mt-2">
            {z.places.map((l, i) => (
              <li key={l.name}>
                <button
                  type="button"
                  onClick={() => {
                    setDir(niveles[nivel] === 'pais' || niveles[nivel] === 'region' ? 1 : -1);
                    setLugarSel(i);
                  }}
                  disabled={!token}
                  aria-pressed={lugarSel === i}
                  className={`flex min-h-12 w-full items-baseline gap-3 border-b border-dashed border-[var(--l-line)] py-2.5 text-left text-[15px] transition-colors enabled:hover:text-[var(--l-accent)] ${lugarSel === i ? 'text-[var(--l-accent)]' : ''}`}
                >
                  {token ? <span className={`${MONO} w-5 text-[12px] text-[var(--l-muted)] tabular-nums`}>{i + 1}</span> : null}
                  <span className="flex-1">{l.name}</span>
                  <span className={`${MONO} text-[13px] tabular-nums`}>{minutos(l.minutes)}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[13px] leading-relaxed text-[var(--l-muted)]">
            {tr('El proyecto es ficticio: el círculo marca una zona aproximada, no un predio. Los tiempos son aproximados.')}
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ lo que se comparte, con fotos */

function Amenidades({ p, urls }: { p: Loteo; urls: Record<string, string> }) {
  const { tr } = useTr();
  if (!p.amenities.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-5 py-14 lg:px-10 lg:py-20">
      <p className="font-[family-name:var(--l-mono)] text-[11.5px] tracking-[0.2em] text-[var(--l-ocre)] uppercase">{tr('Para todos los propietarios')}</p>
      <h2 className="mt-2 font-[family-name:var(--l-display)] text-[44px] leading-none tracking-[-0.01em] italic lg:text-[64px]">{tr('Lo que se comparte')}</h2>
      <ul className="-mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
        {p.amenities.map((a) => {
          const src = a.image ? urls[a.image] : undefined;
          return (
            <li key={a.id} className="w-[78%] flex-none snap-start sm:w-[46%] lg:w-auto">
              <div className="relative overflow-hidden rounded-[6px] bg-[var(--l-deep)]">
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element -- fotos de contenido, ya optimizadas en el pipeline
                  <img src={src} alt={tr('{name} (imagen ilustrativa)', { name: a.name })} width={960} height={720} loading="lazy" className="aspect-[4/5] w-full object-cover" />
                ) : (
                  <div className="aspect-[4/5] w-full bg-[radial-gradient(120%_90%_at_50%_80%,#2b3d2c,var(--l-deep))]" />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgb(10_16_12/0.85)] to-transparent p-4 pt-16 text-[var(--l-onDeep)]">
                  <h3 className="font-[family-name:var(--l-display)] text-[23px] leading-tight italic">{a.name}</h3>
                  {a.text ? <p className="mt-1 text-[14px] leading-snug opacity-90">{a.text}</p> : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-10 flex flex-wrap items-center gap-3">
        <a href="#mapa" className="inline-flex min-h-12 items-center rounded-[6px] bg-[var(--l-deep)] px-5 text-[15px] font-semibold text-[var(--l-onDeep)]">
          {tr('Volver al mapa')}
        </a>
        <a
          href={`https://wa.me/${p.whatsapp}?text=${encodeURIComponent(tr('Hola, quiero información de los lotes de {name}.', { name: p.name }))}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-12 items-center gap-2 rounded-[6px] border border-[var(--l-ink)]/30 px-5 text-[15px] font-medium"
        >
          <MessageCircle className="size-4" />
          {tr('Escribir a la sala de ventas')}
        </a>
      </div>
    </section>
  );
}
