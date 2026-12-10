import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { LotesView } from '@/components/lotes/LotesView';
import { existingMedia, getAereo, getLoteo, listLoteoSlugs } from '@/lib/lotes';
import { mediaUrl } from '@/lib/media';
import { shareMeta } from '@/lib/og';

/** Parcelación de lotes (2026-12-10): el loteo desde arriba, la ficha de cada lote y separarlo. */
export async function lotesStaticParams() {
  return (await listLoteoSlugs()).map((lugar) => ({ lugar }));
}

export async function lotesMetadata(slug: string): Promise<Metadata> {
  const p = await getLoteo(slug);
  if (!p) return {};
  const title = `${p.name} · ${p.tagline}`;
  const description = `Recorra el terreno desde el aire, escoja su lote por la vista, el área y el precio, y sepárelo por WhatsApp. ${p.notice}.`;
  return { title, description, robots: { index: false }, ...shareMeta(slug, title, description) };
}

export async function LotesPage(slug: string) {
  const p = await getLoteo(slug);
  if (!p) notFound();
  const aereo = await getAereo(slug, p);
  const fotos = await existingMedia(slug, [...p.amenities, ...p.views].flatMap((a) => (a.image ? [a.image] : [])));
  const urls: Record<string, string> = Object.fromEntries([...fotos].map((s) => [s, mediaUrl(slug, s)]));
  if (aereo) urls.aereo = mediaUrl(slug, aereo.image);
  return <LotesView p={p} aereo={aereo} urls={urls} />;
}
