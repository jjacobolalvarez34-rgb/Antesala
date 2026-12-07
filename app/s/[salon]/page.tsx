import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { SalonView } from '@/components/salon/SalonView';
import { mediaUrl } from '@/lib/media';
import { getSalon, listSalonSlugs } from '@/lib/salon';

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await listSalonSlugs()).map((salon) => ({ salon }));
}

export async function generateMetadata({ params }: PageProps<'/s/[salon]'>): Promise<Metadata> {
  const salon = await getSalon((await params).salon);
  if (!salon) return {};
  return { title: `${salon.name} · ${salon.city}`, description: salon.tagline, robots: { index: false } };
}

/** Salón de eventos (2026-12-06): portada, el salón en 360° por montaje, afuera, y consultar la fecha. */
export default async function SalonPage({ params }: PageProps<'/s/[salon]'>) {
  const salon = await getSalon((await params).salon);
  if (!salon) notFound();
  const srcs = [salon.cover.src, ...salon.montajes.map((m) => m.pano.src), ...salon.plan.areas.flatMap((a) => (a.pano ? [a.pano.src] : []))];
  const urls: Record<string, string> = Object.fromEntries(srcs.map((s) => [s, mediaUrl(salon.slug, s)]));
  urls.cover = urls[salon.cover.src]!;
  return <SalonView salon={salon} urls={urls} />;
}
