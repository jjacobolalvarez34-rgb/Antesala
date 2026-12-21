import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { EspacioView } from '@/components/espacio/EspacioView';
import { LangProvider } from '@/components/i18n/Lang';
import { espacioPorSlug, espacios } from '@/lib/espacios';
import type { Lang } from '@/lib/i18n';
import { shareMeta } from '@/lib/og';

/** Lugares de /e (colegios, clubes, coworkings; docs/COLEGIO.md), en español y en inglés (/en/e, D-094). */
export async function espacioStaticParams() {
  return (await espacios()).map((e) => ({ lugar: e.slug }));
}

export async function espacioMetadata(slug: string, lang: Lang = 'es'): Promise<Metadata> {
  const e = await espacioPorSlug(slug, lang);
  if (!e) return {};
  const title = `${e.nombre} · ${e.titulo}`;
  const description = `${e.subtitulo} ${e.aviso}.`;
  // como las demás demos: se comparte con su vista previa y no entra a los buscadores
  return {
    title,
    description,
    robots: { index: false },
    alternates: { languages: { es: `/e/${slug}`, en: `/en/e/${slug}` } },
    ...shareMeta(e.slug, title, description, lang),
  };
}

export async function EspacioPage(slug: string, lang: Lang = 'es') {
  const e = await espacioPorSlug(slug, lang);
  if (!e) notFound();
  return (
    <LangProvider lang={lang}>
      <EspacioView espacio={e} />
    </LangProvider>
  );
}
