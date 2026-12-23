import type { Metadata } from 'next';
import { routesFor, t, type Lang } from '@/lib/i18n';

import type { DemoProps } from './types';
import { notFound } from 'next/navigation';
import { Comparador, type ComparadorItem } from '@/components/hotel/Comparador';

import { getHotelBundle } from '@/lib/content';
import { formatArea, formatPrice, pluralize, unitPrice } from '@/lib/hotel';
import { mediaUrl } from '@/lib/media';
import type { Unit } from '@/lib/types';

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
        // aparte de verdad: con muro, y con otro ambiente del que separarse (una habitación de hotel no lo es)
        rooms: rep.spaces.some((s) => s.type === 'sala' || s.type === 'cocina') ? rep.spaces.filter((s) => s.type === 'dormitorio' && !s.abierto).length : 0,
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
  // las fotos de cada categoría: las de verdad (sin marcadores SVG, sin capturas viejas del visor ni premium)
  const fotosDe = (u: Unit) =>
    // la sala primero (es la que mejor dice cómo es cada una), después el resto en su orden
    [...u.spaces]
      .sort((a, b) => Number(b.type === 'sala') - Number(a.type === 'sala'))
      .flatMap((sp) =>
        sp.media
          .filter((m) => m.kind === 'photo' && !m.src.endsWith('.svg') && !m.src.includes('/renders/') && !m.tier)
          // la vista amplia primero (no el detalle de un clóset)
          .sort((a, b) => Number(b.src.includes('amplia')) - Number(a.src.includes('amplia')))
          .slice(0, 1)
          .map((m) => ({ src: mediaUrl(hotel.slug, m.src), alt: m.alt, width: m.width, height: m.height, caption: sp.name })),
      )
      .filter((f, k, a) => a.findIndex((x) => x.src === f.src) === k);
  const items: ComparadorItem[] = columns.map((c, i) => {
    const up = upgrade(i);
    return {
      id: c.category.id,
      name: c.category.name,
      feeling: c.category.feeling,
      price: c.from !== undefined ? formatPrice(c.from, hotel.offer, lang) : undefined,
      priceSuffix: c.from !== undefined ? tr('Desde') : undefined,
      area: c.area,
      areaLabel: formatArea(c.area),
      capacity: c.capacity,
      beds: c.rep.beds,
      outdoor: c.outdoor ? `${c.outdoor.name}${c.outdoor.areaM2 ? ` · ${formatArea(c.outdoor.areaM2)}` : ''}` : undefined,
      rooms: c.rooms,
      highlights: c.category.highlights,
      photos: fotosDe(c.rep),
      href: routes.unidad(hotel.slug, c.rep.id),
      upgrade: up ? `${tr('Por {p} más', { p: formatPrice(up.diff, hotel.offer, lang) })}${tr(' que {x}: ', { x: up.prev })}${up.gains.join(', ')}` : undefined,
    };
  });

  return (
    <main className="mx-auto max-w-6xl px-5 pb-28 md:px-10">
      <header className="pt-8 md:pt-14">
        <p className="eyebrow">{hotel.name}</p>
        <h1 className="mt-3 font-display text-display md:text-6xl">{tr('Compara las categorías')}</h1>
        <p className="mt-4 max-w-lg text-pretty text-muted-foreground">{tr('Lo mismo, lado a lado: espacio, capacidad y qué ganas en cada una.')}</p>
      </header>
      <div className="mt-8">
        <Comparador
          items={items}
          labels={{
            choose: tr('Escoge dos o tres para ponerlas lado a lado'),
            price: tr('Desde'),
            area: tr('Área'),
            people: tr('Capacidad'),
            beds: tr('Camas'),
            bedroom: tr('Dormitorio aparte'),
            outdoor: tr('Exterior propio'),
            has: tr('Qué tiene cada una'),
            see: tr('Verla por dentro'),
            yes: tr('Sí'),
            no: tr('No'),
            photo: { prev: tr('Foto anterior'), next: tr('Foto siguiente'), of: tr('de') },
          }}
        />
      </div>
    </main>
  );
}
