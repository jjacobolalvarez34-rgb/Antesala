import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import { z } from 'zod';

import { type Lang, translateDeep } from './i18n';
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

const texto = z.string().min(1);

const lugarSchema = z.object({
  nombre: texto,
  ciudad: texto,
  aviso: texto,
  titulo: texto,
  subtitulo: texto,
  /** la zona cuya foto va detrás del título, al abrir la página (si no, la del primer paso del día) */
  portada: id.optional(),
  whatsapp: z.string().regex(/^\d{10,15}$/),
  /** solo en las demos: /e/<slug>/panel abre un panel con datos de ejemplo, enlazado desde el pie */
  panelEjemplo: z.boolean().optional(),
  /** las etapas que escoge la familia (Preescolar, Primaria…): cada una resalta sus zonas */
  etapas: z
    .array(z.object({ id, nombre: texto, lema: texto, texto, zonas: z.array(id).min(1), /** su zona propia, si no se llama igual que la etapa */ zona: id.optional() }))
    .min(1),
  zonas: z
    .array(
      z.object({
        id,
        nombre: texto,
        ambientes: z.array(id).min(1),
        /** está dentro de otra zona (un salón dentro de su edificio): en la maqueta aparece al entrar a ella */
        padre: id.optional(),
        /** una línea bajo el nombre */
        resumen: texto,
        /** qué se hace ahí, en palabras de familia */
        texto,
        /** cómo cuidan a los niños ahí (o qué acompañamiento hay) */
        cuidado: texto.optional(),
      }),
    )
    .min(1),
  /** «Un día en el colegio»: cada paso apunta a una zona; "etapa" es la zona de la etapa escogida */
  dia: z.array(z.object({ momento: texto, titulo: texto, texto, zona: id })).min(2),
  /** voces de ejemplo: la página las marca como ejemplo */
  voces: z.array(z.object({ texto, quien: texto })),
  admision: z.array(z.object({ titulo: texto, texto })).min(1),
  preguntas: z.array(z.object({ p: texto, r: texto })),
  /** lo que la página dice de este tipo de lugar (colegio, universidad…): nada de esto va en los componentes (regla 1) */
  textos: z.object({
    recorrido: texto,
    cargando: texto,
    ubiquese: texto,
    verTodo: texto,
    planta: texto,
    dia: texto,
    lema: texto,
    empezar: texto,
    terminar: texto,
    cierre: texto,
    etapaPregunta: texto,
    etapas: texto,
    etapasTitulo: texto,
    etapasEntrada: texto,
    etapasVacia: texto,
    etapaEspacio: texto,
    /** con {x}: el nombre de la etapa */
    etapaHaceParte: texto,
    vocesTitulo: texto,
    vocesEntrada: texto,
    admisionTitulo: texto,
    agendarEntrada: texto,
    agendarEtapa: texto,
    agendarAdmision: texto,
    preguntasTitulo: texto,
    panel: texto,
  }),
  /** mensajes de WhatsApp con {colegio}, {etapa}, {dia}, {franja}, {nombre}: la frase con un dato vacío se quita */
  mensajes: z.object({ visita: texto, admision: texto }),
});

type Lugar = z.infer<typeof lugarSchema>;
export type ZonaEspacio = Lugar['zonas'][number];
export type EtapaEspacio = Lugar['etapas'][number];

/** las imágenes de una zona, si existen en public/<slug>/ (<zona>-foto.webp, <zona>-foto-800.webp y <zona>-360.webp) */
export interface MediosZona {
  foto?: { src: string; chica: string };
  /** la misma zona en vertical, para la portada en el celular (<zona>-foto-v.webp) */
  vertical?: string;
  pano?: string;
}

export interface Espacio extends Lugar {
  slug: string;
  plano: PlanoReforma;
  /** por id de zona; una zona sin imágenes no aparece (regla 2: se muestra lo que haya) */
  medios: Record<string, MediosZona>;
  /** el símbolo del lugar, de una tinta (public/<slug>/logo.svg), si lo hay: la página le pone el color */
  logo?: string;
}

const existe = (f: string) =>
  access(f).then(
    () => true,
    () => false,
  );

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
  const zonas = new Set(l.zonas.map((z) => z.id));
  for (const e of l.etapas) for (const z of e.zonas) if (!zonas.has(z)) throw new Error(`${slug}: la etapa ${e.id} apunta a una zona que no existe (${z})`);
  for (const d of l.dia) if (d.zona !== 'etapa' && !zonas.has(d.zona)) throw new Error(`${slug}: el paso «${d.titulo}» apunta a una zona que no existe (${d.zona})`);
  if (l.portada && !zonas.has(l.portada)) throw new Error(`${slug}: la portada apunta a una zona que no existe (${l.portada})`);
  for (const e of l.etapas) if (!zonas.has(e.zona ?? e.id)) throw new Error(`${slug}: la etapa ${e.id} no tiene su zona (con su mismo id o en «zona»)`);
  for (const z of l.zonas) {
    const p = z.padre ? l.zonas.find((x) => x.id === z.padre) : undefined;
    if (z.padre && (!p || p.padre)) throw new Error(`${slug}: la zona ${z.id} está dentro de una que no existe o que también está dentro de otra (${z.padre})`);
  }
  const pub = path.join(process.cwd(), 'public', slug);
  const medios: Record<string, MediosZona> = {};
  for (const z of l.zonas) {
    const m: MediosZona = {};
    if ((await existe(path.join(pub, `${z.id}-foto.webp`))) && (await existe(path.join(pub, `${z.id}-foto-800.webp`))))
      m.foto = { src: `/${slug}/${z.id}-foto.webp`, chica: `/${slug}/${z.id}-foto-800.webp` };
    if (await existe(path.join(pub, `${z.id}-foto-v.webp`))) m.vertical = `/${slug}/${z.id}-foto-v.webp`;
    if (await existe(path.join(pub, `${z.id}-360.webp`))) m.pano = `/${slug}/${z.id}-360.webp`;
    if (m.foto || m.pano) medios[z.id] = m;
  }
  const logo = (await existe(path.join(pub, 'logo.svg'))) ? `/${slug}/logo.svg` : undefined;
  return { slug, ...l, medios, logo, plano: { ...p, imagen: { ...p.imagen, src: `/${slug}/plano.png` } } };
}

export const espacios = cache(async (): Promise<Espacio[]> => {
  const slugs = (await readdir(DIR, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  return Promise.all(slugs.map(leer));
});

/**
 * El lugar en un idioma (D-094): en inglés los textos se traducen con content/espacios/<slug>/i18n/en.json
 * (y el diccionario común); los ids (zonas de cada etapa, ambientes, zona de cada paso) quedan como están.
 */
export async function espacioPorSlug(slug: string, lang: Lang = 'es'): Promise<Espacio | undefined> {
  const e = (await espacios()).find((x) => x.slug === slug);
  if (!e || lang === 'es') return e;
  const tabla = await readFile(path.join(DIR, slug, 'i18n', `${lang}.json`), 'utf8').then(
    (t) => JSON.parse(t) as Record<string, string>,
    () => ({}),
  );
  const { plano, ...lugar } = e;
  const t = translateDeep(lugar, tabla);
  return {
    ...t,
    slug,
    whatsapp: e.whatsapp,
    plano,
    medios: e.medios,
    logo: e.logo,
    etapas: t.etapas.map((x, i) => ({ ...x, id: e.etapas[i]!.id, zonas: e.etapas[i]!.zonas, zona: e.etapas[i]!.zona })),
    zonas: t.zonas.map((x, i) => ({ ...x, id: e.zonas[i]!.id, ambientes: e.zonas[i]!.ambientes, padre: e.zonas[i]!.padre })),
    dia: t.dia.map((x, i) => ({ ...x, zona: e.dia[i]!.zona })),
  };
}
