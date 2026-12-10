'use client';

import { Check, MessageCircle, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import type { Proyecto, ProyectoUnit } from '@/lib/proyecto';
import { unitNoun } from '@/lib/unit-noun';

import { bbox, cop, m2, STATUS, waSeparar } from './estado';

const TABS = ['Plano y datos', 'Por dentro', 'La vista'] as const;
const VISTA_CORTA: Record<string, string> = { Cerros: 'los cerros', Ciudad: 'la ciudad', Interior: 'el interior de la manzana', Parque: 'el parque', 'Cerros y ciudad': 'los cerros y la ciudad' };
const VISTA_LARGA: Record<string, string> = { Cerros: 'los cerros orientales', Ciudad: 'la ciudad', Interior: 'el interior de la manzana, más silencioso', Parque: 'el parque, entre las copas de los árboles', 'Cerros y ciudad': 'los cerros y la ciudad, por encima de las torres vecinas' };

/**
 * Ficha del apartamento: panel a la derecha en computador, hoja que sube desde abajo en celular.
 * Plano, por dentro y la vista; el precio con una calculadora de cuota inicial; separar y comparar.
 */
export function Ficha({
  p,
  u,
  urls,
  comparing,
  onCompare,
  onClose,
}: {
  p: Proyecto;
  u: ProyectoUnit;
  urls: Record<string, string>;
  comparing: boolean;
  onCompare: () => void;
  onClose: () => void;
}) {
  const tipo = p.tipos[u.tipo]!;
  const [tab, setTab] = useState<(typeof TABS)[number]>('Plano y datos');
  const st = STATUS[u.status];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label={`${unitNoun(p).One} ${u.id}`}>
      <button type="button" aria-label="Cerrar" onClick={onClose} className="absolute inset-0 bg-black/40 animate-in fade-in" />
      <div className="absolute inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-2xl bg-[#f4f1ea] text-[#1c1b19] shadow-2xl animate-in slide-in-from-bottom duration-300 md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[460px] md:rounded-none md:slide-in-from-right">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-[#d9d3c7] bg-[#f4f1ea]/95 px-5 pb-3 pt-4 backdrop-blur">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#7d5f3b]">
              Piso {u.floor} · {tipo.name}
            </p>
            <h2 className="font-display text-3xl leading-tight">{unitNoun(p).One} {u.id}</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full px-3 py-1 text-xs font-medium" style={{ background: st.fill, color: st.ink }}>
              {st.label}
            </span>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="px-5 pb-8">
          <p className="mt-4 text-sm">
            <span className="font-display text-3xl">{cop(u.priceCOP)}</span>
            <span className="ml-2 text-xs text-black/55">precio de ejemplo</span>
          </p>

          <div className="mt-4 flex gap-1 border-b border-[#d9d3c7]" role="tablist" aria-label="Ver la ficha">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`-mb-px min-h-11 border-b-2 px-3 text-sm transition-colors ${tab === t ? 'border-[#1c1b19] font-medium' : 'border-transparent text-black/55'}`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="pt-4" role="tabpanel">
            {tab === 'Plano y datos' ? (
              <>
                <PlanoUnidad u={u} />
                <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-[#d9d3c7] text-sm">
                  {[
                    ['Área construida', m2(u.areaM2)],
                    ['Área privada', m2(u.privateM2)],
                    ['Alcobas', String(tipo.alcobas)],
                    ['Baños', String(tipo.banos)],
                    ['Balcón o terraza', u.balcony ? 'Sí, terraza en la cubierta' : 'No'],
                    ['Orientación', u.orientation[0]!.toUpperCase() + u.orientation.slice(1)],
                    ['Piso', String(u.floor)],
                    ['Vista', u.view],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-[#f4f1ea] px-3 py-2.5">
                      <dt className="text-[11px] uppercase tracking-[0.12em] text-black/50">{k}</dt>
                      <dd className="mt-0.5">{v}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : tab === 'Por dentro' ? (
              <div className="grid gap-3">
                {tipo.interiors.map((im) => (
                  <Imagen key={im.src} src={im.src} url={urls[im.src]} label={`${im.label} · ${tipo.name}`} />
                ))}
              </div>
            ) : (
              <div>
                <Imagen src={u.viewImage} url={urls[u.viewImage]} label={`Vista hacia ${VISTA_CORTA[u.view] ?? u.view.toLowerCase()}`} />
                <p className="mt-3 text-sm text-black/70">
                  Desde el piso {u.floor}, mirando al {u.orientation}: {VISTA_LARGA[u.view] ?? u.view.toLowerCase()}.
                  {u.floor >= 9 ? ' A esta altura la vista pasa por encima de los edificios vecinos.' : ''}
                </p>
              </div>
            )}
          </div>

          <Calculadora price={u.priceCOP} />

          <div className="mt-6 grid gap-2">
            {u.status === 'vendido' ? (
              <p className="rounded-xl bg-[#dcd7cd] px-4 py-3 text-sm text-[#4b473f]">Ya se vendió. Hay más del mismo tipo disponibles en pisos cercanos.</p>
            ) : (
              <a
                href={waSeparar(p, u)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#1c1b19] px-6 text-sm font-medium tracking-wide text-[#f4f1ea]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
                {u.status === 'separado' ? 'Preguntar si se libera' : `Separar ${unitNoun(p).one} ${u.id}`}
              </a>
            )}
            <button
              type="button"
              onClick={onCompare}
              aria-pressed={comparing}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#1c1b19]/25 px-6 text-sm"
            >
              {comparing ? <Check className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
              {comparing ? 'En la comparación' : 'Comparar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Imagen({ src, url, label }: { src: string; url?: string; label: string }) {
  return (
    <figure>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={`${label} (imagen ilustrativa)`} className="aspect-[16/10] w-full rounded-xl object-cover" loading="lazy" />
      ) : (
        <div className="flex aspect-[16/10] w-full items-center justify-center rounded-xl bg-[#d9d3c7] p-4 text-center text-xs text-black/55">
          Imagen pendiente: {src.replace('media/', '')}
        </div>
      )}
      <figcaption className="mt-1.5 text-xs text-black/55">{label}</figcaption>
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
  const b = bbox(u.rects);
  const pad = 0.9;
  const fs = Math.max(0.26, Math.min(b.w, b.h) / 22);
  return (
    <figure>
      <svg viewBox={`${b.x - pad} ${b.y - pad} ${b.w + pad * 2} ${b.h + pad * 2}`} className="w-full rounded-xl bg-white" role="img" aria-label={`Plano ${u.id}`}>
        {u.rects.map((r, i) => (
          <rect key={i} x={r[0]} y={r[1]} width={r[2]} height={r[3]} fill="#faf8f3" />
        ))}
        {u.rooms.map((room) => {
          const [x, y, w, h] = room.rect;
          return (
            <g key={room.name}>
              <rect x={x} y={y} width={w} height={h} fill="none" stroke="#1c1b19" strokeWidth={0.06} />
              <text x={x + w / 2} y={y + h / 2 - fs * 0.2} textAnchor="middle" fontSize={fs} fill="#1c1b19">
                {fit(room.name, w, fs)}
              </text>
              <text x={x + w / 2} y={y + h / 2 + fs * 1.1} textAnchor="middle" fontSize={fs * 0.85} fill="#7d5f3b">
                {room.areaM2.toLocaleString('es-CO')} m²
              </text>
            </g>
          );
        })}
        {u.rects.map((r, i) => (
          <rect key={`o${i}`} x={r[0]} y={r[1]} width={r[2]} height={r[3]} fill="none" stroke="#1c1b19" strokeWidth={0.16} />
        ))}
        {/* medidas de afuera */}
        <g fill="#6b665c" fontSize={fs * 0.9} textAnchor="middle">
          <line x1={b.x} x2={b.x + b.w} y1={b.y - pad * 0.45} y2={b.y - pad * 0.45} stroke="#6b665c" strokeWidth={0.03} />
          <text x={b.x + b.w / 2} y={b.y - pad * 0.6}>{b.w.toLocaleString('es-CO')} m</text>
          <line x1={b.x - pad * 0.45} x2={b.x - pad * 0.45} y1={b.y} y2={b.y + b.h} stroke="#6b665c" strokeWidth={0.03} />
          <text x={b.x - pad * 0.6} y={b.y + b.h / 2} transform={`rotate(-90 ${b.x - pad * 0.6} ${b.y + b.h / 2})`}>
            {b.h.toLocaleString('es-CO')} m
          </text>
        </g>
      </svg>
      <figcaption className="mt-1.5 text-xs text-black/55">Plano esquemático, norte arriba. Medidas aproximadas.</figcaption>
    </figure>
  );
}

/** Cuota inicial durante la obra: porcentaje y meses hasta la entrega, editables. */
function Calculadora({ price }: { price: number }) {
  const [pct, setPct] = useState(30);
  const [meses, setMeses] = useState(24);
  const inicial = Math.round((price * pct) / 100);
  const cuota = Math.round(inicial / meses);
  return (
    <section className="mt-6 rounded-xl border border-[#d9d3c7] p-4" aria-label="Calculadora de cuota inicial">
      <h3 className="font-display text-xl">¿Cuánto pagaría al mes?</h3>
      <label className="mt-3 block text-sm">
        <span className="flex justify-between">
          Cuota inicial <b className="font-medium">{pct} %</b>
        </span>
        <input type="range" min={10} max={50} step={5} value={pct} onChange={(e) => setPct(Number(e.target.value))} className="mt-1 w-full accent-[#7d5f3b]" />
      </label>
      <label className="mt-2 block text-sm">
        <span className="flex justify-between">
          Meses hasta la entrega <b className="font-medium">{meses}</b>
        </span>
        <input type="range" min={6} max={36} step={1} value={meses} onChange={(e) => setMeses(Number(e.target.value))} className="mt-1 w-full accent-[#7d5f3b]" />
      </label>
      <dl className="mt-3 grid gap-1 text-sm">
        <div className="flex justify-between">
          <dt className="text-black/60">Cuota inicial</dt>
          <dd>{cop(inicial)}</dd>
        </div>
        <div className="flex justify-between text-base">
          <dt>Cuota mensual</dt>
          <dd className="font-display text-2xl">{cop(cuota)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-black/60">Saldo a la entrega (crédito o recursos propios)</dt>
          <dd>{cop(price - inicial)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-[11px] text-black/50">Cálculo de ejemplo, no es una oferta.</p>
    </section>
  );
}
