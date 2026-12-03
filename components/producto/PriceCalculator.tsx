'use client';

import { useId, useState } from 'react';

import { cop, PRICING } from '@/lib/pricing';

import s from './landing.module.css';

/** Calculadora del modelo por piezas: base + tipos de habitación + extras. Pago inicial y mensualidad. */
export function PriceCalculator({ whatsapp }: { whatsapp: string }) {
  const id = useId();
  const [std, setStd] = useState(0);
  const [hyp, setHyp] = useState(6);
  const [building, setBuilding] = useState(false);
  const [panos, setPanos] = useState(0);
  const total = PRICING.base + std * PRICING.standard + hyp * PRICING.hyper + (building ? PRICING.building : 0) + panos * PRICING.pano;
  const clamp = (v: string) => Math.max(0, Math.min(99, Math.round(Number(v) || 0)));
  const msg = [
    'Hola, quiero una propuesta de Antesala.',
    `Tipos de habitación estándar: ${std}`,
    `Tipos de habitación hiperrealistas: ${hyp}`,
    building ? 'Edificio o terreno en 3D: sí' : null,
    panos ? `Espacios en 360°: ${panos}` : null,
    `Estimado: ${building ? 'desde ' : ''}${cop(total)} + ${cop(PRICING.monthly)}/mes`,
  ]
    .filter(Boolean)
    .join('\n');

  const field = (label: string, value: number, set: (n: number) => void, key: string) => (
    <label htmlFor={`${id}-${key}`}>
      {label}
      <span className={s.stepper}>
        <button type="button" aria-label={`Menos: ${label}`} onClick={() => set(Math.max(0, value - 1))}>
          −
        </button>
        <input id={`${id}-${key}`} inputMode="numeric" value={value} onChange={(e) => set(clamp(e.target.value))} />
        <button type="button" aria-label={`Más: ${label}`} onClick={() => set(Math.min(99, value + 1))}>
          +
        </button>
      </span>
    </label>
  );

  return (
    <div className={s.pzCalc} id="calculadora">
      <h3>Calcule su inversión</h3>
      <div className={s.calcFields}>
        {field('Tipos de habitación estándar', std, setStd, 'std')}
        {field('Tipos de habitación hiperrealistas', hyp, setHyp, 'hyp')}
        {field('Espacios en 360°', panos, setPanos, 'pano')}
        <label htmlFor={`${id}-bld`} className={s.check}>
          <input id={`${id}-bld`} type="checkbox" checked={building} onChange={(e) => setBuilding(e.target.checked)} />
          El edificio o el terreno en 3D
        </label>
      </div>
      <div className={s.calcTotal} aria-live="polite">
        <div>
          Pago inicial
          <b>
            {building ? <small>desde </small> : null}
            {cop(total)}
          </b>
        </div>
        <div>
          Mensualidad<b>{cop(PRICING.monthly)}</b>
        </div>
      </div>
      <a className={`${s.btn} ${s.solid}`} href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer">
        Pedir esta propuesta <span className={s.arr}>→</span>
      </a>
      <ul className={s.calcEx}>
        <li>Hotel de 45 habitaciones en 6 tipos, todas hiperrealistas: {cop(PRICING.base + 6 * PRICING.hyper)}</li>
        <li>
          Casa boutique de 13 habitaciones distintas: 4 suites hiperrealistas y 9 estándar:{' '}
          {cop(PRICING.base + 4 * PRICING.hyper + 9 * PRICING.standard)}
        </li>
      </ul>
    </div>
  );
}
