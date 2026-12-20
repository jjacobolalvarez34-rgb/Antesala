import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import { z } from 'zod';

import type { PlanoReforma } from './reforma-types';
import { planoSchema } from './reformas';

/**
 * Loader de lugares de /e (2026-12-20, docs/COLEGIO.md): colegios, clubes, coworkings. Cada uno es una carpeta
 * content/espacios/<slug>/ con plano.json (mismo formato que las reformas, con tipo por ambiente) y lugar.json
 * (textos, zonas que se tocan, WhatsApp). Los archivos públicos (plano.png, fotos) van en public/<slug>/.
 * Solo para el servidor (usa node:fs). Cualquier error hace fallar el build.
 */

const DIR = path.join(process.cwd(), 'content', 'espacios');
const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/);

const lugarSchema = z.object({
  nombre: z.string().min(1),
  ciudad: z.string().min(1),
  aviso: z.string().min(1),
  titulo: z.string().min(1),
  subtitulo: z.string().min(1),
  whatsapp: z.string().regex(/^\d{10,15}$/),
  zonas: z
    .array(
      z.object({
        id,
        nombre: z.string().min(1),
        ambientes: z.array(id).min(1),
      }),
    )
    .min(1),
});

export interface ZonaEspacio {
  id: string;
  nombre: string;
  ambientes: string[];
}

export interface Espacio {
  slug: string;
  nombre: string;
  ciudad: string;
  aviso: string;
  titulo: string;
  subtitulo: string;
  whatsapp: string;
  zonas: ZonaEspacio[];
  plano: PlanoReforma;
}

async function leer(slug: string): Promise<Espacio> {
  const base = path.join(DIR, slug);
  const p = planoSchema.parse(JSON.parse(await readFile(path.join(base, 'plano.json'), 'utf8')));
  const l = lugarSchema.parse(JSON.parse(await readFile(path.join(base, 'lugar.json'), 'utf8')));
  const ambientes = new Set(p.ambientes.map((a) => a.id));
  const usados = new Set<string>();
  for (const z of l.zonas)
    for (const a of z.ambientes) {
      if (!ambientes.has(a)) throw new Error(`${slug}: la zona ${z.id} apunta a un ambiente que no existe (${a})`);
      if (usados.has(a)) throw new Error(`${slug}: el ambiente ${a} está en dos zonas`);
      usados.add(a);
    }
  return { slug, ...l, plano: { ...p, imagen: { ...p.imagen, src: `/${slug}/plano.png` } } };
}

export const espacios = cache(async (): Promise<Espacio[]> => {
  const slugs = (await readdir(DIR, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  return Promise.all(slugs.map(leer));
});

export async function espacioPorSlug(slug: string): Promise<Espacio | undefined> {
  return (await espacios()).find((e) => e.slug === slug);
}
