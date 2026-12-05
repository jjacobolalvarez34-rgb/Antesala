import type { Metadata } from 'next';
import { routesFor, t, type Lang } from '@/lib/i18n';

import type { DemoProps } from './types';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Check, Minus } from 'lucide-react';

import { getHotelBundle } from '@/lib/content';
import { formatArea, formatPrice, pluralize, unitPrice } from '@/lib/hotel';
import { mediaUrl } from '@/lib/media';
import type { Unit } from '@/lib/types';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Comparar categorías' };

/**
 * Comparador de categorías (bloque 6): una columna por categoría con su plano,
 * datos comparables y las diferencias destacadas. Ayuda a vender la categoría
 * más alta mostrando qué se gana (PRODUCTO.md: gancho de Nico Aparta-Suites).
 */
export async function CompararPage({ params }: DemoProps<{ hotel: string }>, lang: Lang = 'es') {
  const tr = (es: string, vars?: Record<string, string | number>) => t(lang, es, vars);
  const routes = routesFor(lang);
  const bundle = await getHotelBundle((await params).hotel, lang);
  if (!bundle) notFound();
  const { hotel } = bundle;

  const columns = hotel.categories.flatMap((c) => {
    const units = hotel.units.filter((u) => u.categoryId === c.id);
    if (!units.length) return [];
    const rep: Unit = units.find((u) => u.featured) ?? units[0]!;
    const prices = units.map(unitPrice).filter((p): p is number => p !== undefined);
    const areas = units.map((u) => u.areaM2);
    const outdoor = rep.spaces.find((s) => s.type === 'balcon' || s.type === 'terraza');
    return [
      {
        category: c,
        rep,
        from: prices.length ? Math.min(...prices) : undefined,
        area: Math.max(...areas),
        capacity: Math.max(...units.map((u) => u.capacity)),
        rooms: rep.spaces.filter((s) => s.type === 'dormitorio').length,
        outdoor,
        count: units.length,
      },
    ];
  });
  // de la más económica a la más alta: cada una dice cuánto más cuesta que la anterior y qué se gana
  columns.sort((a, b) => (a.from ?? 0) - (b.from ?? 0));
  const upgrade = (i: number) => {
    const c = columns[i];
    const prev = columns[i - 1];
    if (!c || !prev || c.from === undefined || prev.from === undefined || c.from <= prev.from) return null;
    const gains: string[] = [];
    if (c.area - prev.area >= 3) gains.push(tr('{n} m² más', { n: Math.round(c.area - prev.area) }));
    if (c.rooms > prev.rooms) gains.push(tr('dormitorio aparte'));
    if (c.outdoor && !prev.outdoor) gains.push(c.outdoor.name.toLowerCase());
    if (c.capacity > prev.capacity) gains.push(pluralize(c.capacity, tr('persona'), tr('personas')));
    for (const h of c.category.highlights) if (gains.length < 3 && !prev.category.highlights.includes(h)) gains.push(h.toLowerCase());
    if (!gains.length) return null;
    return { diff: c.from - prev.from, prev: prev.category.name, gains: gains.slice(0, 3) };
  };
  const maxArea = Math.max(...columns.map((c) => c.area));
  const maxCapacity = Math.max(...columns.map((c) => c.capacity));

  const rows: {
    label: string;
    value: (c: (typeof columns)[number]) => React.ReactNode;
    best?: (c: (typeof columns)[number]) => boolean;
  }[] = [
    {
      label: tr('Desde'),
      value: (c) => (c.from !== undefined ? formatPrice(c.from, hotel.offer, lang) : '—'),
    },
    {
      label: tr('Área'),
      value: (c) => formatArea(c.area),
      best: (c) => c.area === maxArea,
    },
    {
      label: tr('Capacidad'),
      value: (c) => pluralize(c.capacity, tr('persona'), tr('personas')),
      best: (c) => c.capacity === maxCapacity,
    },
    { label: tr('Camas'), value: (c) => c.rep.beds },
    {
      label: tr('Dormitorio aparte'),
      value: (c) =>
        c.rooms > 0 ? <Check aria-label={tr('Sí')} className="size-4 text-accent" /> : <Minus aria-label={tr('No')} className="size-4 opacity-40" />,
    },
    {
      label: tr('Exterior propio'),
      value: (c) =>
        c.outdoor ? (
          <span>
            {c.outdoor.name}
            {c.outdoor.areaM2 ? ` · ${formatArea(c.outdoor.areaM2)}` : ''}
          </span>
        ) : (
          <Minus aria-label={tr('No')} className="size-4 opacity-40" />
        ),
      best: (c) => Boolean(c.outdoor && c.outdoor.type === 'terraza'),
    },
  ];

  return (
    <main className="mx-auto max-w-6xl px-5 md:px-10">
      <header className="pt-8 md:pt-14">
        <p className="eyebrow">{hotel.name}</p>
        <h1 className="mt-3 font-display text-display md:text-6xl">{tr('Compara las categorías')}</h1>
        <p className="mt-4 max-w-lg text-pretty text-muted-foreground">
          {tr('Lo mismo, lado a lado: espacio, capacidad y qué ganas en cada una.')}
        </p>
      </header>

      <div className="scrollbar-none -mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0">
        {columns.map((c, i) => {
          const up = upgrade(i);
          const photo = c.rep.spaces.flatMap((sp) => sp.media).find((m) => m.kind === 'photo' && !m.src.endsWith('.svg'));
          return (
            <article
              key={c.category.id}
              className="relative flex w-[82%] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border border-border bg-card md:w-auto"
            >
              {/* una foto, no el plano: se compara cómo se siente cada una (reunión del 2026-12-04) */}
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element -- foto del contenido del hotel
                <img src={mediaUrl(hotel.slug, photo.src)} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
              ) : null}
              <div className="flex flex-1 flex-col p-5">
                <h2 className="font-display text-title">{c.category.name}</h2>
                {c.category.feeling ? <p className="mt-1 font-display text-[1.125rem] text-pretty italic">{c.category.feeling}</p> : null}
                <p className="mt-1 text-sm text-pretty text-muted-foreground">{c.category.tagline}</p>
                {up ? (
                  <p className="mt-4 rounded-2xl border border-accent/40 bg-accent/8 px-4 py-3 text-sm text-pretty">
                    <b className="font-semibold text-accent">{tr('Por {p} más', { p: formatPrice(up.diff, hotel.offer, lang) })}</b>
                    {tr(' que {x}: ', { x: up.prev })}
                    {up.gains.join(', ')}
                  </p>
                ) : null}
                <dl className="mt-4 divide-y divide-border border-y border-border text-sm">
                  {rows.map((r) => (
                    <div key={r.label} className="flex min-h-11 items-center justify-between gap-3 py-2">
                      <dt className="text-muted-foreground">{r.label}</dt>
                      <dd className={cn('flex items-center gap-1.5 text-right font-medium', r.best?.(c) && 'text-accent')}>
                        {r.value(c)}
                        {r.best?.(c) ? <span className="sr-only">{tr('(la mejor en esto)')}</span> : null}
                      </dd>
                    </div>
                  ))}
                </dl>
                <ul className="mt-4 space-y-1.5 text-sm">
                  {c.category.highlights.map((h) => (
                    <li key={h} className="flex gap-2">
                      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
                      {h}
                    </li>
                  ))}
                </ul>
                <Link
                  href={routes.unidad(hotel.slug, c.rep.id)}
                  className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-ink px-4 text-sm font-medium text-bone transition-colors hover:bg-ink/88"
                >
                  Ver {c.rep.name} <ArrowRight aria-hidden className="size-4" />
                </Link>
                {c.count > 1 ? (
                  <p className="mt-2 text-center text-xs text-muted-foreground">{tr(hotel.site.kind === 'terreno' ? '{n} de esta categoría en el terreno' : '{n} unidades de esta categoría en el edificio', { n: c.count })}</p>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
