'use client';

import Link from 'next/link';
import type { Route } from 'next';
import { ArrowRight, Check, Minus, User } from 'lucide-react';
import { useState } from 'react';

import { FotosCarrusel, type FotoCarrusel } from '@/components/hotel/FotosCarrusel';
import { cn } from '@/lib/utils';

export interface ComparadorItem {
  id: string;
  name: string;
  feeling?: string;
  price?: string;
  priceSuffix?: string;
  area: number;
  areaLabel: string;
  capacity: number;
  beds?: string;
  outdoor?: string;
  rooms: number;
  highlights: string[];
  photos: FotoCarrusel[];
  href: Route;
  /** "Por $ 60.000 más que la carpa: …" */
  upgrade?: string;
}

interface Labels {
  choose: string;
  price: string;
  area: string;
  people: string;
  beds: string;
  bedroom: string;
  outdoor: string;
  has: string;
  see: string;
  yes: string;
  no: string;
  photo: { prev: string; next: string; of: string };
}

function Row({ label, shown, cols, hideThird, children }: { label: string; shown: ComparadorItem[]; cols: string; hideThird: boolean; children: (i: ComparadorItem) => React.ReactNode }) {
  return (
    <div className="border-t border-border py-4">
      <p className="text-[0.6875rem] font-medium tracking-[0.2em] text-muted-foreground uppercase">{label}</p>
      <div className={cn('mt-2 grid gap-3 md:gap-6', cols)}>
        {shown.map((i, k) => (
          <div key={i.id} className={cn('min-w-0 text-sm md:text-base', hideThird && k === 2 && 'hidden md:block')}>
            {children(i)}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Comparador de categorías (2026-12-09; antes, tarjetas sueltas que en el celular no se veían lado a lado).
 * Se escogen 2 o 3; cada fila alinea el mismo dato en todas las columnas, con barras para el área
 * y personas para la capacidad, y al final lo que tiene cada una con chulo o raya.
 */
export function Comparador({ items, labels }: { items: ComparadorItem[]; labels: Labels }) {
  // null: sin escoger todavía; se ven las dos primeras en el celular y las tres en computador (por CSS)
  const [picked, setPicked] = useState<string[] | null>(null);
  const auto = picked === null && items.length >= 3;
  const shown = picked ? items.filter((i) => picked.includes(i.id)) : items.slice(0, 3);
  // la tercera, solo en computador mientras no se haya escogido
  const onlyDesktop = (k: number) => auto && k === 2;
  const maxArea = Math.max(...items.map((i) => i.area));
  // solo lo que tiene alguna de las que se están viendo (con la tercera escondida en el celular, igual cuenta)
  const features = [...new Set(shown.flatMap((i) => i.highlights))];
  const toggle = (id: string) =>
    setPicked((cur) => {
      const p = cur ?? items.slice(0, window.matchMedia('(min-width: 768px)').matches ? 3 : 2).map((i) => i.id);
      return p.includes(id) ? (p.length > 2 ? p.filter((x) => x !== id) : p) : [...(p.length >= 3 ? p.slice(1) : p), id];
    });
  const cols = auto ? 'grid-cols-2 md:grid-cols-3' : shown.length === 3 ? 'grid-cols-3' : 'grid-cols-2';

  return (
    <div>
      <p className="text-sm text-muted-foreground">{labels.choose}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.map((i, k) => {
          const on = picked ? picked.includes(i.id) : k < 2;
          return (
            <button
              key={i.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(i.id)}
              className={cn(
                'inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors',
                on ? 'border-foreground bg-foreground text-background' : 'border-border bg-card hover:border-foreground/50',
                onlyDesktop(k) && 'md:border-foreground md:bg-foreground md:text-background',
              )}
            >
              {on ? <Check aria-hidden className="size-4" /> : onlyDesktop(k) ? <Check aria-hidden className="hidden size-4 md:block" /> : null}
              {i.name}
            </button>
          );
        })}
      </div>

      {/* encabezado de cada columna: fotos, nombre, precio */}
      <div className={cn('mt-8 grid gap-3 md:gap-6', cols)}>
        {shown.map((i, k) => (
          <div key={i.id} className={cn('min-w-0', onlyDesktop(k) && 'hidden md:block')}>
            <FotosCarrusel photos={i.photos} labels={labels.photo} className="rounded-2xl bg-secondary" aspect="aspect-[4/5] md:aspect-[4/3]" />
            <h2 className="mt-4 font-display text-[1.5rem] leading-[1.05] text-balance md:text-[2rem]">{i.name}</h2>
            {i.feeling ? <p className="mt-1 hidden font-display text-lg text-pretty italic md:block">{i.feeling}</p> : null}
            {i.price ? (
              <p className="mt-2">
                {i.priceSuffix ? <span className="block text-[0.6875rem] tracking-[0.16em] text-muted-foreground uppercase">{i.priceSuffix}</span> : null}
                <span className="font-display text-[1.25rem] whitespace-nowrap md:text-[1.75rem]">{i.price}</span>
              </p>
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-8">
        <Row shown={shown} cols={cols} hideThird={auto} label={labels.area}>
          {(i) => (
            <>
              <span className="font-medium tabular-nums">{i.areaLabel}</span>
              <span aria-hidden className="mt-2 block h-1.5 rounded-full bg-border">
                <span className="block h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${(i.area / maxArea) * 100}%` }} />
              </span>
            </>
          )}
        </Row>
        <Row shown={shown} cols={cols} hideThird={auto} label={labels.people}>
          {(i) => (
            <span className="flex flex-wrap items-center gap-0.5" aria-label={String(i.capacity)}>
              {Array.from({ length: i.capacity }, (_, k) => (
                <User key={k} aria-hidden className="size-4 text-accent" strokeWidth={1.8} />
              ))}
              <span className="ml-1 font-medium tabular-nums">{i.capacity}</span>
            </span>
          )}
        </Row>
        <Row shown={shown} cols={cols} hideThird={auto} label={labels.beds}>{(i) => i.beds ?? '—'}</Row>
        <Row shown={shown} cols={cols} hideThird={auto} label={labels.bedroom}>
          {(i) => (i.rooms > 0 ? <Check aria-label={labels.yes} className="size-5 text-accent" /> : <Minus aria-label={labels.no} className="size-5 opacity-40" />)}
        </Row>
        <Row shown={shown} cols={cols} hideThird={auto} label={labels.outdoor}>{(i) => i.outdoor ?? <Minus aria-label={labels.no} className="size-5 opacity-40" />}</Row>
        {features.length ? (
          <div className="border-t border-border py-4">
            <p className="text-[0.6875rem] font-medium tracking-[0.2em] text-muted-foreground uppercase">{labels.has}</p>
            <ul className="mt-2">
              {features.map((f) => (
                <li
                  key={f}
                  // si solo lo tiene la tercera (que en el celular no se ve), la fila tampoco se ve en el celular
                  className={cn('border-b border-border/60 py-2.5 last:border-0', auto && !shown.slice(0, 2).some((i) => i.highlights.includes(f)) && 'hidden md:block')}
                >
                  <p className="text-xs text-muted-foreground">{f}</p>
                  <div className={cn('mt-1 grid gap-3 md:gap-6', cols)}>
                    {shown.map((i, k) => (
                      <span key={i.id} className={cn(onlyDesktop(k) && 'hidden md:block')}>
                        {i.highlights.includes(f) ? (
                          <Check aria-label={`${i.name}: ${labels.yes}`} className="size-5 text-accent" />
                        ) : (
                          <Minus aria-label={`${i.name}: ${labels.no}`} className="size-5 opacity-30" />
                        )}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className={cn('grid gap-3 border-t border-border pt-6 md:gap-6', cols)}>
          {shown.map((i, k) => (
            <div key={i.id} className={cn('min-w-0', onlyDesktop(k) && 'hidden md:block')}>
              {i.upgrade ? <p className="mb-3 text-xs text-pretty text-muted-foreground md:text-sm">{i.upgrade}</p> : null}
              <Link
                href={i.href}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-foreground px-3 text-center text-sm font-medium text-background transition-opacity hover:opacity-90"
              >
                {labels.see} <ArrowRight aria-hidden className="size-4 shrink-0" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
