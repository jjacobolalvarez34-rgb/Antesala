'use client';

import { useEffect } from 'react';

import s from './reforma.module.css';

/** Lo que dura la introducción antes de dar paso a la maqueta (ms). El CSS usa los mismos tiempos. */
export const DURACION_INTRO = 1900;

/**
 * La introducción de una reforma (Jacobo, 2026-12-19): sobre el azul noche aparece el nombre de la
 * obra y se desvanece; detrás, la misma maqueta traza su plano de izquierda a derecha y, sin pausa,
 * levanta las paredes. Un solo plano: con un dibujo aparte, el paso a la maqueta no empataba.
 * Va en CSS para que llegue pintada desde el servidor y, aunque el JavaScript tarde, se desvanece
 * sola; un toque, un clic o Escape la saltan.
 */
export function IntroReforma({
  titulo,
  subtitulo,
  fuera,
  onFin,
}: {
  titulo: string;
  subtitulo: string;
  fuera: boolean;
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
        <span className={s.introRaya} aria-hidden />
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
