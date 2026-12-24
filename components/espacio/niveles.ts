import type { ZonaEspacio } from '@/lib/espacios';

/**
 * Los lugares con edificios que se abren (docs/UNIVERSIDAD.md): `dentro` es el edificio en el que se está
 * (null en el campus o si el lugar no tiene niveles) y `visibles`, las zonas que se ofrecen ahí.
 */
export function nivel(zonas: ZonaEspacio[], id: string | null | undefined) {
  const z = id ? zonas.find((x) => x.id === id) : undefined;
  const dentro = z ? (z.padre ?? (zonas.some((x) => x.padre === z.id) ? z.id : null)) : null;
  return { dentro, visibles: zonas.filter((x) => (dentro ? x.id === dentro || x.padre === dentro : !x.padre)) };
}
