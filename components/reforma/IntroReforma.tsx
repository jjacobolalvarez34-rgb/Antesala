'use client';

import { useEffect } from 'react';

import type { PlanoReforma } from '@/lib/reforma-types';

import s from './reforma.module.css';

/** Lo que dura la introducción antes de dar paso a la maqueta (ms). El CSS usa los mismos tiempos. */
export const DURACION_INTRO = 3400;

/**
 * La introducción de una reforma (Jacobo, 2026-12-19): sobre el azul noche aparece el nombre de la
 * obra, el plano se dibuja pared por pared, de izquierda a derecha, y todo se desvanece para dejar
 * la maqueta, que entonces levanta sus paredes. Va en CSS para que llegue pintada desde el servidor
 * y, aunque el JavaScript tarde, se desvanece sola; un toque, un clic o Escape la saltan.
 */
export function IntroReforma({
  plano,
  titulo,
  subtitulo,
  fuera,
  vertical,
  onFin,
}: {
  plano: PlanoReforma;
  titulo: string;
  subtitulo: string;
  fuera: boolean;
  /** en el celular, girada a lo alto como la maqueta, para que el paso de una a la otra empate */
  vertical: boolean;
  onFin: () => void;
}) {
  useEffect(() => {
    if (fuera) return;
    const t = setTimeout(onFin, DURACION_INTRO);
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onFin();
    window.addEventListener('keydown', tecla);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', tecla);
    };
  }, [fuera, onFin]);

  const xs = plano.paredes.flatMap((w) => [w.x, w.x + w.w]);
  const ys = plano.paredes.flatMap((w) => [w.y, w.y + w.h]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const ancho = Math.max(...xs) - x0;
  const alto = Math.max(...ys) - y0;
  const margen = Math.max(ancho, alto) * 0.02;
  // girada -90°: el punto (x, y) queda en (y, -x)
  const caja = vertical
    ? [y0 - margen, -(x0 + ancho + margen), alto + margen * 2, ancho + margen * 2]
    : [x0 - margen, y0 - margen, ancho + margen * 2, alto + margen * 2];

  return (
    <div className={s.intro} data-fuera={fuera || undefined} onClick={onFin}>
      <div className={s.introCentro}>
        <p className={s.introTitulo} aria-hidden>
          {titulo}
        </p>
        <p className={s.introSub} aria-hidden>
          {subtitulo.split(' · ').map((t, i) => (
            <span key={t}>
              {i > 0 && <i> · </i>}
              {t}
            </span>
          ))}
        </p>
        <svg className={s.introPlano} viewBox={caja.join(' ')} data-vertical={vertical || undefined} aria-hidden>
          <g transform={vertical ? 'rotate(-90)' : undefined}>
            {plano.paredes.map((w, i) => (
              <rect
                key={i}
                x={w.x}
                y={w.y}
                width={w.w}
                height={w.h}
                pathLength={1}
                // de izquierda a derecha, como si se dibujara a mano (en el celular, de abajo arriba)
                style={{ animationDelay: `${0.9 + ((w.x - x0) / ancho) * 1.3}s` }}
              />
            ))}
          </g>
        </svg>
      </div>
      <button
        type="button"
        className={s.introSaltar}
        onClick={(e) => {
          e.stopPropagation();
          onFin();
        }}
      >
        Saltar
      </button>
    </div>
  );
}
