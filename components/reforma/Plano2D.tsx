'use client';

import type { PlanoReforma } from '@/lib/reforma-types';

import { areaM2, centro, limites, tamano } from './geo';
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
  vertical = false,
}: {
  plano: PlanoReforma;
  conFotos: Set<string>;
  activo: string | null;
  onToque: (id: string) => void;
  /** en el celular, la casa (larga) se gira para quedar a lo alto, como en la maqueta */
  vertical?: boolean;
}) {
  const L = limites(plano);
  const m = 60;
  // girada -90°: el punto (x, y) queda en (y, -x)
  const caja = vertical ? [L.y0 - m, -(L.x1 + m), L.h + m * 2, L.w + m * 2] : [L.x0 - m, L.y0 - m, L.w + m * 2, L.h + m * 2];
  const giro = (x: number, y: number) => (vertical ? `rotate(90 ${x} ${y})` : undefined);
  return (
    <svg className={s.plano2d} data-vertical={vertical || undefined} viewBox={caja.join(' ')} role="group" aria-label="Plano de la casa">
      <g transform={vertical ? 'rotate(-90)' : undefined}>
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
          // como en la maqueta: los ambientes chicos sin fotos dicen su nombre solo al tocarlos
          if (activo !== a.id && !conFotos.has(a.id) && areaM2(a) < (vertical ? 6 : 3.2)) return null;
          const [x, y] = centro(a);
          // a lo alto, las franjas largas y angostas (comedor diario, hall) llevan el nombre a lo largo
          const t = tamano(a);
          const rot = vertical && t.w > t.h * 2.4 && areaM2(a) > t.w * t.h * 0.85 ? undefined : giro(x, y);
          // el nombre se achica para caber en su ambiente (sin bajar del 70 %, o del 85 % a lo alto en el celular, donde ya es chico)
          const ancho = (vertical && rot ? t.h : t.w) * 100;
          const base = vertical ? 66 : 46;
          const letra = Math.max(base * (vertical ? 0.85 : 0.7), Math.min(base, (ancho * 0.92) / (a.nombre.length * 0.48)));
          return (
            <g key={a.id} className={s.nombre2d} data-on={activo === a.id || undefined} onClick={() => onToque(a.id)}>
              <text x={x} y={y} textAnchor="middle" transform={rot} style={{ fontSize: letra }}>
                {a.nombre}
              </text>
              {activo === a.id && a.medidas && (
                <text x={x} y={y + (vertical ? 54 : 34)} textAnchor="middle" className={s.medidas2d} transform={rot}>
                  {a.medidas.replace(' x ', ' × ')} m
                </text>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
