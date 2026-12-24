'use client';

import { type CSSProperties, useMemo } from 'react';

import { useT } from '@/components/i18n/Lang';
import type { ZonaEspacio } from '@/lib/espacios';
import type { PlanoReforma } from '@/lib/reforma-types';

import c from './espacio.module.css';
import { nivel } from './niveles';

/** Pisos que se pintan en el dibujo: lo verde (huerta, patio, el campus), la arena del voleibol y los edificios cerrados. */
const RELLENO: Record<string, string> = {
  huerta: 'var(--verde-claro)',
  patio: 'var(--verde-claro)',
  voleibol: 'var(--arena)',
  microfutbol: 'var(--cancha)',
  campus: 'var(--verde-claro)',
  edificio: 'var(--ladrillo)',
};

/**
 * La planta del lugar dibujada como un plano de arquitecto (2026-12-20, docs/COLEGIO.md): muros, ventanas,
 * árboles y los nombres de las zonas, que se tocan para ir a verlas en el recorrido. Es la portada de la
 * página y, sin WebGL, el plano del recorrido (tono noche). Sale del mismo plano.json que la maqueta (regla 9).
 */
export function PlanoDibujo({
  plano,
  titulo,
  zonas,
  tono = 'papel',
  activa,
  calor,
  onZona,
}: {
  plano: PlanoReforma;
  titulo: string;
  zonas: ZonaEspacio[];
  tono?: 'papel' | 'noche';
  activa?: string | null;
  /** el panel del rector: cada zona pintada según cuánto se mira (0 a 4), con su puesto en vez del nombre */
  calor?: Record<string, { puesto: number; tono: number }>;
  onZona: (id: string) => void;
}) {
  const tr = useT();
  // dentro de un edificio, el dibujo se acerca a él y nombra solo lo suyo
  const { dentro, visibles } = useMemo(() => (calor ? { dentro: null, visibles: zonas } : nivel(zonas, activa)), [zonas, activa, calor]);
  const g = useMemo(() => {
    const xs: number[] = [];
    const ys: number[] = [];
    if (!dentro)
      for (const p of plano.paredes) {
        xs.push(p.x, p.x + p.w);
        ys.push(p.y, p.y + p.h);
      }
    const suyos = new Set(visibles.flatMap((z) => z.ambientes));
    for (const a of plano.ambientes)
      for (const [x, y] of dentro && !suyos.has(a.id) ? [] : a.puntos) {
        xs.push(x);
        ys.push(y);
      }
    const pad = 160;
    const x0 = Math.min(...xs) - pad;
    const y0 = Math.min(...ys) - pad;
    const w = Math.max(...xs) + pad - x0;
    const h = Math.max(...ys) + pad - y0;
    const porId = new Map(plano.ambientes.map((a) => [a.id, a]));
    // el nombre de cada zona va en el centro de su primer ambiente (como en la maqueta)
    const nombres = visibles.flatMap((z) => {
      const a = porId.get(z.ambientes[0] ?? '');
      if (!a) return [];
      const px = a.puntos.map((q) => q[0]);
      const py = a.puntos.map((q) => q[1]);
      return [{ id: z.id, nombre: z.nombre, x: (Math.min(...px) + Math.max(...px)) / 2, y: (Math.min(...py) + Math.max(...py)) / 2 }];
    });
    // un campus mide más del doble que un colegio: los nombres crecen con él
    const letra = !dentro && plano.ambientes.some((a) => a.tipo === 'campus') ? w / 6400 : 1;
    return { vb: `${x0} ${y0} ${w} ${h}`, nombres, letra };
  }, [plano, visibles, dentro]);

  return (
    <svg className={c.dibujo} data-tono={tono} data-dentro={dentro ? '' : undefined} viewBox={g.vb} style={{ '--letra': g.letra } as CSSProperties} role="group" aria-label={titulo}>
      <g className={c.dibujoTrazo}>
        {plano.ambientes.map((a) =>
          !calor && a.tipo && RELLENO[a.tipo] ? <polygon key={a.id} points={a.puntos.map((q) => q.join(',')).join(' ')} fill={RELLENO[a.tipo]} /> : null,
        )}
        {/* la zona abierta, pintada: dice dónde queda aunque su nombre no quepa */}
        {!calor &&
          plano.ambientes.map((a) =>
            zonas.find((z) => z.id === activa)?.ambientes.includes(a.id) ? <polygon key={`on-${a.id}`} points={a.puntos.map((q) => q.join(',')).join(' ')} className={c.dibujoActiva} /> : null,
          )}
        {calor &&
          zonas.flatMap((z) =>
            z.ambientes.map((id) => {
              const a = plano.ambientes.find((x) => x.id === id);
              return a ? <polygon key={id} points={a.puntos.map((q) => q.join(',')).join(' ')} fill={`var(--t${calor[z.id]?.tono ?? 0})`} /> : null;
            }),
          )}
        {(calor ? [] : (plano.senderos ?? [])).map((s, i) => (
          <polyline key={i} points={s.puntos.map((q) => q.join(',')).join(' ')} strokeWidth={s.ancho} className={c.dibujoSendero} />
        ))}
        {(calor ? [] : (plano.plazas ?? [])).map((q, i) =>
          'r' in q ? <circle key={i} cx={q.x} cy={q.y} r={q.r} className={c.dibujoPlaza} /> : <rect key={i} x={q.x} y={q.y} width={q.w} height={q.h} className={c.dibujoPlaza} />,
        )}
        {(calor ? [] : (plano.agua ?? [])).map((q, i) => (
          <rect key={i} x={q.x} y={q.y} width={q.w} height={q.h} className={c.dibujoAgua} />
        ))}
        {(calor ? [] : (plano.arboles ?? [])).map(([x, y, t = 1], i) => (
          <circle key={i} cx={x} cy={y} r={130 * t} className={c.dibujoArbol} />
        ))}
        {plano.paredes.map((p, i) => (
          <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} className={p.alto !== undefined && p.alto < 250 ? c.dibujoReja : c.dibujoMuro} />
        ))}
        {plano.ventanas.map((v, i) => (
          <line key={i} x1={v.a[0]} y1={v.a[1]} x2={v.b[0]} y2={v.b[1]} className={c.dibujoVentana} />
        ))}
      </g>
      {g.nombres.map((n) => (
        <g
          key={n.id}
          className={c.dibujoZona}
          data-on={activa === n.id || undefined}
          role="button"
          tabIndex={0}
          data-calor={calor ? (calor[n.id]?.tono ?? 0) : undefined}
          aria-pressed={calor ? activa === n.id : undefined}
          aria-label={calor ? n.nombre : tr('Ver {x} en el recorrido', { x: n.nombre })}
          onClick={() => onZona(n.id)}
          onKeyDown={(ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              onZona(n.id);
            }
          }}
        >
          <text x={n.x} y={n.y} textAnchor="middle" dominantBaseline="middle">
            {calor ? calor[n.id]?.puesto : n.nombre}
          </text>
        </g>
      ))}
    </svg>
  );
}
