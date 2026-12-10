import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import { z } from 'zod';

import { listPlaceSlugs } from './content';
import { type Lang, translateText } from './i18n';

/**
 * Parcelaciones de lotes (2026-12-10, plan de demos nuevas): una parcelación es una carpeta en
 * content/hotels/<slug>/ con lotes.json (regla 1), y se ve en /l/<slug>. El comprador mira el loteo
 * desde arriba, escoge un lote por su vista, su área y su precio, y lo separa por WhatsApp.
 * La Pradera se genera con pipeline/gen_pradera.mjs; la foto aérea, con pipeline/lotes/lotes.py
 * (escribe aereo.json con dónde cae cada lote en la imagen).
 */
const pt = z.tuple([z.number(), z.number()]);
const rect = z.tuple([z.number(), z.number(), z.number(), z.number()]);
const status = z.enum(['disponible', 'separado', 'vendido']);

const loteoSchema = z.object({
  slug: z.string(),
  name: z.string(),
  tagline: z.string(),
  city: z.string(),
  notice: z.string(),
  whatsapp: z.string().regex(/^\d{10,15}$/),
  /** colores de la página (se mezclan con TEMA_LOTES de lib/lotes-tema.ts) */
  theme: z.record(z.string(), z.string()).optional(),
  site: z.object({ width: z.number(), height: z.number(), boundary: z.array(pt), roadWidth: z.number() }),
  roads: z.array(z.object({ id: z.string(), points: z.array(pt) })),
  turnarounds: z.array(pt).default([]),
  trail: z.array(pt).default([]),
  lake: z.array(pt).default([]),
  club: z.object({ area: rect, house: rect, pool: rect }).optional(),
  gate: rect.optional(),
  lots: z.array(
    z.object({
      code: z.string(),
      manzana: z.string(),
      polygon: z.array(pt).min(3),
      frontM: z.number(),
      depthM: z.number(),
      view: z.string(),
      nativeTree: pt.optional(),
      tags: z.array(z.string()).default([]),
      name: z.string(),
      areaM2: z.number(),
      priceCOP: z.number(),
      status,
    }),
  ),
  amenities: z
    .array(z.object({ id: z.string(), name: z.string(), text: z.string().optional(), at: pt, image: z.string().optional() }))
    .default([]),
  /** la foto de cada vista (el `view` de los lotes) y su 360° (`pano`, equirectangular 2:1): se muestran si existen */
  views: z.array(z.object({ name: z.string(), text: z.string().optional(), image: z.string().optional(), pano: z.string().optional() })).default([]),
  /**
   * la zona en el mapa satelital (Mapbox): un círculo aproximado, nunca un predio (el proyecto es
   * ficticio), y los lugares de referencia con minutos en carro. Coordenadas [lng, lat].
   * Solo vistas de zona y región: el satélite nunca se acerca tanto como para contradecir el loteo (regla 9).
   */
  zone: z
    .object({
      center: pt,
      radiusM: z.number(),
      /** zoom de la vista "cerca" (la zona y el pueblo) */
      zoom: z.number().default(11.6),
      places: z.array(z.object({ name: z.string(), at: pt, minutes: z.number() })),
    })
    .optional(),
});

const aereoSchema = z.object({
  image: z.string(),
  width: z.number(),
  height: z.number(),
  lots: z.record(z.string(), z.array(pt)),
  amenities: z.record(z.string(), pt).default({}),
});

export type Loteo = z.infer<typeof loteoSchema>;
export type Lote = Loteo['lots'][number];

/** el lote por dentro (lotes.py -- dentro): su 360° con una casa de ejemplo y la toma desde la vía; se muestran si existen */
export const medioLote = (code: string, k: '360' | 'lado') => `media/lote-${code.toLowerCase()}-${k}.jpg`;
export type LoteStatus = z.infer<typeof status>;
export type Aereo = z.infer<typeof aereoSchema>;

const DIR = path.join(process.cwd(), 'content', 'hotels');
const exists = (f: string) => access(f).then(() => true, () => false);

export const listLoteoSlugs = cache(async (): Promise<string[]> => {
  const all = await listPlaceSlugs();
  const ok = await Promise.all(all.map((s) => exists(path.join(DIR, s, 'lotes.json'))));
  return all.filter((_, i) => ok[i]);
});

/**
 * La parcelación en otro idioma: se traducen solo los textos (nombres, vistas, etiquetas, avisos) con
 * la tabla del lugar (`i18n/<lang>.json`); los códigos, los estados y las coordenadas no se tocan.
 * La vista de cada lote y el nombre de cada foto de vista se traducen igual, así siguen casando.
 */
export const getLoteo = cache(async (slug: string, lang: Lang = 'es'): Promise<Loteo | null> => {
  const p = await getLoteoEs(slug);
  if (!p || lang === 'es') return p;
  const table = await readFile(path.join(DIR, slug, 'i18n', `${lang}.json`), 'utf8').then(
    (t) => JSON.parse(t) as Record<string, string>,
    () => ({}),
  );
  const tr = (x: string) => translateText(x, table);
  const trOpt = (x?: string) => (x === undefined ? x : tr(x));
  return {
    ...p,
    name: tr(p.name),
    tagline: tr(p.tagline),
    city: tr(p.city),
    notice: tr(p.notice),
    lots: p.lots.map((l) => ({ ...l, name: tr(l.name), view: tr(l.view), tags: l.tags.map(tr) })),
    amenities: p.amenities.map((a) => ({ ...a, name: tr(a.name), text: trOpt(a.text) })),
    views: p.views.map((v) => ({ ...v, name: tr(v.name), text: trOpt(v.text) })),
    zone: p.zone && { ...p.zone, places: p.zone.places.map((z) => ({ ...z, name: tr(z.name) })) },
  };
});

const getLoteoEs = cache(async (slug: string): Promise<Loteo | null> => {
  if (!(await listLoteoSlugs()).includes(slug)) return null;
  const raw: unknown = JSON.parse(await readFile(path.join(DIR, slug, 'lotes.json'), 'utf8'));
  const r = loteoSchema.safeParse(raw);
  if (!r.success) throw new Error(`content/hotels/${slug}/lotes.json no es válido:\n${z.prettifyError(r.error)}`);
  const codes = new Set<string>();
  for (const l of r.data.lots) {
    if (codes.has(l.code)) throw new Error(`${slug}: el lote ${l.code} está repetido`);
    codes.add(l.code);
  }
  return r.data;
});

/**
 * La foto aérea, solo si están la imagen y su aereo.json, y si el aereo.json trae todos los lotes
 * (coherencia, regla 9: un lote que no cae en la foto no se puede señalar en ella).
 */
export const getAereo = cache(async (slug: string, loteo: Loteo, nombre = 'aereo.json'): Promise<Aereo | null> => {
  const file = path.join(DIR, slug, nombre);
  if (!(await exists(file))) return null;
  const a = aereoSchema.parse(JSON.parse(await readFile(file, 'utf8')));
  if (!(await exists(path.join(DIR, slug, a.image)))) return null;
  if (loteo.lots.some((l) => !a.lots[l.code])) return null;
  return a;
});

/** Las fotos de las amenidades que ya existen (las que faltan se muestran sin foto, regla 2). */
export async function existingMedia(slug: string, srcs: string[]): Promise<Set<string>> {
  const ok = await Promise.all(srcs.map((s) => exists(path.join(DIR, slug, s))));
  return new Set(srcs.filter((_, i) => ok[i]));
}
