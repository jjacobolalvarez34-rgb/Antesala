'use client';

import type { PlanoReforma } from '@/lib/reforma-types';

import { centro, limites } from './geo';
import s from './reforma.module.css';

/**
 * El plano en 2D, clicable (respaldo sin WebGL, regla 3): las mismas paredes, los mismos ambientes
 * y el mismo panel de fotos que la maqueta.
 */
export function Plano2D({
  plano,
  conFotos,
  activo,
  onToque,
}: {
  plano: PlanoReforma;
  conFotos: Set<string>;
  activo: string | null;
  onToque: (id: string) => void;
}) {
  const L = limites(plano);
  const m = 60;
  return (
    <svg className={s.plano2d} viewBox={`${L.x0 - m} ${L.y0 - m} ${L.w + m * 2} ${L.h + m * 2}`} role="group" aria-label="Plano de la casa">
      {plano.ambientes.map((a) => {
        const on = activo === a.id;
        return (
          <polygon
            key={a.id}
            points={a.puntos.map((p) => p.join(',')).join(' ')}
            className={s.piso2d}
            data-on={on || undefined}
            data-fotos={conFotos.has(a.id) || undefined}
            onClick={a.nombre ? () => onToque(a.id) : undefined}
          >
            {a.nombre && <title>{a.nombre}</title>}
          </polygon>
        );
      })}
      {plano.paredes.map((w, i) => (
        <rect key={i} x={w.x} y={w.y} width={w.w} height={w.h} className={s.pared2d} />
      ))}
      {plano.ventanas.map((v, i) => (
        <line key={i} x1={v.a[0]} y1={v.a[1]} x2={v.b[0]} y2={v.b[1]} className={s.ventana2d} />
      ))}
      {plano.mamparas.map((v, i) => (
        <line key={i} x1={v.a[0]} y1={v.a[1]} x2={v.b[0]} y2={v.b[1]} className={s.mampara2d} />
      ))}
      {plano.ambientes.map((a) => {
        if (!a.nombre) return null;
        const [x, y] = centro(a);
        return (
          <g key={a.id} className={s.nombre2d} data-on={activo === a.id || undefined} onClick={() => onToque(a.id)}>
            <text x={x} y={y} textAnchor="middle">
              {a.nombre}
            </text>
            {activo === a.id && a.medidas && (
              <text x={x} y={y + 34} textAnchor="middle" className={s.medidas2d}>
                {a.medidas.replace(' x ', ' × ')} m
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
