import { existsSync } from 'node:fs';
import path from 'node:path';

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ProyectoView } from '@/components/proyecto/ProyectoView';
import { getHotelBundle } from '@/lib/content';
import { loadGuided } from '@/lib/guided';
import { mediaUrl } from '@/lib/media';
import { routes } from '@/lib/routes';
import { shareMeta } from '@/lib/og';
import { getProyecto, listProyectoSlugs } from '@/lib/proyecto';
import type { PlanGeometry } from '@/lib/types';

/** Proyecto sobre planos (preventa, D-109 y D-111): la torre, el piso, la unidad por dentro (3D y 360°) y separarla. */
export async function proyectoStaticParams() {
  return (await listProyectoSlugs()).map((proyecto) => ({ proyecto }));
}

export async function proyectoMetadata(slug: string): Promise<Metadata> {
  const p = await getProyecto(slug);
  if (!p) return {};
  const title = `${p.name} · ${p.tagline}`;
  const description = `${p.tagline} en ${p.city}. Recorra la torre, mire cada unidad en 3D y en 360° y sepárela. ${p.notice}.`;
  return { title, description, robots: { index: false }, ...shareMeta(slug, title, description) };
}

export async function ProyectoPage(slug: string) {
  const p = await getProyecto(slug);
  if (!p) notFound();
  const variants = Object.values(p.variants ?? {});
  // solo las imágenes y maquetas que ya existen; las que faltan se muestran como recuadro con su nombre (regla 2)
  const srcs = new Set([
    ...(p.cover ? [p.cover.src] : []),
    ...Object.values(p.tipos).flatMap((t) => t.interiors.map((i) => i.src)),
    ...p.units.map((u) => u.viewImage),
    ...variants.flatMap((v) => [...(v.model ? [v.model] : []), ...v.spaces.flatMap((s) => [...s.photos, ...(s.pano ? [s.pano.src] : [])])]),
  ]);
  const urls: Record<string, string> = {};
  for (const s of srcs) if (existsSync(path.join(process.cwd(), 'content', 'hotels', slug, s))) urls[s] = mediaUrl(slug, s);
  // el plano de cada variante, para la maqueta 3D (sale del mismo contenido del lugar, si lo tiene)
  const bundle = variants.some((v) => v.plan) ? await getHotelBundle(slug) : null;
  const plans: Record<string, PlanGeometry> = {};
  for (const [k, v] of Object.entries(p.variants ?? {})) {
    const g = v.plan ? bundle?.plans[v.plan] : undefined;
    if (g) plans[k] = g;
  }
  // el recorrido guiado de la torre, si el lugar lo tiene
  const guiada = (await loadGuided(slug)) ? routes.guiada(slug) : undefined;
  return <ProyectoView p={p} urls={urls} plans={plans} guiada={guiada} />;
}
