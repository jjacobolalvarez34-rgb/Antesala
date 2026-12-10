import type { CSSProperties } from 'react';

/**
 * Colores de la página de una parcelación (2026-12-10): "sabana al mediodía". Fondo salvia pálido,
 * tinta verde bosque y un solo acento terracota (las tejas de la sabana). El plano usa los colores
 * del campo: pasto, montaña, agua y vías claras. Distinta a propósito de Niebla (hueso y bronce),
 * Cénit (noche de vidrio) y Frailejón. Cada parcelación puede cambiar cualquiera en lotes.json
 * (`theme`), sin tocar los componentes (regla 1). Sin node:fs: lo usan componentes de cliente.
 */
export const TEMA_LOTES = {
  bg: '#edf0e8',
  panel: '#fbfbf7',
  ink: '#1c2a1f',
  muted: 'rgba(28, 42, 31, 0.66)',
  line: 'rgba(28, 42, 31, 0.14)',
  accent: '#b4582c',
  accentInk: '#fbfbf7',
  /** la entrada y el mapa: verde de monte casi negro, con la foto aérea encima */
  deep: '#111a14',
  onDeep: '#f3f1e8',
  /** el plano */
  field: '#d3dcb4',
  fieldEdge: '#b8c495',
  mountain: '#93a37c',
  water: '#94bccb',
  road: '#f6f3e8',
  /** estado de cada lote */
  free: '#3d7a3b',
  reserved: '#cf9530',
  sold: '#a9a795',
  /** los mismos estados sobre la foto aérea: más vivos, para que se lean sobre el pasto */
  mapFree: '#46e07a',
  mapReserved: '#ffb02e',
  mapSold: '#8f8f8a',
};

export type TemaLotes = typeof TEMA_LOTES;

export const temaLotes = (p: { theme?: Record<string, string> }): TemaLotes => ({ ...TEMA_LOTES, ...p.theme });

export function lotesVars(t: TemaLotes): CSSProperties {
  return Object.fromEntries(Object.entries(t).map(([k, v]) => [`--l-${k}`, v])) as CSSProperties;
}
