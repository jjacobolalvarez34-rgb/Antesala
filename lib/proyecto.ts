import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import { z } from 'zod';

import { listPlaceSlugs } from './content';
import { type Lang, translateText } from './i18n';

/**
 * Proyectos sobre planos (preventa, D-109, 2026-12-09): un proyecto nuevo es una carpeta en
 * content/hotels/<slug>/ con proyecto.json (regla 1), y se ve en /p/<slug>. Se recorre como lo
 * haría un comprador: la torre, un piso, el apartamento con su plano, su vista y su precio, y se
 * separa por WhatsApp. Cénit se genera con pipeline/gen_cenit_preventa.mjs.
 */
const rect = z.tuple([z.number(), z.number(), z.number(), z.number()]);
const status = z.enum(['disponible', 'separado', 'vendido']);

const proyectoSchema = z.object({
  slug: z.string(),
  name: z.string(),
  tagline: z.string(),
  city: z.string(),
  area: z.string(),
  notice: z.string(),
  whatsapp: z.string().regex(/^\d{10,15}$/),
  delivery: z.string(),
  /** la foto principal del proyecto (la torre en su entorno), debajo de la portada; opcional (regla 2) */
  cover: z.object({ src: z.string(), alt: z.string() }).optional(),
  /** cómo se llama cada unidad en la página (por defecto, apartamento) */
  unit: z.object({ one: z.string(), many: z.string() }).optional(),
  /** colores de la página (se mezclan con TEMA_PROYECTO de lib/proyecto-tema.ts) */
  theme: z.record(z.string(), z.string()).optional(),
  /** cada variante de planta (p. ej. deluxe-izq): su plano, su maqueta 3D y sus espacios con fotos y 360° */
  variants: z
    .record(
      z.string(),
      z.object({
        plan: z.string().optional(),
        model: z.string().optional(),
        spaces: z.array(
          z.object({
            id: z.string(),
            name: z.string(),
            type: z.string(),
            photos: z.array(z.string()),
            pano: z.object({ src: z.string(), yaw: z.number() }).optional(),
          }),
        ),
      }),
    )
    .optional(),
  building: z.object({ width: z.number(), depth: z.number(), floors: z.number().int(), floorHeightM: z.number() }),
  floors: z.array(z.object({ n: z.number().int(), name: z.string(), common: z.boolean() })),
  plan: z.object({ core: rect, corridors: z.object({ std: z.array(rect), ph: z.array(rect) }) }),
  tipos: z.record(
    z.string(),
    z.object({
      name: z.string(),
      group: z.string(),
      alcobas: z.number().int(),
      banos: z.number().int(),
      interiors: z.array(z.object({ label: z.string(), src: z.string() })),
    }),
  ),
  units: z.array(
    z.object({
      id: z.string(),
      floor: z.number().int(),
      tipo: z.string(),
      areaM2: z.number(),
      privateM2: z.number(),
      orientation: z.enum(['norte', 'sur', 'oriente', 'occidente']),
      /** hacia dónde mira: 'Cerros', 'Ciudad', 'Parque', 'Interior'… */
      view: z.string(),
      viewImage: z.string(),
      balcony: z.boolean(),
      priceCOP: z.number().int().positive(),
      status,
      rects: z.array(rect).min(1),
      rooms: z.array(z.object({ name: z.string(), rect, areaM2: z.number() })),
      /** su variante de planta (clave de variants) */
      variant: z.string().optional(),
    }),
  ),
});

export type Proyecto = z.infer<typeof proyectoSchema>;
export type ProyectoUnit = Proyecto['units'][number];
export type UnitStatus = z.infer<typeof status>;

const DIR = path.join(process.cwd(), 'content', 'hotels');

export const listProyectoSlugs = cache(async (): Promise<string[]> => {
  const all = await listPlaceSlugs();
  const ok = await Promise.all(all.map((s) => readFile(path.join(DIR, s, 'proyecto.json')).then(() => true, () => false)));
  return all.filter((_, i) => ok[i]);
});

const getProyectoEs = cache(async (slug: string): Promise<Proyecto | null> => {
  if (!(await listProyectoSlugs()).includes(slug)) return null;
  const raw: unknown = JSON.parse(await readFile(path.join(DIR, slug, 'proyecto.json'), 'utf8'));
  const r = proyectoSchema.safeParse(raw);
  if (!r.success) throw new Error(`content/hotels/${slug}/proyecto.json no es válido:\n${z.prettifyError(r.error)}`);
  const p = r.data;
  // coherencia (regla 9): cada apartamento en un piso de vivienda y con una tipología que exista
  for (const u of p.units) {
    if (!p.tipos[u.tipo]) throw new Error(`${slug}: el apartamento ${u.id} usa la tipología "${u.tipo}", que no existe`);
    if (u.variant && !p.variants?.[u.variant]) throw new Error(`${slug}: el apartamento ${u.id} usa la variante "${u.variant}", que no existe`);
    if (!p.floors.some((f) => f.n === u.floor && !f.common)) throw new Error(`${slug}: el apartamento ${u.id} está en el piso ${u.floor}, que no es de vivienda`);
  }
  return p;
});

/**
 * El proyecto en otro idioma (D-094): se traducen solo los textos (nombre, avisos, tipos, pisos, espacios)
 * con la tabla del lugar (`i18n/<lang>.json`). Los códigos, estados, vistas y medidas no se tocan: la
 * interfaz traduce la vista y el estado al mostrarlos, porque la ficha los usa como clave.
 */
export const getProyecto = cache(async (slug: string, lang: Lang = 'es'): Promise<Proyecto | null> => {
  const p = await getProyectoEs(slug);
  if (!p || lang === 'es') return p;
  const table = await readFile(path.join(DIR, slug, 'i18n', `${lang}.json`), 'utf8').then(
    (x) => JSON.parse(x) as Record<string, string>,
    () => ({}),
  );
  const tr = (x: string) => translateText(x, table);
  return {
    ...p,
    name: tr(p.name),
    tagline: tr(p.tagline),
    city: tr(p.city),
    area: tr(p.area),
    notice: tr(p.notice),
    delivery: tr(p.delivery),
    cover: p.cover ? { ...p.cover, alt: tr(p.cover.alt) } : undefined,
    unit: p.unit ? { one: tr(p.unit.one), many: tr(p.unit.many) } : { one: 'apartment', many: 'apartments' },
    floors: p.floors.map((f) => ({ ...f, name: tr(f.name) })),
    tipos: Object.fromEntries(
      Object.entries(p.tipos).map(([k, x]) => [k, { ...x, name: tr(x.name), group: tr(x.group), interiors: x.interiors.map((i) => ({ ...i, label: tr(i.label) })) }]),
    ),
    variants: p.variants
      ? Object.fromEntries(Object.entries(p.variants).map(([k, v]) => [k, { ...v, spaces: v.spaces.map((s) => ({ ...s, name: tr(s.name) })) }]))
      : undefined,
    units: p.units.map((u) => ({ ...u, rooms: u.rooms.map((r) => ({ ...r, name: tr(r.name) })) })),
  };
});
