import type { CSSProperties } from 'react';

/**
 * Colores de la página de un proyecto (preventa, D-111): "noche de vidrio". Fondo azul tinta, superficies
 * de vidrio ahumado con borde fino, la torre en blanco y un solo acento azul hielo. Cada proyecto puede
 * cambiar cualquiera en proyecto.json (`theme`), sin tocar los componentes (regla 1). Sin node:fs:
 * lo usan componentes de cliente.
 */
export const TEMA_PROYECTO = {
  bg: '#0a111c',
  bg2: '#0f1928',
  /** superficies de vidrio sobre el fondo */
  panel: 'rgba(150, 182, 222, 0.06)',
  line: 'rgba(172, 200, 234, 0.16)',
  ink: '#e9eff6',
  muted: 'rgba(233, 239, 246, 0.62)',
  accent: '#9cc4ea',
  /** vidrio de las ventanas de la torre y su brillo */
  glass: '#16263b',
  glassHi: '#35506f',
  /** luz cálida de una ventana encendida (unidad disponible) */
  light: '#f2dfb4',
  cta: '#f2f5f9',
  ctaInk: '#0a111c',
  free: '#8fd3b5',
  reserved: '#e4bb6a',
  sold: '#56637a',
};

export type TemaProyecto = typeof TEMA_PROYECTO;

export const temaDe = (p: { theme?: Record<string, string> }): TemaProyecto => ({ ...TEMA_PROYECTO, ...p.theme });

/**
 * El tema como variables CSS (--p-bg, --p-ink…). También pisa las del sistema (--background,
 * --foreground, --border…) para que lo compartido con el visor del hotel (la maqueta 3D, el 360°)
 * se vea oscuro dentro de la página.
 */
export function temaVars(t: TemaProyecto): CSSProperties {
  const vars: Record<string, string> = Object.fromEntries(Object.entries(t).map(([k, v]) => [`--p-${k}`, v]));
  return {
    ...vars,
    '--background': t.bg,
    '--foreground': t.ink,
    '--border': t.line,
    '--secondary': t.bg2,
    '--muted-foreground': t.muted,
    '--hotel-ink': t.ink,
    '--hotel-base': t.bg,
  } as CSSProperties;
}
