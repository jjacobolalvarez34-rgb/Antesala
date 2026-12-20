import type { Proyecto, ProyectoUnit, UnitStatus } from '@/lib/proyecto';
import { t, type Lang } from '@/lib/i18n';
import { unitNoun } from '@/lib/unit-noun';

/**
 * Nombre y color de cada estado (siempre con texto, nunca solo color). Los colores salen del tema
 * de la página (--p-free, --p-reserved, --p-sold de lib/proyecto-tema.ts): van en style, no en atributos.
 */
export const STATUS: Record<UnitStatus, { label: string; fill: string; ink: string; dot: string }> = {
  disponible: { label: 'Disponible', fill: 'color-mix(in srgb, var(--p-free) 24%, transparent)', ink: 'var(--p-free)', dot: 'var(--p-free)' },
  separado: { label: 'Separado', fill: 'color-mix(in srgb, var(--p-reserved) 24%, transparent)', ink: 'var(--p-reserved)', dot: 'var(--p-reserved)' },
  vendido: { label: 'Vendido', fill: 'color-mix(in srgb, var(--p-sold) 30%, transparent)', ink: 'var(--p-muted)', dot: 'var(--p-sold)' },
};

export const cop = (n: number) => '$' + n.toLocaleString('es-CO');
export const millones = (n: number) => `$${(n / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} millones`;
export const m2 = (n: number) => `${n.toLocaleString('es-CO', { maximumFractionDigits: 1 })} m²`;

/** Marco (x, y, ancho, fondo) que encierra los recintos de un apartamento. */
export function bbox(rects: [number, number, number, number][]) {
  const x0 = Math.min(...rects.map((r) => r[0]));
  const y0 = Math.min(...rects.map((r) => r[1]));
  const x1 = Math.max(...rects.map((r) => r[0] + r[2]));
  const y1 = Math.max(...rects.map((r) => r[1] + r[3]));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export const unitName = (p: Proyecto, u: ProyectoUnit) => `${p.tipos[u.tipo]!.name} ${u.id}`;

export const waSeparar = (p: Proyecto, u: ProyectoUnit, lang: Lang = 'es') => {
  const one = unitNoun(p).one;
  const cosa = lang === 'en' ? `the ${one}` : one === 'apartamento' ? 'el apartamento' : `la ${one}`;
  const text = t(lang, 'Hola, quiero información para separar {cosa} {id} de {name} ({tipo}, piso {floor}).', {
    cosa,
    id: u.id,
    name: p.name,
    tipo: p.tipos[u.tipo]!.name,
    floor: u.floor,
  });
  return `https://wa.me/${p.whatsapp}?text=${encodeURIComponent(text)}`;
};
