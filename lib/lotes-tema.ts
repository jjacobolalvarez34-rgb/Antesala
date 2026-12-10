import type { CSSProperties } from 'react';

/**
 * Colores y letras de la página de una parcelación (2026-12-10, rehecho el mismo día): papel de lino,
 * tinta de monte, acento de teja y ocre para los datos; Fraunces, Hanken Grotesk y DM Mono. El plano usa los colores
 * del campo: pasto, montaña, agua y vías claras. Distinta a propósito de Niebla (hueso y bronce),
 * Cénit (noche de vidrio) y Frailejón. Cada parcelación puede cambiar cualquiera en lotes.json
 * (`theme`), sin tocar los componentes (regla 1). Sin node:fs: lo usan componentes de cliente.
 */
export const TEMA_LOTES = {
  /** letras (variables de next/font, lib/fonts.ts) */
  display: 'var(--font-fraunces)',
  text: 'var(--font-hanken)',
  mono: 'var(--font-dm-mono)',
  /** papel de lino, tinta de monte y un acento de teja; el ocre marca los datos */
  bg: '#ebe5d6',
  panel: '#f6f1e4',
  ink: '#18251c',
  muted: 'rgba(24, 37, 28, 0.64)',
  line: 'rgba(24, 37, 28, 0.15)',
  accent: '#b5542a',
  accentInk: '#f6f1e4',
  ocre: '#9a7631',
  /** la entrada y el mapa: verde de monte casi negro, con la foto aérea encima */
  deep: '#13211a',
  onDeep: '#f3eedf',
  /** el plano */
  field: '#d3dcb4',
  fieldEdge: '#b8c495',
  mountain: '#93a37c',
  water: '#94bccb',
  road: '#f6f3e8',
  /** estado de cada lote */
  free: '#2f6f3c',
  reserved: '#b7801f',
  sold: '#8d8a7c',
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

/** dónde va el medio de un lote por dentro (lotes.py -- dentro): su 360° y la toma desde la vía */
export const medioLote = (code: string, k: '360' | 'lado') => `media/lote-${code.toLowerCase()}-${k}.jpg`;
