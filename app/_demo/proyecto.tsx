import { existsSync } from 'node:fs';
import path from 'node:path';

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ProyectoView } from '@/components/proyecto/ProyectoView';
import { loadGuided } from '@/lib/guided';
import { mediaUrl } from '@/lib/media';
import { routes } from '@/lib/routes';
import { getProyecto, listProyectoSlugs } from '@/lib/proyecto';

/** Proyecto sobre planos (preventa, D-109): la torre, el piso, el apartamento y separarlo. */
export async function proyectoStaticParams() {
  return (await listProyectoSlugs()).map((proyecto) => ({ proyecto }));
}

export async function proyectoMetadata(slug: string): Promise<Metadata> {
  const p = await getProyecto(slug);
  if (!p) return {};
  return { title: `${p.name} · ${p.tagline}`, description: `${p.tagline} en ${p.city}. ${p.notice}.`, robots: { index: false } };
}

export async function ProyectoPage(slug: string) {
  const p = await getProyecto(slug);
  if (!p) notFound();
  // solo las imágenes que ya existen; las que faltan se muestran como recuadro con su nombre (regla 2)
  const srcs = new Set([...Object.values(p.tipos).flatMap((t) => t.interiors.map((i) => i.src)), ...p.units.map((u) => u.viewImage)]);
  const urls: Record<string, string> = {};
  for (const s of srcs) if (existsSync(path.join(process.cwd(), 'content', 'hotels', slug, s))) urls[s] = mediaUrl(slug, s);
  // el recorrido guiado de la torre, si el lugar lo tiene (Jacobo, 2026-12-09: lo necesita ya)
  const guiada = (await loadGuided(slug)) ? routes.guiada(slug) : undefined;
  return <ProyectoView p={p} urls={urls} guiada={guiada} />;
}
