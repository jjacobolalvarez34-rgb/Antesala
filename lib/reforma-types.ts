/**
 * Tipos de una reforma (2026-12-19, docs/ZAVALIA.md): se pueden importar desde el cliente.
 * Todo en centímetros, con el eje y del plano hacia abajo (como la imagen).
 */

export interface ParedReforma {
  x: number;
  y: number;
  w: number;
  h: number;
  /** alto en cm si no es una pared entera (la baranda del balcón) */
  alto?: number;
  /** ladrillo a la vista (los muros de afuera de la facultad) */
  ladrillo?: boolean;
}

export interface Segmento {
  a: [number, number];
  b: [number, number];
}

export interface VentanaReforma extends Segmento {
  /** puerta ventana: vidrio de piso a techo */
  piso?: boolean;
  /** el antepecho y el dintel van de ladrillo, como el muro */
  ladrillo?: boolean;
}

/** Un volumen de un edificio cerrado, en cm. */
export interface BloqueReforma {
  x: number;
  y: number;
  w: number;
  h: number;
  pisos: number;
}

export interface MamparaReforma extends Segmento {
  /** el largo se estimó con las fotos */
  estimado?: boolean;
}

/** Uso de un ambiente (colegio y otros lugares de /e): decide qué se dibuja en la maqueta. Zavalía no lo usa. */
export type TipoAmbiente =
  | 'aula'
  | 'preescolar'
  | 'comedor'
  | 'biblioteca'
  | 'laboratorio'
  | 'computo'
  | 'recepcion'
  | 'lockers'
  | 'circulacion'
  | 'microfutbol'
  | 'voleibol'
  | 'patio'
  | 'huerta'
  // la universidad (docs/UNIVERSIDAD.md)
  | 'campus'
  | 'prado'
  | 'edificio'
  | 'neuro'
  | 'entrevista'
  | 'observacion'
  | 'espera'
  | 'consultorio'
  | 'grupo';

export interface AmbienteReforma {
  id: string;
  tipo?: TipoAmbiente;
  /** tiene techo liviano sobre columnas (coliseo, pasillo cubierto) */
  cubierta?: boolean;
  /** muro del tablero (norte, sur, este, oeste): hacia allá miran los pupitres */
  frente?: 'n' | 's' | 'e' | 'o';
  /** un edificio cerrado (tipo «edificio»): sus volúmenes y de qué es la fachada */
  bloques?: BloqueReforma[];
  estilo?: 'ladrillo' | 'concreto';
  /** sin nombre: solo piso (el plano no lo nombra) */
  nombre?: string;
  /** tal como están en el plano, p. ej. "9,10 x 4,10" */
  medidas?: string;
  puntos: [number, number][];
}

export interface PlanoReforma {
  /** alto de los muros en cm (sin él, 260 como Zavalía) */
  alto?: number;
  /** árboles (centro en cm y, si se quiere, su tamaño: 1 es un arrayán), para lugares con exteriores */
  arboles?: ([number, number] | [number, number, number])[];
  /** un campus: caminos (línea quebrada), plazas (rectángulo o círculo), espejos de agua y bancas */
  senderos?: { ancho: number; puntos: [number, number][] }[];
  plazas?: ({ x: number; y: number; w: number; h: number } | { x: number; y: number; r: number })[];
  agua?: { x: number; y: number; w: number; h: number }[];
  bancas?: { x: number; y: number; horizontal?: boolean }[];
  imagen: {
    src: string;
    ancho: number;
    alto: number;
    x0: number;
    y0: number;
    pxPorMetroX: number;
    pxPorMetroY: number;
  };
  paredes: ParedReforma[];
  ventanas: VentanaReforma[];
  mamparas: MamparaReforma[];
  ambientes: AmbienteReforma[];
}

export interface FotoReforma {
  id: string;
  ambiente: string;
  alt: string;
  /** /demo/<slug>/<id>.webp */
  src: string;
  /** miniatura de 480 */
  thumb: string;
  noPortada?: boolean;
  /** nota interna (qué falta confirmar con el cliente); a propósito no se muestra en la página */
  porConfirmar?: string;
}

export interface ParReforma {
  id: string;
  ambiente: string;
  titulo: string;
  antes: string;
  despues: string;
  /** la foto del después (para no repetirla en la galería) */
  despuesId: string;
}

export interface Reforma {
  slug: string;
  clave: string;
  titulo: string;
  subtitulo: string;
  whatsappUrl: string;
  /** para armar otros mensajes (el de «Quiero reformar» con lo que escoge el visitante) */
  whatsapp: { numero: string; texto: string };
  plano: PlanoReforma;
  fotos: FotoReforma[];
  pares: ParReforma[];
}
