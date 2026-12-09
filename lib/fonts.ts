import { Bodoni_Moda, Cinzel, Inter, Instrument_Serif, Italiana, Jost, Manrope } from 'next/font/google';

import type { DisplayFont, TextFont } from './types';

/**
 * Registro de fuentes disponibles para los hoteles. next/font necesita
 * declaraciones estáticas, así que tokens.json elige entre las de aquí.
 */
export const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument-serif',
  display: 'swap',
  // sin precarga: se precargaban seis familias en cada página y competían con lo que se ve primero
  preload: false,
});

export const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

/**
 * Identidad de Antesala (D-062, D-108): Cinzel solo para el logo; titulares y frases en Bodoni Moda
 * (más abajo) y Jost para el texto.
 * Solo se usan en las páginas de Antesala, no en las de los hoteles.
 */
export const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-cinzel',
  display: 'swap',
});

/**
 * Titulares y frases de Antesala (2026-12-09, D-108): Bodoni Moda, fina y de alto contraste, en vez
 * de Cinzel (titulares) y Cormorant (frases), que se ven en demasiadas páginas. Cinzel queda solo en el logo.
 */
export const bodoni = Bodoni_Moda({
  subsets: ['latin'],
  weight: ['400', '500'],
  style: ['normal', 'italic'],
  variable: '--font-bodoni',
  display: 'swap',
});

export const jost = Jost({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jost',
  display: 'swap',
  // sin precarga: se precargaban seis familias en cada página y competían con lo que se ve primero
  preload: false,
});

/**
 * Tema "noche" de la web del hotel (Niebla Alta, 2026-11-26): letra alta y fina para los títulos y
 * una de texto limpia. Sin precarga: solo las baja el hotel que las elige.
 */
export const italiana = Italiana({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-italiana',
  display: 'swap',
  preload: false,
});

export const manrope = Manrope({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-manrope',
  display: 'swap',
  preload: false,
});

export const fontVariables = `${instrumentSerif.variable} ${inter.variable} ${cinzel.variable} ${bodoni.variable} ${jost.variable} ${italiana.variable} ${manrope.variable}`;

export const displayFontVar: Record<DisplayFont, string> = {
  'Instrument Serif': 'var(--font-instrument-serif)',
  Italiana: 'var(--font-italiana)',
};

export const textFontVar: Record<TextFont, string> = {
  Inter: 'var(--font-inter)',
  Manrope: 'var(--font-manrope)',
};
