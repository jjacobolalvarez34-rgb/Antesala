'use client';

/* eslint-disable @next/next/no-img-element -- fotos webp livianas de public/demo, ya del tamaño justo */
import { animate } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';

import s from './reforma.module.css';

// la invitación se muestra una sola vez por visita: con la primera pareja basta para enseñar el gesto
let yaInvito = false;

/**
 * Deslizador antes/después: una línea vertical que se arrastra con el dedo o el mouse (y con las
 * flechas del teclado). Las dos fotos vienen ya alineadas al mismo cuadro (pipeline/reforma.mjs).
 */
export function AntesDespues({ antes, despues, titulo, prioridad = false }: { antes: string; despues: string; titulo: string; prioridad?: boolean }) {
  const [pos, setPos] = useState(50);
  const caja = useRef<HTMLDivElement>(null);
  const arrastra = useRef(false);

  // la primera pareja que se ve en la visita: la línea se mueve sola a un lado y al otro: invita a arrastrarla
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    let control: ReturnType<typeof animate> | null = null;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        if (yaInvito) return;
        yaInvito = true;
        control = animate(50, [50, 28, 72, 50], { duration: 2.2, ease: 'easeInOut', delay: 0.4, onUpdate: (v) => !arrastra.current && setPos(v) });
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      control?.stop();
    };
  }, []);

  const mover = useCallback((clientX: number) => {
    const r = caja.current?.getBoundingClientRect();
    if (!r) return;
    setPos(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
  }, []);

  return (
    <figure className={s.ad}>
      <div
        ref={caja}
        className={s.adCaja}
        onPointerDown={(e) => {
          arrastra.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          mover(e.clientX);
        }}
        onPointerMove={(e) => {
          if (arrastra.current) mover(e.clientX);
        }}
        onPointerUp={() => {
          arrastra.current = false;
        }}
        onPointerCancel={() => {
          arrastra.current = false;
        }}
      >
        <img src={despues} alt={`${titulo}, después`} className={s.adImg} loading={prioridad ? 'eager' : 'lazy'} decoding="async" draggable={false} />
        <img
          src={antes}
          alt={`${titulo}, antes`}
          className={s.adImg}
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
          loading={prioridad ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
        />
        <span className={s.adEtiqueta} data-lado="antes">
          Antes
        </span>
        <span className={s.adEtiqueta} data-lado="despues">
          Después
        </span>
        <div
          className={s.adLinea}
          style={{ left: `${pos}%` }}
          role="slider"
          tabIndex={0}
          aria-label={`Comparar antes y después: ${titulo}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - 5));
            if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + 5));
          }}
        >
          <span className={s.adMango} aria-hidden>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M9 6l-5 6 5 6M15 6l5 6-5 6" />
            </svg>
          </span>
        </div>
      </div>
      <figcaption className={s.adTitulo}>{titulo}</figcaption>
    </figure>
  );
}
