'use client';

import { ChevronDown } from 'lucide-react';
import { useEffect, useState, type RefObject } from 'react';

import { useT } from '@/components/i18n/Lang';
import { cn } from '@/lib/utils';

/**
 * "Hay más abajo" (Jacobo, 2026-11-26: "en el celular, que me indique que puedo bajar"): una
 * flechita a la derecha de una ficha que se desplaza, mientras tenga más contenido abajo y no se
 * haya empezado a bajar. Solo en pantallas táctiles angostas (en escritorio se ve la barra).
 * Animada con CSS: va en la ficha de la unidad y Motion pesaba 46 KB en el JS inicial.
 */
export function ScrollHint({ target }: { target: RefObject<HTMLElement | null> }) {
  const tr = useT();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = target.current;
    if (!el || window.innerWidth >= 768) return;
    const check = () => setShow(el.scrollHeight - el.clientHeight > 24 && el.scrollTop < 16);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    el.addEventListener('scroll', check, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', check);
    };
  }, [target]);

  if (!show) return null;
  return (
    <button
      type="button"
      onClick={() => target.current?.scrollBy({ top: target.current.clientHeight * 0.7, behavior: 'smooth' })}
      className={cn(
        'sticky bottom-3 z-10 -mt-12 mr-3 ml-auto flex size-11 animate-in items-center justify-center rounded-full bg-ink/85 text-bone shadow-lg backdrop-blur-sm delay-500 duration-500 fill-mode-both fade-in',
      )}
      aria-label={tr('Hay más abajo')}
    >
      <ChevronDown aria-hidden className="size-5 animate-bounce" />
    </button>
  );
}
