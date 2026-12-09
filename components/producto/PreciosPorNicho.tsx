'use client';

import { useId, useState } from 'react';

import { cop, PRICING } from '@/lib/pricing';

import s from './landing.module.css';

type Line = { label: string; amount: number };
type Niche = {
  id: string;
  tab: string;
  example: string;
  lines: Line[];
  from?: boolean;
  includes: string[];
  more: [string, string][];
};

/**
 * Precios por nicho (2026-12-09): antes era base + tipos + extras en tres pasos y no se entendía
 * de una (Jacobo). Ahora cada nicho muestra un ejemplo con su total y cómo se suma. Los valores
 * son los mismos de D-103 (lib/pricing.ts); aquí solo se agrupan.
 */
const NICHES: Niche[] = [
  {
    id: 'hoteles',
    tab: 'Hoteles y glampings',
    example: 'Un hotel o glamping con 4 tipos de habitación',
    lines: [
      { label: 'Su página', amount: PRICING.base },
      { label: `4 tipos de habitación × ${cop(PRICING.standard)}`, amount: 4 * PRICING.standard },
    ],
    includes: ['Cada habitación con fotos, plano y precio', 'Reserva directa por WhatsApp o su motor', 'Español e inglés'],
    more: [
      ['Habitación en 3D fotorrealista', `${cop(PRICING.hyper)} por tipo`],
      ['Mapa 3D del terreno o del edificio', `desde ${cop(PRICING.building)}`],
    ],
  },
  {
    id: 'preventa',
    tab: 'Proyectos en preventa',
    example: 'Un proyecto con 3 tipos de apartamento',
    lines: [
      { label: 'Su página', amount: PRICING.base },
      { label: 'El edificio en 3D, con vendidos y disponibles', amount: PRICING.building },
      { label: `3 apartamentos fotorrealistas × ${cop(PRICING.hyper)}`, amount: 3 * PRICING.hyper },
    ],
    from: true,
    includes: ['El comprador recorre el apartamento antes de que exista', 'Plano, área y precio de cada unidad', 'Separar por WhatsApp'],
    more: [
      ['Imagen fotorrealista adicional', cop(PRICING.extraImage)],
      ['360° de un espacio', `${cop(PRICING.pano)} por espacio`],
    ],
  },
  {
    id: 'salones',
    tab: 'Salones y eventos',
    example: 'Un salón con 4 montajes (boda, empresa, fiesta y vacío)',
    lines: [
      { label: 'Su página', amount: PRICING.base },
      { label: 'El salón en 3D fotorrealista', amount: PRICING.hyper },
      { label: `4 montajes en 360° × ${cop(PRICING.pano)}`, amount: 4 * PRICING.pano },
    ],
    includes: ['Ver el salón montado sin ir', 'Plano con terraza y jardín', 'Fechas libres y consulta por WhatsApp'],
    more: [
      ['Montaje adicional en 360°', `${cop(PRICING.pano)} cada uno`],
      ['Imagen fotorrealista adicional', cop(PRICING.extraImage)],
    ],
  },
];

export function PreciosPorNicho() {
  const id = useId();
  const [sel, setSel] = useState(0);
  const n = NICHES[sel]!;
  const total = n.lines.reduce((a, l) => a + l.amount, 0);

  return (
    <div className={s.niches}>
      <div className={s.nicheTabs} role="tablist" aria-label="Precios por tipo de lugar">
        {NICHES.map((x, i) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            id={`${id}-t-${x.id}`}
            aria-selected={i === sel}
            aria-controls={`${id}-p`}
            className={i === sel ? s.nicheOn : undefined}
            onClick={() => setSel(i)}
          >
            {x.tab}
          </button>
        ))}
      </div>

      <div key={n.id} id={`${id}-p`} role="tabpanel" aria-labelledby={`${id}-t-${n.id}`} className={s.nichePanel}>
        <div className={s.nicheMain}>
          <span className={s.nicheEx}>Ejemplo</span>
          <h3>{n.example}</h3>
          <p className={s.nicheTotal}>
            {n.from ? <small>desde </small> : null}
            {cop(total)}
            <span>una vez</span>
          </p>
          <p className={s.nicheMonthly}>
            + {cop(PRICING.monthly)} <span>al mes (hosting, analítica y cambios)</span>
          </p>
          <dl className={s.nicheSum}>
            {n.lines.map((l) => (
              <div key={l.label}>
                <dt>{l.label}</dt>
                <dd>{cop(l.amount)}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className={s.nicheSide}>
          <h4>Incluye</h4>
          <ul>
            {n.includes.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
          <h4>Si quiere más</h4>
          <dl className={s.nicheSum}>
            {n.more.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <a className={`${s.btn} ${s.solid}`} href="#calculadora">
            Calcular el mío <span className={s.arr}>→</span>
          </a>
        </div>
      </div>
    </div>
  );
}
