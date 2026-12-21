import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';

import { EspacioView } from '@/components/espacio/EspacioView';
import { espacioPorSlug, espacios } from '@/lib/espacios';
import { shareMeta } from '@/lib/og';

/**
 * Lugares de /e (colegios, clubes, coworkings), 2026-12-20, docs/COLEGIO.md. Mientras se construye
 * (pasos 3 a 9) no se indexa ni tiene enlaces; al terminar va en "Demos" de la portada.
 */
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await espacios()).map((e) => ({ lugar: e.slug }));
}

export async function generateMetadata({ params }: PageProps<'/e/[lugar]'>): Promise<Metadata> {
  const e = await espacioPorSlug((await params).lugar);
  if (!e) return {};
  const title = `${e.nombre} · ${e.titulo}`;
  const description = `${e.subtitulo} ${e.aviso}.`;
  // como las demás demos: se comparte con su vista previa y no entra a los buscadores
  return { title, description, robots: { index: false }, ...shareMeta(e.slug, title, description) };
}

export const viewport: Viewport = { themeColor: '#111B33' };

export default async function Page({ params }: PageProps<'/e/[lugar]'>) {
  const e = await espacioPorSlug((await params).lugar);
  if (!e) notFound();
  return <EspacioView espacio={e} />;
}
