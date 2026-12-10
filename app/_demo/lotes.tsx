import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { LotesView } from '@/components/lotes/LotesView';
import { existingMedia, getAereo, getLoteo, listLoteoSlugs, medioLote } from '@/lib/lotes';
import { type Lang, t } from '@/lib/i18n';
import { mediaUrl } from '@/lib/media';
import { shareMeta } from '@/lib/og';

/** Parcelación de lotes (2026-12-10): el loteo desde arriba, la ficha de cada lote y separarlo. */
export async function lotesStaticParams() {
  return (await listLoteoSlugs()).map((lugar) => ({ lugar }));
}

export async function lotesMetadata(slug: string, lang: Lang = 'es'): Promise<Metadata> {
  const p = await getLoteo(slug, lang);
  if (!p) return {};
  const title = `${p.name} · ${p.tagline}`;
  const description = `${t(lang, 'Recorra el terreno desde el aire, escoja su lote por la vista, el área y el precio, y sepárelo por WhatsApp.')} ${p.notice}.`;
  return { title, description, robots: { index: false }, ...shareMeta(slug, title, description, lang) };
}

export async function LotesPage(slug: string, lang: Lang = 'es') {
  const p = await getLoteo(slug, lang);
  if (!p) notFound();
  const aereo = await getAereo(slug, p);
  // desde arriba: horizontal para el computador y vertical para el celular (lotes.py -- arriba-h/-v)
  const arriba = { h: await getAereo(slug, p, 'arriba-h.json'), v: await getAereo(slug, p, 'arriba-v.json') };
  const fotos = await existingMedia(slug, [
    ...[...p.amenities, ...p.views].flatMap((a) => [a.image, 'pano' in a ? a.pano : undefined].filter((x): x is string => !!x)),
    ...p.lots.flatMap((l) => [medioLote(l.code, '360'), medioLote(l.code, 'lado')]),
  ]);
  const urls: Record<string, string> = Object.fromEntries([...fotos].map((s) => [s, mediaUrl(slug, s)]));
  if (aereo) urls.aereo = mediaUrl(slug, aereo.image);
  for (const a of [aereo, arriba.h, arriba.v]) if (a) urls[a.image] = mediaUrl(slug, a.image);
  return <LotesView p={p} aereo={aereo} arriba={arriba} urls={urls} lang={lang} />;
}
