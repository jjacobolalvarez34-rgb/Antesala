/**
 * Modelo de datos del visor. Fuente: docs/ARQUITECTURA.md §4.
 * Este esquema será el de Supabase en la Fase 1; cualquier cambio se refleja en el doc.
 */

export type MediaKind = 'photo' | 'pano360' | 'splat' | 'video' | 'glb';

export type Fidelity = 'exacta' | 'ilustrativa';

export interface PanoHotspot {
  id: string;
  yaw: number;
  pitch: number;
  label: string;
  /** id de espacio destino */
  target?: string;
}

export interface Media {
  id: string;
  kind: MediaKind;
  /** ruta relativa a la carpeta del hotel; lib/media.ts la resuelve */
  src: string;
  /** versión liviana o miniatura */
  preview?: string;
  alt: string;
  fidelity: Fidelity;
  /** ISO 8601 */
  capturedAt?: string;
  width?: number;
  height?: number;
  /** solo pano360 */
  hotspots?: PanoHotspot[];
  /** solo pano360: hacia dónde mira la cámara al entrar (radianes, misma convención que los hotspots) */
  yaw?: number;
  /** solo pano360: dónde está parada la cámara, en metros desde el centro del plano ([x, z]); lo escribe el render (amoblar.py) y sirve para apuntar los hotspots calculados */
  eye?: [number, number];
  /** nivel de la demo (D-072): "premium" = solo se ve en el nivel Premium */
  tier?: 'premium';
}

export type SpaceType =
  | 'dormitorio'
  | 'bano'
  | 'sala'
  | 'cocina'
  | 'comedor'
  | 'balcon'
  | 'terraza'
  | 'estudio'
  | 'vestier'
  | 'otro';

export interface Space {
  /** = id del polígono en el SVG del plano */
  id: string;
  name: string;
  type: SpaceType;
  /** sin muro que lo separe (la cama de un estudio o de un domo): no cuenta como «dormitorio aparte» */
  abierto?: boolean;
  areaM2?: number;
  /** texto corto para la ficha del espacio */
  description?: string;
  features: string[];
  media: Media[];
}

export interface Unit {
  /** "502" */
  id: string;
  /** "Suite 502" */
  name: string;
  /** cómo se le dice en un glamping: domo, carpa, cabaña (si falta, "habitación") */
  noun?: string;
  categoryId: string;
  levelId: string;
  capacity: number;
  beds: string;
  areaM2: number;
  /** simulado en la demo */
  basePriceCOP?: number;
  /** extra por vista o piso alto */
  viewPremiumCOP?: number;
  /** qué se ve desde la unidad; justifica el extra por vista */
  view?: string;
  /** "plans/suite-502.svg" */
  plan: string;
  /** maqueta realista horneada en Blender (D-074): "media/realista/402.glb"; las copias la heredan */
  realista?: string;
  /**
   * Ventanas que ocupa la unidad en la fachada del edificio procedural.
   * facade: índice en el orden del visor (0 = principal, luego alrededor).
   * windows: índices de ventana vistos desde afuera, de izquierda a derecha.
   */
  exterior?: { facade: number; windows: number[] }[];
  /**
   * Refugio suelto en un terreno (glamping, D-083): el exterior se levanta desde el plano
   * (mismos muros, ventanas y puertas) con este acabado y este techo. Su lugar sale del
   * polígono con el mismo id en el mapa del terreno.
   */
  cabin?: { style: 'madera' | 'vidrio' | 'piedra' | 'clara'; roof: 'dos-aguas' | 'plano' | 'domo' };
  spaces: Space[];
  featured?: boolean;
  /**
   * Ocupada en las fechas de la demo (simulado, D-054): se puede ver por dentro
   * pero no reservar; de noche su ventana está encendida.
   */
  occupied?: boolean;
}

export interface Category {
  id: string;
  name: string;
  tagline: string;
  highlights: string[];
  /** cómo se siente, en una frase (la entrada habla de eso, no de metros) */
  feeling?: string;
  /** para quién es */
  idealFor?: string;
}

export interface Level {
  id: string;
  name: string;
  kind: 'piso' | 'zona';
  order: number;
  /** planta completa del piso ("plans/piso-4.svg"): polígonos con id de unidad, de zona común o con data-label */
  plan?: string;
  /** planta horneada en Blender (D-074): "media/realista/piso-tipo.glb"; solo en Premium */
  realista?: string;
}

export interface Poi {
  id: string;
  name: string;
  /** nivel donde está la zona común (para el modo lista) */
  levelId?: string;
  description?: string;
  position: [number, number, number];
  media: Media[];
  /** puntos de vista para mirar alrededor en 360° dentro de la escena (en metros, ojo a la altura indicada) */
  viewpoints?: Viewpoint[];
}

export interface Viewpoint {
  id: string;
  name: string;
  position: [number, number, number];
  /** hacia dónde mira al llegar (radianes; misma convención que los hotspots) */
  yaw: number;
}

/** Revestimiento de fachada del edificio procedural. */
export type Cladding = 'ladrillo' | 'estuco' | 'concreto';

export interface Building {
  /** polígono en metros */
  footprint: [number, number][];
  floors: number;
  floorHeightM: number;
  /** acabado del edificio procedural; sin style se usa estuco */
  style?: {
    cladding: Cladding;
    /**
     * Primer piso (D-059): "lobby" = vitrinas y marquesina de hotel (por defecto);
     * "residencial" = hacia la calle garajes con persiana, un local y una puerta
     * pequeña con placa; en los demás lados, ventanas de apartamento.
     */
    ground?: 'lobby' | 'residencial';
    /** cubierta: "terraza" = pérgola de madera (por defecto); "plana" = solo antepecho y baranda */
    roof?: 'terraza' | 'plana';
    /** ventanas: las de siempre (vano en muro) o muro cortina de piso a techo (torre moderna, D-085) */
    windows?: 'vano' | 'muro-cortina';
    /** primer piso residencial módulo por módulo, de izquierda a derecha en la fachada principal */
    groundBays?: ('garaje' | 'local' | 'puerta')[];
  };
  /** el último piso se retranquea con terraza al frente (por defecto sí) */
  topSetback?: boolean;
  /** fachada horneada en Blender, una pieza por piso (D-074): "media/realista/fachada.glb" */
  realista?: string;
}

export interface Site {
  kind: 'edificio' | 'terreno';
  /** false: sin el modo libre (3D); el recorrido es solo el guiado (D-101) */
  libre?: boolean;
  building?: Building;
  /** glb | splat | foto aérea; si está vacío se usa el procedural */
  exterior: Media[];
  pois: Poi[];
  /** contexto real (vecinos y calles) generado con pnpm catastro (D-056): ruta relativa a un JSON */
  context?: string;
  /** puntos tocables sobre la foto de portada (bloque 9, D-060) */
  cover?: CoverPoint[];
}

/**
 * Punto tocable sobre la foto de portada (exterior[0]). x, y en fracción de la
 * imagen (0 a 1, desde arriba a la izquierda). Lleva a un piso, una unidad o al
 * edificio en 3D; con clip, antes pasa un video corto de transición.
 */
export interface CoverPoint {
  id: string;
  label: string;
  detail?: string;
  x: number;
  y: number;
  /** el mismo lugar en la foto de noche (tema noche, D-099): otro encuadre, otra posición */
  night?: { x: number; y: number };
  to: { level: string } | { unit: string } | { explorar: true };
  /**
   * Video de transición (sin sonido). Rutas relativas a la carpeta del hotel o
   * absolutas ("/..." o "https://..."): sm para celular, lg para escritorio.
   */
  clip?: { sm: string; lg?: string; poster?: string };
}

export interface Hotel {
  slug: string;
  name: string;
  city: string;
  /** barrio o zona, opcional */
  neighborhood?: string;
  /** párrafo corto de presentación para la entrada y el modo lista */
  intro?: string;
  locale: 'es' | 'en';
  contact: { whatsapp: string; bookingUrl?: string };
  site: Site;
  levels: Level[];
  categories: Category[];
  units: Unit[];
  /** true → banner "Hotel ficticio · imágenes ilustrativas" */
  isDemo: boolean;
  /** texto del banner de demostración, si no es un hotel ficticio (p. ej. un edificio real) */
  demoNote?: string;
  /**
   * Qué se ofrece (D-057): estadía por noche (hotel, por defecto), arriendo por
   * mes o venta. Cambia el precio, el botón (reservar o agendar visita) y cómo se
   * llama una unidad no disponible.
   */
  offer?: Offer;
  /** cómo se llama cada espacio cuando no es habitación ni apartamento (Cénit: unidad / unidades) */
  unitNoun?: { one: string; many: string };
  /** la portada del lugar vive en otra ruta: /h/<slug> redirige allá (D-111) */
  home?: string;
  /**
   * Lo que necesita la portada para servir de sitio web completo (D-053), para
   * hoteles que no tienen página propia. Todo opcional: lo que falte no se muestra.
   */
  info?: HotelInfo;
}

export type Offer = 'noche' | 'mes' | 'venta';

export interface HotelInfo {
  /** dirección o referencia ("Chapinero Alto, a dos cuadras de la Circunvalar") */
  address?: string;
  /** lugares cercanos y cuánto se tarda ("8 min a pie") */
  nearby?: { name: string; time: string }[];
  /** "3:00 p. m." */
  checkIn?: string;
  checkOut?: string;
  amenities?: string[];
  policies?: string[];
  faq?: { q: string; a: string }[];
  /** beneficios de reservar directo, bajo la consulta de fechas (D-086) */
  direct?: string[];
}

/** Tokens visuales por hotel: content/hotels/<slug>/tokens.json */
export interface HotelTokens {
  brand: { name: string; logo?: string; tagline: string };
  color: {
    /** acento sobre superficies claras (AA con texto blanco encima) */
    accent: string;
    /** variante del acento para superficies oscuras (escena 3D) */
    accentOnDark?: string;
    base: string;
    stone?: string;
    ink: string;
  };
  font: { display: DisplayFont; text: TextFont };
  voice: string;
  /**
   * Identidad de la web del hotel (D-086), además del color: las esquinas de botones y
   * tarjetas, cómo va el texto sobre la portada y si el nombre va en mayúsculas espaciadas.
   */
  look?: {
    corners?: 'rectas' | 'suaves' | 'redondas';
    hero?: 'abajo' | 'centro';
    title?: 'normal' | 'mayusculas';
    /** la portada clara (por defecto) u oscura, con la fachada de noche (D-099); atardecer: página en la
     *  penumbra de la tinta del hotel, con luz baja y bruma que corre sobre la portada (2026-12-10) */
    theme?: 'claro' | 'noche' | 'bruma' | 'atardecer';
  };
}

/** Fuentes registradas en lib/fonts.ts. Para sumar una, se registra allí y aquí. */
export type DisplayFont = 'Instrument Serif' | 'Italiana';
export type TextFont = 'Inter' | 'Manrope';

/** Geometría de un plano SVG ya parseado (centímetros). */
export interface PlanRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlanOpening extends PlanRect {
  type: 'door' | 'window';
}

/** Lado de la planta (norte = arriba del SVG). */
export type PlanSide = 'n' | 's' | 'e' | 'w';

export interface PlanFurniture extends PlanRect {
  item: string;
  /** contra qué lado va el respaldo (data-back); si falta, se deduce de la pared más cercana */
  back?: PlanSide;
}

export interface PlanSpace {
  id: string;
  /** etiqueta opcional (data-label) para polígonos que no son espacios ni unidades */
  label?: string;
  /** acabado del piso (data-finish): madera, piedra, baldosa, alfombra, concreto, deck */
  finish?: string;
  /** puntos [x, y] en cm */
  points: [number, number][];
}

export interface PlanGeometry {
  width: number;
  height: number;
  walls: PlanRect[];
  spaces: PlanSpace[];
  openings: PlanOpening[];
  furniture: PlanFurniture[];
}
