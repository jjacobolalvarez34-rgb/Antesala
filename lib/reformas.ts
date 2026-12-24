import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import { z } from 'zod';

import type { Reforma, TipoAmbiente } from './reforma-types';

/**
 * Loader de reformas (2026-12-19, docs/ZAVALIA.md): content/reformas/<slug>/ con plano.json
 * (sale del plano del cliente) y reforma.json (textos, fotos, parejas antes/después).
 * La página vive en /r/<clave>: una clave difícil de adivinar, sin enlaces ni buscadores.
 * Solo para el servidor (usa node:fs). Cualquier error hace fallar el build.
 */

const DIR = path.join(process.cwd(), 'content', 'reformas');
const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/);
const pt = z.tuple([z.number(), z.number()]);

export const TIPOS_AMBIENTE = [
  'aula',
  'preescolar',
  'comedor',
  'biblioteca',
  'laboratorio',
  'computo',
  'recepcion',
  'lockers',
  'circulacion',
  'microfutbol',
  'voleibol',
  'patio',
  'huerta',
  'campus',
  'prado',
  'edificio',
  'neuro',
  'entrevista',
  'observacion',
  'espera',
  'consultorio',
  'grupo',
] as const satisfies readonly TipoAmbiente[];

/** El plano en cm; también lo usa lib/espacios.ts (lugares de /e). */
export const planoSchema = z.object({
  alto: z.number().min(200).max(600).optional(),
  arboles: z.array(z.union([pt, z.tuple([z.number(), z.number(), z.number()])])).optional(),
  senderos: z.array(z.object({ ancho: z.number(), puntos: z.array(pt).min(2) })).optional(),
  plazas: z
    .array(z.union([z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() }), z.object({ x: z.number(), y: z.number(), r: z.number() })]))
    .optional(),
  agua: z.array(z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() })).optional(),
  bancas: z.array(z.object({ x: z.number(), y: z.number(), horizontal: z.boolean().optional() })).optional(),
  imagen: z.object({
    src: z.string(),
    ancho: z.number(),
    alto: z.number(),
    x0: z.number(),
    y0: z.number(),
    pxPorMetroX: z.number(),
    pxPorMetroY: z.number(),
  }),
  paredes: z.array(
    z.object({
      x: z.number(),
      y: z.number(),
      w: z.number(),
      h: z.number(),
      alto: z.number().optional(),
      ladrillo: z.boolean().optional(),
    }),
  ),
  ventanas: z.array(z.object({ a: pt, b: pt, piso: z.boolean().optional(), ladrillo: z.boolean().optional() })),
  mamparas: z.array(z.object({ a: pt, b: pt, estimado: z.boolean().optional() })),
  ambientes: z.array(
    z.object({
      id,
      nombre: z.string().optional(),
      medidas: z.string().optional(),
      tipo: z.enum(TIPOS_AMBIENTE).optional(),
      cubierta: z.boolean().optional(),
      frente: z.enum(['n', 's', 'e', 'o']).optional(),
      bloques: z.array(z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number(), pisos: z.number().int().min(1).max(12) })).optional(),
      estilo: z.enum(['ladrillo', 'concreto']).optional(),
      puntos: z.array(pt).min(3),
    }),
  ),
});

const reforma = z.object({
  clave: z.string().regex(/^[a-z0-9-]{12,}$/, 'clave larga y difícil de adivinar'),
  titulo: z.string().min(1),
  subtitulo: z.string().min(1),
  whatsapp: z.object({
    numero: z.string().regex(/^\d{10,15}$/),
    texto: z.string().min(1),
  }),
  fotos: z.array(
    z.object({
      id,
      archivo: z.string(),
      ambiente: id,
      alt: z.string().min(3),
      desenfocar: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
      noPortada: z.boolean().optional(),
      porConfirmar: z.string().optional(),
    }),
  ),
  pares: z.array(
    z.object({
      id,
      ambiente: id,
      titulo: z.string().min(1),
      antes: z.object({
        archivo: z.string(),
        escala: z.number(),
        x: z.number(),
        y: z.number(),
      }),
      despues: id,
      /** opcional: el después también se escala y se recorta (mismas reglas que el antes), p. ej. para centrar lo que se conservó */
      recorteDespues: z.object({ escala: z.number(), x: z.number(), y: z.number() }).optional(),
    }),
  ),
});

async function leer(slug: string): Promise<Reforma> {
  const base = path.join(DIR, slug);
  const p = planoSchema.parse(JSON.parse(await readFile(path.join(base, 'plano.json'), 'utf8')));
  const r = reforma.parse(JSON.parse(await readFile(path.join(base, 'reforma.json'), 'utf8')));
  const ambientes = new Set(p.ambientes.map((a) => a.id));
  const fotos = new Set(r.fotos.map((f) => f.id));
  for (const f of r.fotos) if (!ambientes.has(f.ambiente)) throw new Error(`${slug}: la foto ${f.id} apunta a un ambiente que no existe (${f.ambiente})`);
  for (const q of r.pares) {
    if (!ambientes.has(q.ambiente)) throw new Error(`${slug}: la pareja ${q.id} apunta a un ambiente que no existe`);
    if (!fotos.has(q.despues)) throw new Error(`${slug}: la pareja ${q.id} apunta a una foto que no existe`);
  }
  const dir = `/demo/${slug}`;
  return {
    slug,
    clave: r.clave,
    titulo: r.titulo,
    subtitulo: r.subtitulo,
    whatsappUrl: `https://wa.me/${r.whatsapp.numero}?text=${encodeURIComponent(r.whatsapp.texto)}`,
    whatsapp: r.whatsapp,
    plano: { ...p, imagen: { ...p.imagen, src: `${dir}/plano.png` } },
    fotos: r.fotos.map((f) => ({
      id: f.id,
      ambiente: f.ambiente,
      alt: f.alt,
      src: `${dir}/${f.id}.webp`,
      thumb: `${dir}/${f.id}-480.webp`,
      noPortada: f.noPortada,
      porConfirmar: f.porConfirmar,
    })),
    pares: r.pares.map((q) => ({
      id: q.id,
      ambiente: q.ambiente,
      titulo: q.titulo,
      antes: `${dir}/par-${q.id}-antes.webp`,
      despues: `${dir}/par-${q.id}-despues.webp`,
      despuesId: q.despues,
    })),
  };
}

export const reformas = cache(async (): Promise<Reforma[]> => {
  const slugs = (await readdir(DIR, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  return Promise.all(slugs.map(leer));
});

export async function reformaPorClave(clave: string): Promise<Reforma | undefined> {
  return (await reformas()).find((r) => r.clave === clave);
}
