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
  /** en vez de la mensualidad de siempre (el inmueble suelto no la lleva) */
  monthlyNote?: string;
  includes: string[];
  more: [string, string][];
};

/**
 * Precios por nicho (2026-12-09): antes era base + tipos + extras en tres pasos y no se entendía
 * de una (Jacobo). Ahora cada nicho muestra un ejemplo con su total y cómo se suma. Los valores
 * son los de D-103 y D-112 (lib/pricing.ts); aquí solo se agrupan.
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
      { label: 'La torre en 3D, con vendidos y disponibles', amount: PRICING.building },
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
    example: 'Un salón con 3 montajes en 360° (por ejemplo boda, empresa y fiesta)',
    lines: [{ label: 'Su página, con el salón y 3 montajes en 360°', amount: PRICING.salon }],
    from: true,
    includes: ['Ver el salón montado sin ir', 'Plano con terraza y jardín', 'Fechas libres y consulta por WhatsApp'],
    more: [
      ['Montaje adicional en 360°', `${cop(PRICING.pano)} cada uno`],
      ['El salón en 3D fotorrealista', cop(PRICING.hyper)],
    ],
  },
  {
    id: 'inmuebles',
    tab: 'Inmobiliarias y agentes',
    example: 'Un apartamento o una casa en venta o arriendo',
    lines: [{ label: 'Recorrido del inmueble: fotos, plano y 360°', amount: PRICING.property }],
    from: true,
    monthlyNote: 'Sin mensualidad: se paga por inmueble',
    includes: ['El interesado lo recorre antes de agendar la visita', 'Un enlace para compartir por WhatsApp o en el portal', 'Plano con medidas y precio'],
    more: [
      ['Cada espacio adicional en 360°', `${cop(PRICING.pano)} por espacio`],
      ['Varios inmuebles al mes', 'se cotiza aparte'],
    ],
  },
];

export function PreciosPorNicho() {
  const id = useId();
  const [sel, setSel] = useState(0);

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
            aria-controls={`${id}-p-${x.id}`}
            className={i === sel ? s.nicheOn : undefined}
            onClick={() => setSel(i)}
          >
            {x.tab}
          </button>
        ))}
      </div>

      {/* todos los paneles van en el HTML (los no escogidos, ocultos): quien lee la página sin
          tocar las pestañas, o la lee una máquina, también encuentra los precios */}
      {NICHES.map((n, i) => (
        <div
          key={n.id}
          id={`${id}-p-${n.id}`}
          role="tabpanel"
          aria-labelledby={`${id}-t-${n.id}`}
          hidden={i !== sel}
          className={s.nichePanel}
        >
          <div className={s.nicheMain}>
            <span className={s.nicheEx}>Ejemplo</span>
            <h3>{n.example}</h3>
            <p className={s.nicheTotal}>
              {n.from ? <small>desde </small> : null}
              {cop(n.lines.reduce((a, l) => a + l.amount, 0))}
              <span>una vez</span>
            </p>
            <p className={s.nicheMonthly}>
              {n.monthlyNote ?? (
                <>
                  + {cop(PRICING.monthly)} <span>al mes (hosting, analítica y cambios)</span>
                </>
              )}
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
              {n.includes.map((x) => (
                <li key={x}>{x}</li>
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
            <a className={`${s.btn} ${s.solid}`} href="#cotizar">
              Pedir mi precio <span className={s.arr}>→</span>
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}
