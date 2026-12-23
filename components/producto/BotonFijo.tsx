'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * El botón fijo del celular: aparece cuando el elemento `tras` (la portada, que ya trae el mismo botón) sale de la
 * pantalla. Antes se veían los dos juntos (revisión del 2026-12-22). Sin JavaScript queda a la vista.
 */
export function BotonFijo({ tras, className, children }: { tras: string; className?: string; children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const portada = document.getElementById(tras);
    if (!portada) return;
    const o = new IntersectionObserver(
      ([e]) => {
        const el = caja.current;
        if (!el || !e) return;
        el.inert = e.isIntersecting;
        el.toggleAttribute('data-oculto', e.isIntersecting);
      },
      { rootMargin: '-35% 0px 0px 0px' },
    );
    o.observe(portada);
    return () => o.disconnect();
  }, [tras]);
  return (
    <div ref={caja} className={className}>
      {children}
    </div>
  );
}
