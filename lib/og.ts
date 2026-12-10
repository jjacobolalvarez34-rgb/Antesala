import { existsSync } from 'node:fs';
import path from 'node:path';

import type { Metadata } from 'next';

/** Dominio público: con él, Next arma las URL absolutas que piden WhatsApp y las redes. */
export const SITE_URL = 'https://antesala-mauve.vercel.app';

/**
 * Vista previa al compartir (2026-12-09): título, descripción e imagen de 1200×630 que salen en
 * WhatsApp o redes. La imagen es `public/og/<slug>.jpg` (la genera `pipeline/og.mjs`); si no existe,
 * se usa la de Antesala. Solo para metadata del servidor (usa node:fs).
 */
export function shareMeta(slug: string, title: string, description: string, lang: 'es' | 'en' = 'es'): Metadata {
  const image = existsSync(path.join(process.cwd(), 'public', 'og', `${slug}.jpg`)) ? `/og/${slug}.jpg` : '/og/antesala.jpg';
  return {
    openGraph: {
      title,
      description,
      siteName: 'Antesala',
      locale: lang === 'en' ? 'en_US' : 'es_CO',
      type: 'website',
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}
