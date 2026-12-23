import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { SalonView } from '@/components/salon/SalonView';
import type { Lang } from '@/lib/i18n';
import { mediaUrl } from '@/lib/media';
import { shareMeta } from '@/lib/og';
import { getSalon, listSalonSlugs } from '@/lib/salon';

/** Salón de eventos (2026-12-06), en español (/s/...) y en inglés (/en/s/..., 2026-12-09). */
export async function salonStaticParams() {
  return (await listSalonSlugs()).map((salon) => ({ salon }));
}

export async function salonMetadata(slug: string, lang: Lang): Promise<Metadata> {
  const salon = await getSalon(slug, lang);
  if (!salon) return {};
  const title = `${salon.name} · ${salon.city}`;
  return { title, description: salon.tagline, robots: { index: false }, ...shareMeta(slug, title, salon.tagline, lang) };
}

/** Portada, el salón en 360° por montaje, afuera, y consultar la fecha. */
export async function SalonPage(slug: string, lang: Lang) {
  const salon = await getSalon(slug, lang);
  if (!salon) notFound();
  const srcs = [salon.cover.src, ...salon.montajes.map((m) => m.pano.src), ...salon.plan.areas.flatMap((a) => [a.pano, a.foto].flatMap((x) => (x ? [x.src] : [])))];
  const urls: Record<string, string> = Object.fromEntries(srcs.map((s) => [s, mediaUrl(salon.slug, s)]));
  urls.cover = urls[salon.cover.src]!;
  return <SalonView salon={salon} urls={urls} lang={lang} />;
}
