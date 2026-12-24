import type { AmbienteReforma, PlanoReforma } from '@/lib/reforma-types';

/**
 * Lo propio de un campus en la maqueta (2026-12-24, docs/UNIVERSIDAD.md): los edificios cerrados por volúmenes con su
 * fachada, y el suelo (pasto, caminos, plazas) pintado una vez en un canvas. Los colores del suelo y las medidas de la
 * fachada son los mismos que usa Blender para las fotos (pipeline/realista/lugar_acabados.py): regla 9.
 */

/** alto de un piso, en metros */
export const PISO_M = 3.5;

/** Hasta dónde sube un ambiente: los edificios cerrados pasan del alto de los muros. */
export function altoAmbiente(a: AmbienteReforma, alto: number) {
  return Math.max(alto, ...(a.bloques ?? []).map((b) => b.pisos * PISO_M + 1));
}

export type ColorFachada = 'ladrillo' | 'ladrilloOscuro' | 'concreto' | 'ventana' | 'hoja';

export interface PiezaFachada {
  /** centro y tamaño en cm del plano; alturas en metros */
  x: number;
  y: number;
  w: number;
  d: number;
  z0: number;
  z1: number;
  c: ColorFachada;
}

/**
 * Un edificio: por cada volumen, un cuerpo de vidrio oscuro metido 35 cm, placas de concreto en cada piso y machones de
 * ladrillo a ritmo parejo (en la biblioteca, aletas de concreto). El último piso remata con antepecho y una terraza con matas.
 */
export function fachada(a: AmbienteReforma): PiezaFachada[] {
  const o: PiezaFachada[] = [];
  const claro = a.estilo === 'concreto';
  const cuerpo: ColorFachada = claro ? 'concreto' : 'ladrillo';
  (a.bloques ?? []).forEach((b, n) => {
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const alto = b.pisos * PISO_M;
    // el vidrio, metido, para que los machones den sombra
    o.push({ x: cx, y: cy, w: b.w - 70, d: b.h - 70, z0: 0, z1: alto - 0.2, c: 'ventana' });
    // un zócalo
    o.push({ x: cx, y: cy, w: b.w + 10, d: b.h + 10, z0: 0, z1: 0.35, c: claro ? 'concreto' : 'ladrilloOscuro' });
    for (let p = 1; p <= b.pisos; p++) {
      const z = p * PISO_M;
      // la placa y, encima, el antepecho de la ventana del piso siguiente
      o.push({ x: cx, y: cy, w: b.w, d: b.h, z0: z - 0.3, z1: z, c: 'concreto' });
      if (p < b.pisos) o.push({ x: cx, y: cy, w: b.w - 10, d: b.h - 10, z0: z, z1: z + (claro ? 0.25 : 0.85), c: cuerpo });
    }
    // los machones: más anchos en las esquinas; las aletas de la biblioteca son delgadas y seguidas
    const paso = claro ? 150 : 340;
    const ancho = claro ? 28 : 110;
    const fondo = claro ? 55 : 40;
    const lado = (largo: number) => {
      const k = Math.max(1, Math.round((largo - ancho) / paso));
      return Array.from({ length: k + 1 }, (_, i) => -largo / 2 + ancho / 2 + ((largo - ancho) * i) / k);
    };
    for (const u of lado(b.w)) for (const s of [-1, 1]) o.push({ x: cx + u, y: cy + s * (b.h / 2 - fondo / 2), w: ancho, d: fondo, z0: 0, z1: alto - 0.15, c: cuerpo });
    for (const u of lado(b.h)) for (const s of [-1, 1]) o.push({ x: cx + s * (b.w / 2 - fondo / 2), y: cy + u, w: fondo, d: ancho, z0: 0, z1: alto - 0.15, c: cuerpo });
    // el antepecho de la terraza
    for (const s of [-1, 1]) {
      o.push({ x: cx, y: cy + s * (b.h / 2 - 12), w: b.w, d: 24, z0: alto, z1: alto + 0.9, c: cuerpo });
      o.push({ x: cx + s * (b.w / 2 - 12), y: cy, w: 24, d: b.h, z0: alto, z1: alto + 0.9, c: cuerpo });
    }
    // terraza: jardineras en los volúmenes bajos, el cuarto de máquinas en el más alto
    if (n > 0)
      for (const s of [-1, 1]) {
        o.push({ x: cx + s * b.w * 0.22, y: cy, w: b.w * 0.32, d: Math.min(260, b.h * 0.4), z0: alto, z1: alto + 0.45, c: 'concreto' });
        o.push({ x: cx + s * b.w * 0.22, y: cy, w: b.w * 0.32 - 30, d: Math.min(230, b.h * 0.4 - 30), z0: alto + 0.45, z1: alto + 0.95, c: 'hoja' });
      }
    else o.push({ x: cx - b.w * 0.2, y: cy, w: b.w * 0.24, d: b.h * 0.42, z0: alto, z1: alto + 1.9, c: 'concreto' });
  });
  return o;
}

/** Los colores del suelo del campus: también los lee lugar_acabados.py (mismos valores). */
export const SUELO = { pasto: '#6F9256', camino: '#D8CBB2', junta: '#BFB094', plaza: '#C98F6B' };

/** El suelo de un campus (o de un pedazo, el prado): pasto con caminos y plazas; el dibujo sigue de un pedazo al otro. */
export function pintarSuelo(plano: PlanoReforma, a: AmbienteReforma, pasto: HTMLCanvasElement, maximo: number) {
  const xs = a.puntos.map((p) => p[0]);
  const ys = a.puntos.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const w = Math.max(...xs) - x0;
  const h = Math.max(...ys) - y0;
  // px por cm
  const k = Math.min(0.32, maximo / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const g = c.getContext('2d')!;
  g.scale(k, k);
  g.translate(-x0, -y0);
  // el pasto, a la escala del mundo (un cuadro cada 9 m), para que no se corte entre pedazos
  const p = g.createPattern(pasto, 'repeat')!;
  p.setTransform(new DOMMatrix().scale(900 / pasto.width));
  g.fillStyle = p;
  g.fillRect(x0, y0, w, h);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const linea = (s: { puntos: [number, number][] }, ancho: number, color: string) => {
    g.strokeStyle = color;
    g.lineWidth = ancho;
    g.beginPath();
    s.puntos.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  const plaza = (q: NonNullable<PlanoReforma['plazas']>[number], borde: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    if ('r' in q) g.arc(q.x, q.y, q.r + borde, 0, Math.PI * 2);
    else g.rect(q.x - borde, q.y - borde, q.w + borde * 2, q.h + borde * 2);
    g.fill();
  };
  // primero todos los bordes y luego todos los caminos, para que los cruces queden limpios
  for (const s of plano.senderos ?? []) linea(s, s.ancho + 40, SUELO.junta);
  for (const q of plano.plazas ?? []) plaza(q, 20, SUELO.junta);
  for (const s of plano.senderos ?? []) linea(s, s.ancho, SUELO.camino);
  for (const q of plano.plazas ?? []) {
    plaza(q, 0, SUELO.plaza);
    if (!('r' in q)) continue;
    // anillos en la plaza redonda
    g.strokeStyle = SUELO.camino;
    g.lineWidth = 22;
    for (const f of [0.38, 0.72]) {
      g.beginPath();
      g.arc(q.x, q.y, q.r * f, 0, Math.PI * 2);
      g.stroke();
    }
  }
  return c;
}
