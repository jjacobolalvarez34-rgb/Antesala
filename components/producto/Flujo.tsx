'use client';

import { useEffect, useRef, useState } from 'react';

import s from './landing.module.css';

/**
 * "Cómo trabajamos" (2026-12-17, Jacobo: "podría leerse más rápido, y tener una animación"):
 * un verbo por paso y una línea de luz que se dibuja; cada paso se enciende cuando la luz lo alcanza.
 * En el computador la línea corre de izquierda a derecha; en el celular baja.
 */
export function Flujo({ pasos }: { pasos: [string, string][] }) {
  const ref = useRef<HTMLOListElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <ol ref={ref} className={s.flow} data-on={on || undefined}>
      <span aria-hidden className={s.flowLuz} />
      {pasos.map(([t, d], i) => (
        <li key={t} style={{ '--i': i } as React.CSSProperties}>
          <span className={s.flowN}>0{i + 1}</span>
          <b>{t}</b>
          <span>{d}</span>
        </li>
      ))}
    </ol>
  );
}
