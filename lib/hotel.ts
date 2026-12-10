import { t, type Lang } from './i18n';
import type { Hotel, Level, Offer, Unit } from './types';

/** Selectores puros sobre el modelo. Sirven en servidor y cliente. */

export const sortedLevels = (hotel: Hotel): Level[] => [...hotel.levels].sort((a, b) => a.order - b.order);

export const unitsOnLevel = (hotel: Hotel, levelId: string): Unit[] =>
  hotel.units.filter((u) => u.levelId === levelId).sort((a, b) => a.id.localeCompare(b.id));

export const poisOnLevel = (hotel: Hotel, levelId: string) => hotel.site.pois.filter((p) => p.levelId === levelId);

export const findUnit = (hotel: Hotel, unitId: string) => hotel.units.find((u) => u.id === unitId);

export const findLevel = (hotel: Hotel, levelId: string) => hotel.levels.find((l) => l.id === levelId);

export const findCategory = (hotel: Hotel, categoryId: string) => hotel.categories.find((c) => c.id === categoryId);

/** Precio por noche de la unidad, con el extra por vista incluido. */
export const unitPrice = (u: Unit): number | undefined =>
  u.basePriceCOP === undefined ? undefined : u.basePriceCOP + (u.viewPremiumCOP ?? 0);

/** Precio más bajo del hotel ("desde"). */
export const priceFrom = (hotel: Hotel): number | undefined => {
  const prices = hotel.units.map(unitPrice).filter((p): p is number => p !== undefined);
  return prices.length ? Math.min(...prices) : undefined;
};

const cop = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

export const formatCOP = (value: number): string => cop.format(value);

export const formatArea = (m2: number): string =>
  `${m2.toLocaleString('es-CO', { maximumFractionDigits: 1 })} m²`;

export const pluralize = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Resumen corto de un piso: unidades y zonas comunes ("Suite 402 · Cowork"). */
export const levelSummary = (hotel: Hotel, levelId: string): string => {
  const parts = [
    ...unitsOnLevel(hotel, levelId).map((u) => u.name),
    ...poisOnLevel(hotel, levelId).map((p) => p.name),
  ];
  return parts.length ? parts.join(' · ') : 'Sin unidades de muestra';
};

/**
 * La alternativa libre más parecida a una unidad ocupada (D-054): mismo tipo,
 * mismas ventanas (misma columna del edificio) y el piso más cercano; si no hay,
 * cualquiera libre del mismo tipo.
 */
export function freeAlternative(hotel: Hotel, unit: Unit): Unit | undefined {
  const order = (u: Unit) => findLevel(hotel, u.levelId)?.order ?? 0;
  const column = (u: Unit) => JSON.stringify(u.exterior ?? []);
  const free = hotel.units.filter((u) => u.id !== unit.id && !u.occupied && u.categoryId === unit.categoryId);
  const score = (u: Unit) => (column(u) === column(unit) ? 0 : 100) + Math.abs(order(u) - order(unit));
  return [...free].sort((a, b) => score(a) - score(b))[0];
}

/** Textos según lo que se ofrece (D-057). */
export const OFFER: Record<
  Offer,
  {
    suffix: string;
    priceLabel: string;
    cta: string;
    taken: string;
    takenShort: string;
    fromHint: string;
    /** texto del aviso cuando la unidad no está disponible */
    takenText: string;
    /** "libre" / "disponible" */
    free: string;
    freePlural: string;
    /** "Habitación" / "Apartamento" (títulos de la portada) */
    unit: string;
    units: string;
  }
> = {
  noche: {
    suffix: ' / noche',
    priceLabel: 'Precio por noche',
    cta: 'Reservar',
    taken: 'Ocupada en estas fechas',
    takenShort: 'Ocupada',
    fromHint: 'por noche',
    takenText: 'Puedes recorrerla igual. Para reservar, hay una igual libre.',
    free: 'libre',
    freePlural: 'libres',
    unit: 'Habitación',
    units: 'Habitaciones',
  },
  mes: {
    suffix: ' / mes',
    priceLabel: 'Arriendo por mes',
    cta: 'Agendar visita',
    taken: 'Arrendado',
    takenShort: 'Arrendado',
    fromHint: 'por mes',
    takenText: 'Puedes recorrerlo igual. Hay uno igual disponible.',
    free: 'disponible',
    freePlural: 'disponibles',
    unit: 'Apartamento',
    units: 'Apartamentos',
  },
  venta: {
    suffix: '',
    priceLabel: 'Precio de venta',
    cta: 'Agendar visita',
    taken: 'Vendido',
    takenShort: 'Vendido',
    fromHint: 'precio de venta',
    takenText: 'Puedes recorrerlo igual. Hay uno igual disponible.',
    free: 'disponible',
    freePlural: 'disponibles',
    unit: 'Apartamento',
    units: 'Apartamentos',
  },
};

/** Textos de la oferta en un idioma (D-094): los mismos campos, traducidos. */
export function offerTexts(offer: Offer | undefined, lang: Lang = 'es') {
  const base = OFFER[offer ?? 'noche'];
  if (lang === 'es') return base;
  return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, t(lang, v)])) as typeof base;
}

export const offerOf = (hotel: Pick<Hotel, 'offer' | 'unitNoun'>, lang: Lang = 'es') => {
  const o = offerTexts(hotel.offer, lang);
  if (!hotel.unitNoun) return o;
  const cap = (w: string) => w[0]!.toUpperCase() + w.slice(1);
  return { ...o, unit: cap(t(lang, hotel.unitNoun.one)), units: cap(t(lang, hotel.unitNoun.many)) };
};

/** "$ 270.000 / noche", "$ 1.800.000 / mes" o "$ 255.000.000". */
export const formatPrice = (value: number, offer: Offer = 'noche', lang: Lang = 'es') => `${formatCOP(value)}${offerTexts(offer, lang).suffix}`;

