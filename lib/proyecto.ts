import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import { z } from 'zod';

import { listPlaceSlugs } from './content';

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
  /** cómo se llama cada unidad en la página (por defecto, apartamento) */
  unit: z.object({ one: z.string(), many: z.string() }).optional(),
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

export const getProyecto = cache(async (slug: string): Promise<Proyecto | null> => {
  if (!(await listProyectoSlugs()).includes(slug)) return null;
  const raw: unknown = JSON.parse(await readFile(path.join(DIR, slug, 'proyecto.json'), 'utf8'));
  const r = proyectoSchema.safeParse(raw);
  if (!r.success) throw new Error(`content/hotels/${slug}/proyecto.json no es válido:\n${z.prettifyError(r.error)}`);
  const p = r.data;
  // coherencia (regla 9): cada apartamento en un piso de vivienda y con una tipología que exista
  for (const u of p.units) {
    if (!p.tipos[u.tipo]) throw new Error(`${slug}: el apartamento ${u.id} usa la tipología "${u.tipo}", que no existe`);
    if (!p.floors.some((f) => f.n === u.floor && !f.common)) throw new Error(`${slug}: el apartamento ${u.id} está en el piso ${u.floor}, que no es de vivienda`);
  }
  return p;
});

/** el nombre de la unidad: "apartamento" o lo que diga el proyecto ("unidad") */
export const unitNoun = (p: Pick<Proyecto, 'unit'>) => {
  const n = p.unit ?? { one: 'apartamento', many: 'apartamentos' };
  const cap = (w: string) => w[0]!.toUpperCase() + w.slice(1);
  return { ...n, One: cap(n.one), Many: cap(n.many) };
};
