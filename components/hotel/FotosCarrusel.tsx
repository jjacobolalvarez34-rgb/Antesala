'use client';

/* eslint-disable @next/next/no-img-element -- fotos del contenido del hotel (ver components/gallery/Gallery.tsx) */
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

export interface FotoCarrusel {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  /** nombre que se lee sobre la foto (el espacio) */
  caption?: string;
}

/**
 * Varias fotos en el mismo recuadro (Jacobo, 2026-12-09: "una sola foto por alojamiento no dice nada").
 * Se desliza con el dedo (scroll-snap, sin librerías); en computador, flechas al pasar el mouse.
 * `auto` (ms): pasan solas (Jacobo y su hermano, 2026-12-10: "un carrusel automático, que vayan
 * apareciendo"); se detienen mientras alguien las toca o tiene el mouse encima, y siguen después.
 * `children` va encima de las fotos (el botón del 360°, el aviso de imagen ilustrativa).
 */
export function FotosCarrusel({
  photos,
  className,
  aspect = 'aspect-[4/3]',
  labels = { prev: 'Foto anterior', next: 'Foto siguiente', of: 'de' },
  auto,
  onChange,
  eager = false,
  children,
}: {
  photos: FotoCarrusel[];
  className?: string;
  aspect?: string;
  labels?: { prev: string; next: string; of: string };
  auto?: number;
  onChange?: (i: number) => void;
  /** la primera foto carga de una (es lo primero que se ve en la página) */
  eager?: boolean;
  children?: React.ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const quieto = useRef(0); // hasta cuándo no avanza solo (ms)
  const go = (k: number) => {
    const el = track.current;
    if (!el) return;
    const n = ((k % photos.length) + photos.length) % photos.length;
    el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' });
  };
  const parar = (ms = 9000) => {
    quieto.current = Date.now() + ms;
  };
  useEffect(() => {
    if (!auto || photos.length < 2) return;
    const id = window.setInterval(() => {
      if (document.hidden || Date.now() < quieto.current) return;
      const el = track.current;
      if (!el) return;
      // solo si el carrusel está en pantalla
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      go(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)) + 1);
    }, auto);
    return () => window.clearInterval(id);
  }, [auto, photos.length]); // eslint-disable-line react-hooks/exhaustive-deps -- go solo lee el ref
  useEffect(() => onChange?.(i), [i, onChange]);
  if (!photos.length) return null;
  const cap = photos[i]?.caption;
  return (
    <div
      className={cn('group/fotos relative overflow-hidden', className)}
      onPointerEnter={(e) => e.pointerType === 'mouse' && parar(60_000)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && parar(2500)}
      onPointerDown={() => parar()}
    >
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          setI(Math.min(photos.length - 1, Math.round(el.scrollLeft / Math.max(1, el.clientWidth))));
        }}
        className={cn('scrollbar-none flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain', aspect)}
      >
        {photos.map((p, k) => (
          <img
            key={`${k}-${p.src}`}
            src={p.src}
            alt={p.alt}
            width={p.width}
            height={p.height}
            loading={k === 0 && eager ? 'eager' : 'lazy'}
            fetchPriority={k === 0 && eager ? 'high' : undefined}
            decoding="async"
            draggable={false}
            className="h-full w-full shrink-0 snap-center object-cover"
          />
        ))}
      </div>
      {/* sombra abajo para que se lean el nombre y los puntos sobre cualquier foto */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-ink/70 to-transparent" />
      {cap ? (
        <p key={cap} className="pointer-events-none absolute bottom-9 left-4 animate-in text-[15px] font-medium text-bone duration-500 fade-in slide-in-from-bottom-1 md:left-5 md:text-base">
          {cap}
        </p>
      ) : null}
      {children}
      {photos.length > 1 ? (
        <>
          <button
            type="button"
            aria-label={labels.prev}
            onClick={() => {
              parar();
              go(i - 1);
            }}
            className="absolute top-1/2 left-3 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-bone/90 text-ink opacity-0 shadow transition-opacity group-hover/fotos:opacity-100 md:grid"
          >
            <ArrowLeft aria-hidden className="size-4" />
          </button>
          <button
            type="button"
            aria-label={labels.next}
            onClick={() => {
              parar();
              go(i + 1);
            }}
            className="absolute top-1/2 right-3 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-bone/90 text-ink opacity-0 shadow transition-opacity group-hover/fotos:opacity-100 md:grid"
          >
            <ArrowRight aria-hidden className="size-4" />
          </button>
          {/* puntos: cuántas fotos hay y en cuál va */}
          <div className="pointer-events-none absolute bottom-4 left-4 flex gap-1.5 md:left-5" aria-label={`${i + 1} ${labels.of} ${photos.length}`}>
            {photos.map((p, k) => (
              <span key={`${k}-${p.src}`} aria-hidden className={cn('h-1.5 rounded-full bg-bone shadow transition-all duration-500', k === i ? 'w-5' : 'w-1.5 opacity-55')} />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
