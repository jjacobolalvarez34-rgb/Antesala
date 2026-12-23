import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import { z } from 'zod';

import { facadesOf, windowsOn } from './building';
import { translateDeep, type Lang } from './i18n';
import { parsePlan, polygonAreaM2, polygonLabelPoint } from './plan';
import type { Hotel, HotelTokens, PlanGeometry } from './types';

/**
 * Loader de contenido por hotel: content/hotels/<slug>/.
 * Valida con zod y comprueba la integridad referencial. Cualquier error hace
 * fallar el build (las páginas se generan estáticamente desde aquí).
 */

const CONTENT_DIR = path.join(process.cwd(), 'content', 'hotels');
const AREA_TOLERANCE = 0.15;

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'id en minúsculas, números y guiones');
const relPath = z
  .string()
  .regex(/^(?!\/)(?!.*\.\.)[\w\-./]+$/, 'ruta relativa a la carpeta del hotel, sin ".."');
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'color hexadecimal #RRGGBB');

const panoHotspot = z.object({
  id,
  yaw: z.number(),
  pitch: z.number(),
  label: z.string().min(1),
  target: id.optional(),
});

const media = z.object({
  id,
  kind: z.enum(['photo', 'pano360', 'splat', 'video', 'glb']),
  src: relPath,
  preview: relPath.optional(),
  alt: z.string().min(3, 'todo medio necesita un alt descriptivo'),
  fidelity: z.enum(['exacta', 'ilustrativa']),
  capturedAt: z.iso.datetime().optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  hotspots: z.array(panoHotspot).optional(),
  yaw: z.number().optional(),
  eye: z.tuple([z.number(), z.number()]).optional(),
  tier: z.enum(['premium']).optional(),
});

const space = z.object({
  id,
  name: z.string().min(1),
  type: z.enum(['dormitorio', 'bano', 'sala', 'cocina', 'comedor', 'balcon', 'terraza', 'estudio', 'vestier', 'otro']),
  abierto: z.boolean().optional(),
  areaM2: z.number().positive().optional(),
  description: z.string().optional(),
  features: z.array(z.string()),
  media: z.array(media),
});

const unit = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  /** cómo se le dice en un glamping: domo, carpa, cabaña (si falta, "habitación") */
  noun: z.string().optional(),
  categoryId: id,
  levelId: id,
  capacity: z.number().int().positive(),
  beds: z.string().min(1),
  areaM2: z.number().positive(),
  basePriceCOP: z.number().int().nonnegative().optional(),
  viewPremiumCOP: z.number().int().nonnegative().optional(),
  view: z.string().optional(),
  plan: relPath.regex(/^plans\/.+\.svg$/, 'el plano va en plans/*.svg'),
  realista: relPath.regex(/\.glb$/, 'la maqueta realista es un .glb').optional(),
  exterior: z
    .array(
      z.object({
        facade: z.number().int().nonnegative(),
        windows: z.array(z.number().int().nonnegative()).min(1),
      }),
    )
    .optional(),
  cabin: z.object({ style: z.enum(['madera', 'vidrio', 'piedra', 'clara']), roof: z.enum(['dos-aguas', 'plano', 'domo']) }).optional(),
  spaces: z.array(space).min(1),
  featured: z.boolean().optional(),
  occupied: z.boolean().optional(),
});

const hotelSchema = z.object({
  slug: id,
  name: z.string().min(1),
  city: z.string().min(1),
  neighborhood: z.string().optional(),
  intro: z.string().optional(),
  locale: z.enum(['es', 'en']),
  contact: z.object({
    whatsapp: z.string().regex(/^\d{10,15}$/, 'WhatsApp en formato internacional, solo dígitos'),
    /** plantilla del motor de reservas: URL absoluta o ruta del sitio, con {unidad}, {llegada}… (docs/MOTOR.md) */
    bookingUrl: z
      .string()
      .refine((v) => v.startsWith('/') || URL.canParse(v.replace(/[{}]/g, '')), 'el motor de reservas debe ser una URL o una ruta que empiece por /')
      .optional(),
  }),
  site: z.object({
    kind: z.enum(['edificio', 'terreno']),
    /** false: sin el modo libre (3D); el recorrido es solo el guiado (glamping de domos, D-101) */
    libre: z.boolean().optional(),
    building: z
      .object({
        footprint: z.array(z.tuple([z.number(), z.number()])).min(3),
        floors: z.number().int().positive(),
        floorHeightM: z.number().positive(),
        style: z
          .object({
            cladding: z.enum(['ladrillo', 'estuco', 'concreto']),
            ground: z.enum(['lobby', 'residencial']).optional(),
            roof: z.enum(['terraza', 'plana']).optional(),
            groundBays: z.array(z.enum(['garaje', 'local', 'puerta'])).optional(),
            windows: z.enum(['vano', 'muro-cortina']).optional(),
          })
          .optional(),
        topSetback: z.boolean().optional(),
        realista: relPath.regex(/\.glb$/).optional(),
      })
      .optional(),
    exterior: z.array(media),
    context: relPath.regex(/\.json$/, 'el contexto es un .json').optional(),
    cover: z
      .array(
        z.object({
          id,
          label: z.string().min(1),
          detail: z.string().optional(),
          x: z.number().min(0).max(1),
          y: z.number().min(0).max(1),
          night: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }).optional(),
          to: z.union([z.object({ level: id }), z.object({ unit: id }), z.object({ explorar: z.literal(true) })]),
          clip: z.object({ sm: z.string().min(1), lg: z.string().min(1).optional(), poster: z.string().min(1).optional() }).optional(),
        }),
      )
      .optional(),
    pois: z.array(
      z.object({
        id,
        name: z.string().min(1),
        levelId: id.optional(),
        description: z.string().optional(),
        position: z.tuple([z.number(), z.number(), z.number()]),
        media: z.array(media),
        viewpoints: z
          .array(z.object({ id, name: z.string().min(1), position: z.tuple([z.number(), z.number(), z.number()]), yaw: z.number() }))
          .optional(),
      }),
    ),
  }),
  levels: z
    .array(
      z.object({
        id,
        name: z.string().min(1),
        kind: z.enum(['piso', 'zona']),
        order: z.number(),
        plan: relPath.regex(/^plans\/.+\.svg$/, 'el plano va en plans/*.svg').optional(),
        realista: relPath.regex(/\.glb$/).optional(),
      }),
    )
    .min(1),
  categories: z
    .array(
      z.object({
        id,
        name: z.string(),
        tagline: z.string(),
        highlights: z.array(z.string()),
        /** cómo se siente, en una frase ("Para despertar con los cerros"): la entrada habla de eso, no de metros */
        feeling: z.string().optional(),
        /** para quién es ("Parejas y estadías largas") */
        idealFor: z.string().optional(),
      }),
    )
    .min(1),
  units: z.array(unit),
  isDemo: z.boolean(),
  demoNote: z.string().min(1).optional(),
  offer: z.enum(['noche', 'mes', 'venta']).optional(),
  unitNoun: z.object({ one: z.string(), many: z.string() }).optional(),
  /** la portada del lugar vive en otra ruta (Cénit: /p/cenit); /h/<slug> lleva allá */
  home: z.string().regex(/^\/[a-z0-9/-]+$/).optional(),
  info: z
    .object({
      address: z.string().optional(),
      nearby: z.array(z.object({ name: z.string().min(1), time: z.string().min(1) })).optional(),
      checkIn: z.string().optional(),
      checkOut: z.string().optional(),
      amenities: z.array(z.string().min(1)).optional(),
      policies: z.array(z.string().min(1)).optional(),
      faq: z.array(z.object({ q: z.string().min(1), a: z.string().min(1) })).optional(),
      direct: z.array(z.string().min(1)).max(4).optional(),
    })
    .optional(),
}) satisfies z.ZodType<Hotel>;

const tokensSchema = z.object({
  brand: z.object({ name: z.string(), logo: relPath.optional(), tagline: z.string() }),
  color: z.object({ accent: hex, accentOnDark: hex.optional(), base: hex, stone: hex.optional(), ink: hex }),
  font: z.object({ display: z.enum(['Instrument Serif', 'Italiana']), text: z.enum(['Inter', 'Manrope']) }),
  voice: z.string(),
  look: z
    .object({
      corners: z.enum(['rectas', 'suaves', 'redondas']).optional(),
      hero: z.enum(['abajo', 'centro']).optional(),
      title: z.enum(['normal', 'mayusculas']).optional(),
      theme: z.enum(['claro', 'noche', 'bruma', 'atardecer']).optional(),
    })
    .optional(),
}) satisfies z.ZodType<HotelTokens>;

export interface HotelBundle {
  hotel: Hotel;
  tokens: HotelTokens;
  /** geometría parseada por ruta de plano (unit.plan) */
  plans: Record<string, PlanGeometry>;
}

function fail(slug: string, problems: string[]): never {
  throw new Error(`Contenido inválido en content/hotels/${slug}:\n  - ${problems.join('\n  - ')}`);
}

function formatZod(file: string, error: z.ZodError): string[] {
  return error.issues.map((i) => `${file} → ${i.path.join('.') || '(raíz)'}: ${i.message}`);
}

async function readJson(file: string): Promise<unknown> {
  return JSON.parse(await readFile(file, 'utf8'));
}

async function exists(file: string): Promise<boolean> {
  try {
    await readFile(file);
    return true;
  } catch {
    return false;
  }
}

/** Lo que una unidad copia puede cambiar de su tipo; el resto (plano, espacios, fotos) se hereda. */
// `plan` y `realista`: una variante del mismo tipo (p. ej. el estudio entre medianeras, sin las
// ventanas del costado que sí tiene el de esquina). Debe tener los mismos espacios.
const COPY_KEYS = ['id', 'name', 'levelId', 'exterior', 'view', 'viewPremiumCOP', 'basePriceCOP', 'featured', 'occupied', 'plan', 'realista'] as const;

/**
 * Unidades tipo (D-047): `{ "sameAs": "201", "id": "202", ... }` hereda todo de la
 * unidad 201 y solo cambia número, piso, ventanas, vista y precio (y, si hace falta, una
 * variante del plano con los mismos espacios). Así un hotel
 * con 40 habitaciones iguales describe una y lista las demás.
 */
function expandCopies(raw: unknown, problems: string[]): unknown {
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { units?: unknown }).units)) return raw;
  const units = (raw as { units: Record<string, unknown>[] }).units;
  const templates = new Map(units.filter((u) => !('sameAs' in u)).map((u) => [u.id as string, u]));
  return {
    ...raw,
    units: units.map((u) => {
      if (!('sameAs' in u)) return u;
      const template = templates.get(String(u.sameAs));
      if (!template) {
        problems.push(`unidad "${String(u.id)}" → sameAs "${String(u.sameAs)}" no es una unidad completa`);
        return u;
      }
      const extra = Object.keys(u).filter((k) => k !== 'sameAs' && !(COPY_KEYS as readonly string[]).includes(k));
      if (extra.length) problems.push(`unidad "${String(u.id)}" (copia) no puede cambiar: ${extra.join(', ')}`);
      const copy: Record<string, unknown> = {
        ...template,
        exterior: undefined,
        view: undefined,
        viewPremiumCOP: undefined,
        featured: undefined,
        occupied: undefined,
      };
      for (const k of COPY_KEYS) if (k in u) copy[k] = u[k];
      return structuredClone(copy);
    }),
  };
}

async function loadBundle(slug: string): Promise<HotelBundle> {
  const dir = path.join(CONTENT_DIR, slug);

  const copyProblems: string[] = [];
  const hotelRaw = expandCopies(await readJson(path.join(dir, 'hotel.json')), copyProblems);
  if (copyProblems.length) fail(slug, copyProblems);
  const hotelParsed = hotelSchema.safeParse(hotelRaw);
  const tokensParsed = tokensSchema.safeParse(await readJson(path.join(dir, 'tokens.json')));
  const problems: string[] = [];
  if (!hotelParsed.success) problems.push(...formatZod('hotel.json', hotelParsed.error));
  if (!tokensParsed.success) problems.push(...formatZod('tokens.json', tokensParsed.error));
  if (!hotelParsed.success || !tokensParsed.success) fail(slug, problems);

  const hotel = hotelParsed.data;
  const tokens = tokensParsed.data;

  if (hotel.slug !== slug) problems.push(`hotel.json → slug "${hotel.slug}" no coincide con la carpeta "${slug}"`);

  const levelIds = new Set(hotel.levels.map((l) => l.id));
  const categoryIds = new Set(hotel.categories.map((c) => c.id));
  const unitIds = new Set<string>();
  const mediaSrcs = new Set<string>();

  const collect = (list: { src: string; preview?: string }[]) => {
    for (const m of list) {
      mediaSrcs.add(m.src);
      if (m.preview) mediaSrcs.add(m.preview);
    }
  };
  collect(hotel.site.exterior);

  for (const poi of hotel.site.pois) {
    if (poi.levelId && !levelIds.has(poi.levelId)) problems.push(`zona común "${poi.id}" → levelId "${poi.levelId}" no existe`);
    collect(poi.media);
  }

  const plans: Record<string, PlanGeometry> = {};
  const building = hotel.site.building;
  const facades = building ? facadesOf(building) : [];
  /** "piso|fachada|ventana" → unidad, para detectar ventanas compartidas */
  const taken = new Map<string, string>();

  for (const u of hotel.units) {
    if (unitIds.has(u.id)) problems.push(`unidad "${u.id}" repetida`);
    unitIds.add(u.id);
    if (!levelIds.has(u.levelId)) problems.push(`unidad "${u.id}" → levelId "${u.levelId}" no existe`);
    if (!categoryIds.has(u.categoryId)) problems.push(`unidad "${u.id}" → categoryId "${u.categoryId}" no existe`);

    const order = hotel.levels.find((l) => l.id === u.levelId)?.order;
    for (const ext of u.exterior ?? []) {
      const facade = facades[ext.facade];
      if (!building || !facade || order === undefined) {
        problems.push(`unidad "${u.id}" → exterior: la fachada ${ext.facade} no existe`);
        continue;
      }
      const count = windowsOn(building, facade.index, order);
      for (const w of ext.windows) {
        if (w >= count) {
          problems.push(`unidad "${u.id}" → exterior: ${facade.label} tiene ${count} ventanas en ese piso (índice ${w} no existe)`);
        }
        const key = `${u.levelId}|${ext.facade}|${w}`;
        const other = taken.get(key);
        if (other) problems.push(`unidad "${u.id}" → la ventana ${w} de ${facade.label} ya es de la unidad "${other}"`);
        taken.set(key, u.id);
      }
    }

    let geometry = plans[u.plan];
    if (!geometry) {
      try {
        geometry = parsePlan(await readFile(path.join(dir, u.plan), 'utf8'), u.plan);
        plans[u.plan] = geometry;
      } catch (e) {
        problems.push(`unidad "${u.id}" → ${e instanceof Error ? e.message : String(e)}`);
        continue;
      }
    }

    const polygonIds = new Map(geometry.spaces.map((s) => [s.id, s]));
    const spaceIds = new Set<string>();
    for (const s of u.spaces) {
      if (spaceIds.has(s.id)) problems.push(`unidad "${u.id}" → espacio "${s.id}" repetido`);
      spaceIds.add(s.id);
      const polygon = polygonIds.get(s.id);
      if (!polygon) {
        problems.push(`unidad "${u.id}" → el espacio "${s.id}" no tiene polígono en ${u.plan}`);
      } else if (s.areaM2) {
        const real = polygonAreaM2(polygon.points);
        if (Math.abs(real - s.areaM2) / real > AREA_TOLERANCE) {
          problems.push(
            `unidad "${u.id}" → espacio "${s.id}" declara ${s.areaM2} m² pero el polígono mide ${real.toFixed(1)} m²`,
          );
        }
      }
      for (const m of s.media) {
        for (const h of m.hotspots ?? []) {
          if (h.target && !u.spaces.some((x) => x.id === h.target)) {
            problems.push(`unidad "${u.id}" → hotspot "${h.id}" apunta a un espacio inexistente "${h.target}"`);
          }
        }
      }
      collect(s.media);
    }
    if (u.realista) mediaSrcs.add(u.realista);
    // Coherencia fachada ↔ plano (regla 9 de CLAUDE.md): las ventanas que la fachada le marca a
    // la unidad (exterior) tienen que ser las aberturas del plano hacia afuera: ventanas y
    // puertas a balcón o terraza. Un huésped que cuenta ventanas afuera y adentro no puede
    // encontrar una diferencia.
    if (u.exterior?.length) {
      const bays = u.exterior.reduce((n, e) => n + e.windows.length, 0);
      const outdoor = u.spaces
        .filter((s) => s.type === 'balcon' || s.type === 'terraza')
        .flatMap((s) => (polygonIds.get(s.id) ? [polygonIds.get(s.id)!.points] : []));
      const nearOutdoor = (o: { x: number; y: number; width: number; height: number }) =>
        outdoor.some((pts) => {
          const xs = pts.map((p) => p[0]);
          const ys = pts.map((p) => p[1]);
          const cx = o.x + o.width / 2;
          const cy = o.y + o.height / 2;
          return cx >= Math.min(...xs) - 30 && cx <= Math.max(...xs) + 30 && cy >= Math.min(...ys) - 30 && cy <= Math.max(...ys) + 30;
        });
      const openings = geometry.openings.filter((o) => o.type === 'window' || nearOutdoor(o)).length;
      if (openings !== bays) {
        problems.push(
          `unidad "${u.id}" → la fachada le marca ${bays} ventanas (exterior) pero ${u.plan} tiene ${openings} aberturas hacia afuera (ventanas y puertas a balcón o terraza)`,
        );
      }
    }
    for (const pid of polygonIds.keys()) {
      if (!spaceIds.has(pid)) problems.push(`unidad "${u.id}" → ${u.plan} tiene el polígono "${pid}" sin espacio en hotel.json`);
    }
  }

  // plantas de piso: cada unidad del piso necesita su polígono (id = id de la unidad)
  for (const level of hotel.levels) {
    if (!level.plan) continue;
    let geometry = plans[level.plan];
    if (!geometry) {
      try {
        geometry = parsePlan(await readFile(path.join(dir, level.plan), 'utf8'), level.plan);
        plans[level.plan] = geometry;
      } catch (e) {
        problems.push(`piso "${level.id}" → ${e instanceof Error ? e.message : String(e)}`);
        continue;
      }
    }
    const ids = new Set(geometry.spaces.map((s) => s.id));
    for (const u of hotel.units.filter((x) => x.levelId === level.id)) {
      if (!ids.has(u.id)) problems.push(`piso "${level.id}" → ${level.plan} no tiene el polígono de la unidad "${u.id}"`);
      // refugio en el mapa del terreno (D-083): el rectángulo del mapa mide lo mismo que su plano (regla 9)
      const own = plans[u.plan];
      const poly = geometry.spaces.find((s) => s.id === u.id);
      if (u.cabin && own && poly) {
        const xs = poly.points.map((p) => p[0]);
        const ys = poly.points.map((p) => p[1]);
        const w = Math.max(...xs) - Math.min(...xs);
        const h = Math.max(...ys) - Math.min(...ys);
        if (Math.abs(w - own.width) > 5 || Math.abs(h - own.height) > 5) {
          problems.push(`unidad "${u.id}" → en ${level.plan} mide ${w}×${h} cm pero su plano mide ${own.width}×${own.height} cm`);
        }
      }
    }
  }

  // puntos de la portada (bloque 9): destino que exista y clips locales presentes
  for (const pt of hotel.site.cover ?? []) {
    if ('level' in pt.to && !levelIds.has(pt.to.level)) problems.push(`portada "${pt.id}" → el piso "${pt.to.level}" no existe`);
    if ('unit' in pt.to && !unitIds.has(pt.to.unit)) problems.push(`portada "${pt.id}" → la unidad "${pt.to.unit}" no existe`);
    for (const src of [pt.clip?.sm, pt.clip?.lg, pt.clip?.poster]) {
      if (src && !src.startsWith('/') && !/^https?:/.test(src)) mediaSrcs.add(src);
    }
  }
  if (hotel.site.cover?.length && !hotel.site.exterior.some((m) => m.kind === 'photo')) {
    problems.push('portada → hay puntos pero no hay foto exterior (exterior[0] con kind "photo")');
  }

  if (hotel.site.building?.realista) mediaSrcs.add(hotel.site.building.realista);
  for (const l of hotel.levels) if (l.realista) mediaSrcs.add(l.realista);
  if (tokens.brand.logo) mediaSrcs.add(tokens.brand.logo);
  for (const src of mediaSrcs) {
    if (!(await exists(path.join(dir, src)))) problems.push(`falta el archivo de medio: ${src}`);
  }

  if (problems.length) fail(slug, problems);
  hotspotsDesdeElPlano(hotel, plans);
  return { hotel, tokens, plans };
}

/**
 * Botones de espacio en espacio en los 360° que no los traen (Jacobo, 2026-12-10: "que estén en todos").
 * Niebla Alta los trae en hotel.json; Frailejón y Cénit no. Se calculan del plano igual que en
 * pipeline/panos.mjs: rumbo = atan2(dz, dx) desde donde está la cámara (`eye` si el render lo dejó, si no
 * el centro del espacio) hasta el centro de cada otro espacio de la unidad.
 */
function hotspotsDesdeElPlano(hotel: Hotel, plans: Record<string, PlanGeometry>) {
  for (const u of hotel.units) {
    if (!('spaces' in u) || !u.spaces) continue;
    const geo = plans[u.plan];
    if (!geo) continue;
    const centro = new Map(geo.spaces.map((s) => [s.id, polygonLabelPoint(s.points)]));
    for (const s of u.spaces) {
      for (const m of s.media) {
        if (m.kind !== 'pano360' || m.hotspots?.length) continue;
        // eye: metros desde el centro del plano → centímetros del SVG
        const aqui = m.eye ? ([m.eye[0] * 100 + geo.width / 2, m.eye[1] * 100 + geo.height / 2] as [number, number]) : centro.get(s.id);
        if (!aqui) continue;
        m.hotspots = u.spaces.flatMap((o) => {
          const c = o.id !== s.id ? centro.get(o.id) : undefined;
          return c ? [{ id: `a-${o.id}`, yaw: Math.atan2(c[1] - aqui[1], c[0] - aqui[0]), pitch: -0.12, label: o.name, target: o.id }] : [];
        });
      }
    }
  }
}

/** Todas las carpetas de content/hotels: hoteles y otros lugares, como los salones (salon.json). */
export const listPlaceSlugs = cache(async (): Promise<string[]> => {
  const entries = await readdir(CONTENT_DIR, { withFileTypes: true });
  return entries.filter((e) => e.isDirectory()).map((e) => e.name);
});

/** Slugs de los hoteles: las carpetas de content/hotels que tienen hotel.json. */
export const listHotelSlugs = cache(async (): Promise<string[]> => {
  const all = await listPlaceSlugs();
  const ok = await Promise.all(all.map((s) => readFile(path.join(CONTENT_DIR, s, 'hotel.json')).then(() => true, () => false)));
  return all.filter((_, i) => ok[i]);
});

/** Tabla de traducción del hotel (`content/hotels/<slug>/i18n/<lang>.json`), o vacía. */
const getTranslations = cache(async (slug: string, lang: Lang): Promise<Record<string, string>> => {
  try {
    return JSON.parse(await readFile(path.join(CONTENT_DIR, slug, 'i18n', `${lang}.json`), 'utf8')) as Record<string, string>;
  } catch {
    return {};
  }
});

/**
 * Carga y valida un hotel. Devuelve null si la carpeta no existe. En otro idioma, sus textos se
 * traducen al cargar (D-094): con la tabla del hotel y las reglas comunes; lo que no está, en español.
 */
export const getHotelBundle = cache(async (slug: string, lang: Lang = 'es'): Promise<HotelBundle | null> => {
  const slugs = await listHotelSlugs();
  if (!slugs.includes(slug)) return null;
  const bundle = await loadBundle(slug);
  if (lang === 'es') return bundle;
  return translateDeep(bundle, await getTranslations(slug, lang));
});
