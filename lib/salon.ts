import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import { z } from 'zod';

import { listPlaceSlugs } from './content';
import { translateDeep, type Lang } from './i18n';

/**
 * Salones de eventos (demo Casa Almendro, 2026-12-06): un lugar nuevo es una carpeta en
 * content/hotels/<slug>/ con salon.json en vez de hotel.json (regla 1). El salón se muestra
 * montado para cada tipo de evento: varios 360° del mismo punto, uno por montaje.
 */
const rel = z.string().regex(/^(?!\/)(?!.*\.\.)[\w\-./]+$/);
const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/);

const foto = z.object({ src: rel, alt: z.string().min(3) });
/** `giro`: hacia dónde se mira al abrir, en grados desde el centro de la imagen (positivo a la derecha) */
const pano = foto.extend({ giro: z.number().min(-180).max(180).optional() });

const salonSchema = z.object({
  slug: id,
  name: z.string().min(1),
  tagline: z.string().min(1),
  city: z.string().min(1),
  /** etiqueta de transparencia (regla 7) */
  notice: z.string().min(1),
  whatsapp: z.string().regex(/^\d{10,15}$/),
  cover: foto,
  facts: z.array(z.object({ label: z.string(), value: z.string() })).min(1),
  /** el salón principal, un 360° por montaje desde el mismo punto */
  montajes: z
    .array(
      z.object({
        id,
        name: z.string(),
        capacity: z.string(),
        includes: z.array(z.string()),
        priceFrom: z.number().int().positive(),
        pano,
      }),
    )
    .min(1),
  /** otros espacios con su 360°, sobre un plano simple (coordenadas en metros, x a la derecha y al sur) */
  plan: z.object({
    width: z.number().positive(),
    height: z.number().positive(),
    areas: z.array(
      z.object({
        id,
        name: z.string(),
        rect: z.tuple([z.number(), z.number(), z.number(), z.number()]),
        pano: pano.optional(),
        /** la foto de su tarjeta (se puede sacar del 360° con pipeline/foto_de_360.mjs) */
        foto: foto.optional(),
      }),
    ),
  }),
  eventTypes: z.array(z.string()).min(1),
  /** fechas de ejemplo: ocupadas y con opción (AAAA-MM-DD); el resto, libres */
  calendar: z.object({ busy: z.array(z.string()), hold: z.array(z.string()) }),
});

export type Salon = z.infer<typeof salonSchema>;

const DIR = path.join(process.cwd(), 'content', 'hotels');

export const listSalonSlugs = cache(async (): Promise<string[]> => {
  const all = await listPlaceSlugs();
  const ok = await Promise.all(all.map((s) => readFile(path.join(DIR, s, 'salon.json')).then(() => true, () => false)));
  return all.filter((_, i) => ok[i]);
});

/** Carga un salón; en inglés, sus textos se traducen con `i18n/en.json` de su carpeta (D-094). */
export const getSalon = cache(async (slug: string, lang: Lang = 'es'): Promise<Salon | null> => {
  if (!(await listSalonSlugs()).includes(slug)) return null;
  const raw: unknown = JSON.parse(await readFile(path.join(DIR, slug, 'salon.json'), 'utf8'));
  const r = salonSchema.safeParse(raw);
  if (!r.success) throw new Error(`content/hotels/${slug}/salon.json no es válido:\n${z.prettifyError(r.error)}`);
  if (lang === 'es') return r.data;
  const table = await readFile(path.join(DIR, slug, 'i18n', `${lang}.json`), 'utf8').then(
    (t) => JSON.parse(t) as Record<string, string>,
    () => ({}),
  );
  return translateDeep(r.data, table);
});
