import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import type { AmbienteReforma, PlanoReforma, TipoAmbiente } from '@/lib/reforma-types';

/**
 * Acabados de la maqueta para lugares con `tipo` por ambiente (el colegio de /e, 2026-12-20, docs/COLEGIO.md):
 * muebles por uso, arcos y red de las canchas, arrayanes, cubiertas livianas y las texturas del piso
 * (pasto, cancha, arena). Todo se arma con cajas fusionadas por color: pocas llamadas de dibujo en el celular.
 * Zavalía no trae `tipo`, así que no pasa por aquí.
 */

const S = 0.01; // cm → m

export const COLORES = {
  madera: '#B98D5A',
  maderaOscura: '#7A5A3A',
  metal: '#3B4250',
  tablero: '#2F4A3A',
  blanco: '#EEEBE4',
  pantalla: '#1A2130',
  azul: '#5E7FA8',
  terracota: '#B8735C',
  champan: '#D2B88C',
  hoja: '#5E7F4C',
  hojaClara: '#7E9C5E',
  tierra: '#6E4E33',
} as const;
type Color = keyof typeof COLORES;

interface Caja {
  /** centro en cm del plano */
  x: number;
  y: number;
  /** ancho (x) y fondo (y) en cm */
  w: number;
  d: number;
  /** desde y hasta qué altura, en m */
  z0: number;
  z1: number;
  c: Color;
}

type XZ = (v: number) => number;

function caja(b: Caja, X: XZ, Z: XZ) {
  const g = new THREE.BoxGeometry(b.w * S, b.z1 - b.z0, b.d * S);
  g.translate(X(b.x), (b.z0 + b.z1) / 2, Z(b.y));
  return g;
}

function rect(a: AmbienteReforma) {
  const xs = a.puntos.map((p) => p[0]);
  const ys = a.puntos.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const x1 = Math.max(...xs);
  const y1 = Math.max(...ys);
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

// --- muebles por uso. Las aulas, cómputo y el laboratorio se arman en el marco del salón: u corre a lo
// largo del muro del tablero y v se aleja de él (el `frente` que calcula el plano: el muro sin puerta ni ventana)
interface Marco {
  U: number;
  V: number;
  pon: (o: Caja[], b: { u: number; v: number; w: number; d: number; z0: number; z1: number; c: Color }) => void;
}
function marco(a: AmbienteReforma): Marco {
  const r = rect(a);
  const f = a.frente ?? 'n';
  const lado = f === 'n' || f === 's';
  const U = lado ? r.w : r.h;
  const V = lado ? r.h : r.w;
  const xy = (u: number, v: number): [number, number] =>
    f === 'n' ? [r.x0 + u, r.y0 + v] : f === 's' ? [r.x1 - u, r.y1 - v] : f === 'o' ? [r.x0 + v, r.y1 - u] : [r.x1 - v, r.y0 + u];
  return {
    U,
    V,
    pon: (o, b) => {
      const [x, y] = xy(b.u, b.v);
      o.push({ x, y, w: lado ? b.w : b.d, d: lado ? b.d : b.w, z0: b.z0, z1: b.z1, c: b.c });
    },
  };
}

function pupitre(o: Caja[], m: Marco, u: number, v: number) {
  m.pon(o, { u, v, w: 62, d: 46, z0: 0.7, z1: 0.74, c: 'madera' });
  m.pon(o, { u, v: v - 10, w: 54, d: 6, z0: 0, z1: 0.7, c: 'metal' });
  // la silla, del lado de atrás (mirando al tablero)
  m.pon(o, { u, v: v + 42, w: 40, d: 38, z0: 0.42, z1: 0.46, c: 'azul' });
  m.pon(o, { u, v: v + 60, w: 40, d: 4, z0: 0.46, z1: 0.82, c: 'azul' });
  m.pon(o, { u, v: v + 42, w: 34, d: 30, z0: 0, z1: 0.42, c: 'metal' });
}

function tablero(o: Caja[], m: Marco, c: Color = 'tablero') {
  const w = Math.min(m.U * 0.5, 420);
  m.pon(o, { u: m.U / 2, v: 14, w, d: 4, z0: 0.85, z1: 2.05, c });
  m.pon(o, { u: m.U / 2, v: 12, w: w + 20, d: 8, z0: 0.8, z1: 0.86, c: 'madera' });
}

function aula(o: Caja[], a: AmbienteReforma, chicos: boolean) {
  const m = marco(a);
  tablero(o, m);
  // escritorio del profesor, a un lado del tablero
  m.pon(o, { u: 110, v: 110, w: 130, d: 65, z0: 0.72, z1: 0.76, c: 'maderaOscura' });
  m.pon(o, { u: 110, v: 110, w: 120, d: 55, z0: 0, z1: 0.72, c: 'maderaOscura' });
  if (chicos) {
    // preescolar: mesas bajas con cuatro banquitos de colores y una repisa al fondo
    const cols = Math.max(1, Math.floor((m.U - 120) / 230));
    const filas = Math.max(1, Math.floor((m.V - 280) / 230));
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < filas; j++) {
        const u = 60 + (m.U - 120) * ((i + 0.5) / cols);
        const v = 240 + (m.V - 300) * ((j + 0.5) / filas);
        m.pon(o, { u, v, w: 110, d: 110, z0: 0.5, z1: 0.54, c: 'champan' });
        m.pon(o, { u, v, w: 20, d: 20, z0: 0, z1: 0.5, c: 'madera' });
        for (const [du, dv, c] of [
          [-80, 0, 'terracota'],
          [80, 0, 'azul'],
          [0, -80, 'hojaClara'],
          [0, 80, 'terracota'],
        ] as const)
          m.pon(o, { u: u + du, v: v + dv, w: 32, d: 32, z0: 0, z1: 0.3, c });
      }
    m.pon(o, { u: m.U / 2, v: m.V - 25, w: m.U * 0.7, d: 35, z0: 0, z1: 0.75, c: 'madera' });
    return;
  }
  // pupitres en filas, con un pasillo de 80 cm junto a cada muro
  const cols = Math.max(1, Math.floor((m.U - 160) / 118));
  const filas = Math.min(7, Math.max(1, Math.floor((m.V - 330) / 125)));
  for (let i = 0; i < cols; i++) for (let j = 0; j < filas; j++) pupitre(o, m, 80 + (m.U - 160) * ((i + 0.5) / cols), 260 + j * 125);
}

function computo(o: Caja[], a: AmbienteReforma) {
  const m = marco(a);
  tablero(o, m, 'blanco');
  // mesas largas en dos bloques, con pantallas mirando al estudiante
  const filas = Math.max(1, Math.floor((m.V - 320) / 170));
  for (let j = 0; j < filas; j++) {
    const v = 280 + j * 170;
    for (const lado of [-1, 1]) {
      const largo = m.U / 2 - 170;
      const u = m.U / 2 + lado * (largo / 2 + 50);
      m.pon(o, { u, v, w: largo, d: 70, z0: 0.72, z1: 0.76, c: 'blanco' });
      m.pon(o, { u, v, w: largo - 20, d: 60, z0: 0, z1: 0.72, c: 'metal' });
      const n = Math.max(1, Math.floor(largo / 110));
      for (let k = 0; k < n; k++) {
        const pu = u - largo / 2 + largo * ((k + 0.5) / n);
        m.pon(o, { u: pu, v: v - 18, w: 56, d: 4, z0: 0.82, z1: 1.18, c: 'pantalla' });
        m.pon(o, { u: pu, v: v - 18, w: 8, d: 8, z0: 0.76, z1: 0.82, c: 'metal' });
        m.pon(o, { u: pu, v: v + 62, w: 46, d: 44, z0: 0.44, z1: 0.48, c: 'metal' });
      }
    }
  }
}

function laboratorio(o: Caja[], a: AmbienteReforma) {
  const m = marco(a);
  tablero(o, m, 'blanco');
  // la tabla periódica junto al tablero y el mesón del profesor delante
  m.pon(o, { u: m.U / 2 + Math.min(m.U * 0.25, 210) + 110, v: 4, w: 130, d: 3, z0: 1.15, z1: 1.95, c: 'champan' });
  m.pon(o, { u: m.U / 2, v: 115, w: 240, d: 75, z0: 0, z1: 0.88, c: 'maderaOscura' });
  m.pon(o, { u: m.U / 2, v: 115, w: 250, d: 80, z0: 0.88, z1: 0.93, c: 'pantalla' });
  // mesones de trabajo: mueble de madera, cubierta oscura, grifo y poceta en un extremo, bancos a los dos lados
  // y algo encima (frascos y un microscopio) para que se lea como laboratorio
  const largo = m.U - 380;
  for (let j = 0; j < 3; j++) {
    const v = 290 + j * ((m.V - 470) / 2);
    m.pon(o, { u: m.U / 2, v, w: largo, d: 120, z0: 0, z1: 0.88, c: 'madera' });
    m.pon(o, { u: m.U / 2, v, w: largo + 10, d: 130, z0: 0.88, z1: 0.93, c: 'pantalla' });
    const extremo = m.U / 2 + largo / 2 - 45;
    m.pon(o, { u: extremo, v, w: 50, d: 40, z0: 0.9, z1: 0.935, c: 'metal' });
    m.pon(o, { u: extremo, v: v - 22, w: 6, d: 6, z0: 0.93, z1: 1.28, c: 'metal' });
    m.pon(o, { u: extremo, v: v - 12, w: 6, d: 26, z0: 1.24, z1: 1.28, c: 'metal' });
    const n = Math.max(2, Math.floor(largo / 95));
    for (let k = 0; k < n; k++) {
      const u = m.U / 2 - largo / 2 + largo * ((k + 0.5) / n);
      for (const lado of [-1, 1]) {
        m.pon(o, { u, v: v + lado * 98, w: 34, d: 34, z0: 0.62, z1: 0.66, c: 'azul' });
        m.pon(o, { u, v: v + lado * 98, w: 6, d: 6, z0: 0, z1: 0.62, c: 'metal' });
        m.pon(o, { u, v: v + lado * 98, w: 30, d: 3, z0: 0.22, z1: 0.25, c: 'metal' });
      }
      if (k % 2 === 0 && k < n - 1) {
        // un microscopio y dos frascos de colores
        m.pon(o, { u: u - 15, v: v + 30, w: 16, d: 20, z0: 0.93, z1: 0.96, c: 'metal' });
        m.pon(o, { u: u - 15, v: v + 36, w: 5, d: 5, z0: 0.96, z1: 1.2, c: 'metal' });
        m.pon(o, { u: u + 20, v: v - 30, w: 8, d: 8, z0: 0.93, z1: 1.08, c: 'hojaClara' });
        m.pon(o, { u: u + 34, v: v - 28, w: 8, d: 8, z0: 0.93, z1: 1.04, c: 'terracota' });
      }
    }
  }
  // contra el muro del fondo: mueble bajo, alacenas arriba y una fila de frascos sobre el mueble
  m.pon(o, { u: m.U / 2, v: m.V - 35, w: m.U - 200, d: 50, z0: 0, z1: 0.9, c: 'madera' });
  m.pon(o, { u: m.U / 2, v: m.V - 35, w: m.U - 190, d: 55, z0: 0.9, z1: 0.94, c: 'pantalla' });
  m.pon(o, { u: m.U / 2, v: m.V - 22, w: m.U - 200, d: 30, z0: 1.5, z1: 2.2, c: 'blanco' });
  const frascos = Math.floor((m.U - 260) / 40);
  for (let k = 0; k < frascos; k++)
    m.pon(o, { u: 130 + k * 40, v: m.V - 40, w: 10, d: 10, z0: 0.94, z1: 1.06 + (k % 3) * 0.04, c: k % 3 === 0 ? 'hojaClara' : k % 3 === 1 ? 'champan' : 'azul' });
}

function biblioteca(o: Caja[], a: AmbienteReforma) {
  const r = rect(a);
  const colores: Color[] = ['terracota', 'azul', 'champan', 'hojaClara', 'maderaOscura'];
  // estantes altos contra los muros oriente y occidente, con lomos de colores
  for (const x of [r.x0 + 30, r.x1 - 30]) {
    o.push({ x, y: r.cy, w: 40, d: r.h - 160, z0: 0, z1: 2.1, c: 'madera' });
    for (let k = 0; k < 4; k++)
      for (let t = 0; t < 6; t++) {
        const y = r.y0 + 100 + ((r.h - 200) * (t + 0.5)) / 6;
        o.push({ x: x + (x < r.cx ? 6 : -6), y, w: 34, d: (r.h - 220) / 6 - 8, z0: 0.18 + k * 0.48, z1: 0.48 + k * 0.48, c: colores[(k + t) % colores.length]! });
      }
  }
  // dos estantes bajos al centro y mesas de lectura
  o.push({ x: r.cx, y: r.y0 + 180, w: r.w - 380, d: 40, z0: 0, z1: 1.2, c: 'madera' });
  for (const dx of [-1, 1])
    for (const y of [r.cy + 80, r.cy + 300]) {
      const x = r.cx + dx * (r.w / 4 - 30);
      o.push({ x, y, w: 200, d: 90, z0: 0.72, z1: 0.76, c: 'maderaOscura' });
      o.push({ x, y, w: 180, d: 70, z0: 0, z1: 0.72, c: 'maderaOscura' });
      // cuatro sillas por mesa (las mismas de las fotos: lugar_acabados.py)
      for (const sx of [-50, 50])
        for (const sy of [-1, 1]) {
          o.push({ x: x + sx, y: y + sy * 62, w: 40, d: 38, z0: 0.42, z1: 0.46, c: 'azul' });
          o.push({ x: x + sx, y: y + sy * 80, w: 40, d: 4, z0: 0.46, z1: 0.82, c: 'azul' });
          o.push({ x: x + sx, y: y + sy * 62, w: 34, d: 30, z0: 0, z1: 0.42, c: 'metal' });
        }
    }
}

function comedor(o: Caja[], a: AmbienteReforma) {
  const r = rect(a);
  // mesas largas con bancas, y la barra de servicio contra el muro norte
  o.push({ x: r.cx, y: r.y0 + 60, w: r.w * 0.6, d: 70, z0: 0, z1: 0.9, c: 'blanco' });
  o.push({ x: r.cx, y: r.y0 + 60, w: r.w * 0.6 + 10, d: 80, z0: 0.9, z1: 0.95, c: 'metal' });
  const cols = Math.max(1, Math.floor((r.w - 200) / 330));
  const filas = Math.max(1, Math.floor((r.h - 320) / 240));
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < filas; j++) {
      const x = r.x0 + 100 + (r.w - 200) * ((i + 0.5) / cols);
      const y = r.y0 + 280 + (r.h - 380) * ((j + 0.5) / filas);
      o.push({ x, y, w: 260, d: 80, z0: 0.72, z1: 0.76, c: 'madera' });
      o.push({ x, y, w: 240, d: 20, z0: 0, z1: 0.72, c: 'metal' });
      for (const dy of [-62, 62]) o.push({ x, y: y + dy, w: 250, d: 30, z0: 0.42, z1: 0.46, c: 'madera' });
    }
}

function recepcion(o: Caja[], a: AmbienteReforma) {
  const r = rect(a);
  o.push({ x: r.cx + 80, y: r.y0 + 90, w: 260, d: 60, z0: 0, z1: 1.05, c: 'madera' });
  o.push({ x: r.cx + 80, y: r.y0 + 90, w: 270, d: 70, z0: 1.05, z1: 1.1, c: 'champan' });
}

function lockers(o: Caja[], a: AmbienteReforma) {
  const r = rect(a);
  for (const x of [r.x0 + 25, r.x1 - 25]) {
    const n = Math.floor((r.h - 120) / 45);
    for (let k = 0; k < n; k++) o.push({ x, y: r.y0 + 60 + k * 45 + 22, w: 40, d: 42, z0: 0, z1: 1.8, c: k % 3 === 1 ? 'champan' : 'azul' });
  }
}

function huerta(o: Caja[], a: AmbienteReforma) {
  const r = rect(a);
  // camas elevadas de madera con siembra, y un sendero al centro
  const cols = Math.max(1, Math.floor((r.w - 300) / 380));
  for (let i = 0; i < cols; i++)
    for (const y of [r.cy - 220, r.cy + 220]) {
      const x = r.x0 + 150 + (r.w - 300) * ((i + 0.5) / cols);
      o.push({ x, y, w: 300, d: 120, z0: 0, z1: 0.4, c: 'maderaOscura' });
      o.push({ x, y, w: 286, d: 106, z0: 0.4, z1: 0.42, c: 'tierra' });
      for (let k = 0; k < 5; k++) o.push({ x: x - 120 + k * 60, y, w: 36, d: 80, z0: 0.42, z1: 0.62, c: k % 2 ? 'hoja' : 'hojaClara' });
    }
}

// --- canchas: arcos de microfútbol y postes con red de voleibol
function arcos(o: Caja[], a: AmbienteReforma) {
  const r = rect(a);
  const largoX = r.w >= r.h;
  for (const lado of [-1, 1]) {
    // arco de 3 × 2 m en cada cabecera, centrado
    const cx = largoX ? r.cx + lado * (r.w / 2 - 110) : r.cx;
    const cy = largoX ? r.cy : r.cy + lado * (r.h / 2 - 110);
    const t = 8;
    if (largoX) {
      for (const dy of [-150, 150]) o.push({ x: cx, y: cy + dy, w: t, d: t, z0: 0, z1: 2, c: 'blanco' });
      o.push({ x: cx, y: cy, w: t, d: 300 + t, z0: 1.92, z1: 2, c: 'blanco' });
      o.push({ x: cx + lado * 80, y: cy, w: 4, d: 300, z0: 0, z1: 0.04, c: 'blanco' });
    } else {
      for (const dx of [-150, 150]) o.push({ x: cx + dx, y: cy, w: t, d: t, z0: 0, z1: 2, c: 'blanco' });
      o.push({ x: cx, y: cy, w: 300 + t, d: t, z0: 1.92, z1: 2, c: 'blanco' });
    }
  }
}

function voleibol(o: Caja[], red: THREE.BufferGeometry[], a: AmbienteReforma, X: XZ, Z: XZ) {
  const r = rect(a);
  const largoX = r.w >= r.h;
  const ancho = (largoX ? r.h : r.w) + 100;
  for (const lado of [-1, 1]) {
    const x = largoX ? r.cx : r.cx + (lado * ancho) / 2;
    const y = largoX ? r.cy + (lado * ancho) / 2 : r.cy;
    o.push({ x, y, w: 10, d: 10, z0: 0, z1: 2.55, c: 'metal' });
  }
  // la malla: una franja oscura translúcida con la cinta blanca arriba
  const malla: Caja = largoX
    ? { x: r.cx, y: r.cy, w: 3, d: ancho, z0: 1.43, z1: 2.43, c: 'pantalla' }
    : { x: r.cx, y: r.cy, w: ancho, d: 3, z0: 1.43, z1: 2.43, c: 'pantalla' };
  red.push(caja(malla, X, Z));
  o.push({ ...malla, z0: 2.37, z1: 2.43, c: 'blanco', w: largoX ? 4 : malla.w, d: largoX ? malla.d : 4 });
}

// --- arrayanes: copa baja facetada (icosaedro achatado) y tronco
function arboles(plano: PlanoReforma, X: XZ, Z: XZ) {
  const copas: THREE.BufferGeometry[] = [];
  const copasClaras: THREE.BufferGeometry[] = [];
  const troncos: THREE.BufferGeometry[] = [];
  (plano.arboles ?? []).forEach(([x, y], i) => {
    // tamaños que varían sin azar (siempre igual en cada visita)
    const k = 0.85 + ((i * 37) % 10) / 30;
    const t = new THREE.CylinderGeometry(0.09 * k, 0.13 * k, 1.5 * k, 6);
    t.translate(X(x), 0.75 * k, Z(y));
    troncos.push(t);
    const c = new THREE.IcosahedronGeometry(1.35 * k, 1);
    c.scale(1, 0.78, 1);
    c.rotateY(i * 0.9);
    c.translate(X(x), 1.5 * k + 0.85 * k, Z(y));
    (i % 3 === 0 ? copasClaras : copas).push(c.toNonIndexed());
    c.dispose();
  });
  return { copas, copasClaras, troncos };
}

export interface Acabados {
  /** una geometría fusionada por color */
  muebles: Map<Color, THREE.BufferGeometry>;
  red: THREE.BufferGeometry | null;
  copas: THREE.BufferGeometry | null;
  copasClaras: THREE.BufferGeometry | null;
  troncos: THREE.BufferGeometry | null;
  /** cubierta translúcida y vigas de los ambientes con `cubierta` */
  cubierta: THREE.BufferGeometry | null;
  vigas: THREE.BufferGeometry | null;
}

const fusionar = (gs: THREE.BufferGeometry[]) => {
  if (!gs.length) return null;
  const g = mergeGeometries(gs, false);
  for (const x of gs) x.dispose();
  return g;
};

export function construirAcabados(plano: PlanoReforma, X: XZ, Z: XZ, alto: number): Acabados {
  const o: Caja[] = [];
  const red: THREE.BufferGeometry[] = [];
  const cubierta: THREE.BufferGeometry[] = [];
  const vigas: THREE.BufferGeometry[] = [];
  for (const a of plano.ambientes) {
    switch (a.tipo) {
      case 'aula':
        aula(o, a, false);
        break;
      case 'preescolar':
        aula(o, a, true);
        break;
      case 'computo':
        computo(o, a);
        break;
      case 'biblioteca':
        biblioteca(o, a);
        break;
      case 'laboratorio':
        laboratorio(o, a);
        break;
      case 'comedor':
        comedor(o, a);
        break;
      case 'recepcion':
        recepcion(o, a);
        break;
      case 'lockers':
        lockers(o, a);
        break;
      case 'huerta':
        huerta(o, a);
        break;
      case 'microfutbol':
        arcos(o, a);
        break;
      case 'voleibol':
        voleibol(o, red, a, X, Z);
        break;
      default:
        break;
    }
    if (a.cubierta) {
      const r = rect(a);
      // la cubierta va sobre las columnas: alta en una cancha, al ras de los muros en un pasillo
      const h = a.tipo === 'microfutbol' ? 7 : alto;
      // 30 cm adentro del borde: al aislar una zona vecina, su caja de corte (20 cm de margen) no la alcanza
      const m = 30;
      cubierta.push(caja({ x: r.cx, y: r.cy, w: r.w - 2 * m, d: r.h - 2 * m, z0: h, z1: h + 0.04, c: 'blanco' }, X, Z));
      const largoX = r.w >= r.h;
      const n = Math.max(2, Math.round((largoX ? r.w : r.h) / 250));
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        const v: Caja = largoX
          ? { x: r.x0 + m + (r.w - 2 * m) * t, y: r.cy, w: 14, d: r.h - 2 * m, z0: h - 0.3, z1: h, c: 'blanco' }
          : { x: r.cx, y: r.y0 + m + (r.h - 2 * m) * t, w: r.w - 2 * m, d: 14, z0: h - 0.3, z1: h, c: 'blanco' };
        vigas.push(caja(v, X, Z));
      }
    }
  }
  const porColor = new Map<Color, THREE.BufferGeometry[]>();
  for (const b of o) {
    if (!porColor.has(b.c)) porColor.set(b.c, []);
    porColor.get(b.c)!.push(caja(b, X, Z));
  }
  const muebles = new Map<Color, THREE.BufferGeometry>();
  for (const [c, gs] of porColor) {
    const g = fusionar(gs);
    if (g) muebles.set(c, g);
  }
  const ar = arboles(plano, X, Z);
  return {
    muebles,
    red: fusionar(red),
    copas: fusionar(ar.copas),
    copasClaras: fusionar(ar.copasClaras),
    troncos: fusionar(ar.troncos),
    cubierta: fusionar(cubierta),
    vigas: fusionar(vigas),
  };
}

// --- texturas del piso: se pintan una vez en un canvas
function lienzo(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}

/** número pseudoaleatorio fijo (la textura es igual en cada visita) */
function azar(semilla: number) {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function pasto(semilla: number, base: string, tonos: string[]) {
  const { c, g } = lienzo(512, 512);
  const r = azar(semilla);
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  // manchas grandes (la escala lejana) y briznas (la cercana)
  for (let i = 0; i < 26; i++) {
    const x = r() * 512;
    const y = r() * 512;
    const rad = 40 + r() * 110;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const t = tonos[Math.floor(r() * tonos.length)]!;
    gr.addColorStop(0, t + '55');
    gr.addColorStop(1, t + '00');
    for (const dx of [-512, 0, 512])
      for (const dy of [-512, 0, 512]) {
        g.fillStyle = gr;
        g.save();
        g.translate(dx, dy);
        g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        g.restore();
      }
  }
  g.lineCap = 'round';
  for (let i = 0; i < 9000; i++) {
    const x = r() * 512;
    const y = r() * 512;
    g.strokeStyle = tonos[Math.floor(r() * tonos.length)]! + (r() < 0.5 ? '88' : 'cc');
    g.lineWidth = 0.8 + r() * 1.2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 3, y - 2 - r() * 4);
    g.stroke();
  }
  return c;
}

function arena() {
  const { c, g } = lienzo(512, 512);
  const r = azar(11);
  g.fillStyle = '#D8C29A';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14000; i++) {
    g.fillStyle = r() < 0.5 ? '#C9B080' : '#E6D3AE';
    g.globalAlpha = 0.25 + r() * 0.4;
    g.fillRect(r() * 512, r() * 512, 1.4, 1.4);
  }
  g.globalAlpha = 1;
  return c;
}

/** líneas en metros sobre un lienzo del tamaño de la cancha (px por metro fijo) */
function cancha(wM: number, hM: number, base: string, dibujar: (g: CanvasRenderingContext2D, m: number) => void, fondo?: HTMLCanvasElement) {
  const m = 48;
  const { c, g } = lienzo(Math.round(wM * m), Math.round(hM * m));
  if (fondo) {
    const p = g.createPattern(fondo, 'repeat')!;
    g.fillStyle = p;
  } else g.fillStyle = base;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#F4F1EA';
  g.lineWidth = 0.08 * m;
  dibujar(g, m);
  return c;
}

export type TexturaPiso = { lienzo: HTMLCanvasElement; repetir: [number, number] } | null;

/** La textura del piso de un ambiente según su uso (null: el tono liso de siempre). */
export function texturaPiso(a: AmbienteReforma): TexturaPiso {
  const r = rect(a);
  const wM = r.w / 100;
  const hM = r.h / 100;
  const t: TipoAmbiente | undefined = a.tipo;
  if (t === 'patio' || t === 'huerta')
    return {
      lienzo: t === 'patio' ? pasto(7, '#6F9256', ['#5E8148', '#7FA266', '#8AAA6C', '#56763F']) : pasto(19, '#6A8B50', ['#5B7C45', '#7A9B5E', '#6E5A3E']),
      // un cuadro de textura cada 6 m
      repetir: [wM / 6, hM / 6],
    };
  if (t === 'voleibol')
    return {
      lienzo: cancha(wM, hM, '#D8C29A', (g, m) => {
        g.strokeRect(0.15 * m, 0.15 * m, (wM - 0.3) * m, (hM - 0.3) * m);
        const largoX = wM >= hM;
        g.beginPath();
        if (largoX) {
          g.moveTo((wM / 2) * m, 0);
          g.lineTo((wM / 2) * m, hM * m);
          for (const d of [-3, 3]) {
            g.moveTo((wM / 2 + d) * m, 0);
            g.lineTo((wM / 2 + d) * m, hM * m);
          }
        } else {
          g.moveTo(0, (hM / 2) * m);
          g.lineTo(wM * m, (hM / 2) * m);
        }
        g.stroke();
      }, arena()),
      repetir: [1, 1],
    };
  if (t === 'microfutbol')
    return {
      lienzo: cancha(wM, hM, '#4E7C84', (g, m) => {
        // margen de 1 m, mitad, círculo central y áreas (semicírculos de 6 m)
        const largoX = wM >= hM;
        const L = largoX ? wM : hM;
        const A = largoX ? hM : wM;
        g.save();
        if (!largoX) {
          g.translate(wM * m, 0);
          g.rotate(Math.PI / 2);
        }
        g.fillStyle = '#5A8A8F';
        g.fillRect(1 * m, 1 * m, (L - 2) * m, (A - 2) * m);
        g.strokeRect(1 * m, 1 * m, (L - 2) * m, (A - 2) * m);
        g.beginPath();
        g.moveTo((L / 2) * m, 1 * m);
        g.lineTo((L / 2) * m, (A - 1) * m);
        g.stroke();
        g.beginPath();
        g.arc((L / 2) * m, (A / 2) * m, 3 * m, 0, Math.PI * 2);
        g.stroke();
        for (const lado of [0, 1]) {
          g.beginPath();
          const x = lado ? (L - 1) * m : 1 * m;
          g.arc(x, (A / 2) * m, Math.min(5, A / 2 - 1.5) * m, lado ? Math.PI / 2 : -Math.PI / 2, lado ? (3 * Math.PI) / 2 : Math.PI / 2);
          g.stroke();
        }
        g.restore();
      }),
      repetir: [1, 1],
    };
  return null;
}

/** Las coordenadas de textura de un piso: de 0 a 1 sobre la caja del ambiente. */
export function uvCaja(g: THREE.BufferGeometry) {
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const p = g.attributes.position!;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = (p.getX(i) - b.min.x) / Math.max(1e-6, b.max.x - b.min.x);
    uv[i * 2 + 1] = 1 - (p.getZ(i) - b.min.z) / Math.max(1e-6, b.max.z - b.min.z);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** Tono liso de los pisos interiores según el uso (los que no tienen textura). */
export function tonoPiso(t: TipoAmbiente | undefined): string | null {
  if (t === 'circulacion' || t === 'recepcion' || t === 'lockers') return '#CDBDA0';
  if (t === 'comedor' || t === 'biblioteca') return '#B9946A';
  if (t === 'laboratorio' || t === 'computo') return '#C9C2B4';
  return null;
}
