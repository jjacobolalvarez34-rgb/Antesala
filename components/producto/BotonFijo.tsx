'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * El botón fijo del celular: aparece cuando el elemento `tras` (la portada, que ya trae el mismo botón) sale de la
 * pantalla. Con varios elementos se esconde mientras se vea alguno. Antes se veían los dos botones juntos
 * (revisión del 2026-12-22). Sin JavaScript queda a la vista.
 */
export function BotonFijo({ tras, className, children }: { tras: string | string[]; className?: string; children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  const ids = typeof tras === 'string' ? tras : tras.join(' ');
  useEffect(() => {
    const partes = ids.split(' ').flatMap((id) => document.getElementById(id) ?? []);
    const visibles = new Set<Element>();
    const o = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (e.isIntersecting) visibles.add(e.target);
          else visibles.delete(e.target);
        }
        const el = caja.current;
        if (!el) return;
        el.inert = visibles.size > 0;
        el.toggleAttribute('data-oculto', visibles.size > 0);
      },
      { rootMargin: '-35% 0px 0px 0px' },
    );
    partes.forEach((x) => o.observe(x));
    return () => o.disconnect();
  }, [ids]);
  return (
    <div ref={caja} className={className}>
      {children}
    </div>
  );
}
