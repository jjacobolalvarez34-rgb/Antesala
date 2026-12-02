'use client';

import { useFrame, type ThreeEvent } from '@react-three/fiber';
import gsap from 'gsap';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

import { markLoading } from '@/lib/capabilities';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import {
  bayCount,
  edgesOf,
  floorFootprint,
  FLOOR_PULL,
  frontEdgeIndex,
  REDUCED_FADE_OUT,
  viewerBay,
  type BuildingFrame,
  type Edge,
} from '@/lib/building';
import type { Building, PlanGeometry } from '@/lib/types';

import { loadGltf } from './gltf';
import type { CladdingMaps } from './assets';
import { FloorPlanModel, type FloorPlanSpace } from './FloorPlanModel';
import { mergeBoxes, onEdge, type Box } from './geometry';
import { brickTexture, concreteTexture, interiorAtlas, stuccoTexture, type Cladding } from './textures';
import {
  buildGlowGeometry,
  buildWindowGeometry,
  createGlowMaterial,
  createWindowMaterial,
  STYLE,
  type LightUniforms,
  type WindowSpec,
} from './windows';

/**
 * Edificio procedural v2 (D-026, D-030): fachada con revestimiento real (PBR
 * cuando carga), ventanas con cuarto en paralaje y cortinas, balcones en las
 * unidades que los tienen, entrada de hotel con letrero, apliques y materas,
 * retranqueo con terraza y cubierta con pérgola. De noche: cuartos encendidos,
 * letrero y apliques iluminados y bañadores de luz en la fachada.
 */

export interface SceneFloor {
  id: string;
  order: number;
  name: string;
}

export interface BuildingColors {
  accent: string;
}

/** Unidad ubicada en la fachada: slot para la luz y el hover. */
export interface FacadeUnit {
  slot: number;
  order: number;
  /** ventanas: borde del footprint + índice visto desde afuera */
  windows: { edge: number; window: number }[];
  /** ventana del balcón (si la unidad tiene balcón) */
  balcony?: { edge: number; window: number };
}

interface Props {
  building: Building;
  frame: BuildingFrame;
  floors: SceneFloor[];
  brandName: string;
  units: FacadeUnit[];
  light: LightUniforms;
  cladMaps: CladdingMaps | null;
  linen: THREE.Texture | null;
  selectedId: string | null;
  /** el edificio se desvanece (maqueta de la unidad en primer plano) */
  gone?: boolean;
  /** con un piso abierto, solo ese piso: los demás y la cubierta se van (Jacobo, 2026-11-26) */
  isolate?: boolean;
  hoveredId: string | null;
  pullDir: [number, number];
  colors: BuildingColors;
  reduced: boolean;
  interactive: boolean;
  shadows: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  onUnitHover: (slot: number | null, clientX: number, clientY: number) => void;
  /** x, y: punto del toque en pantalla (para mostrar el nombre mientras se enciende la luz) */
  onUnitSelect: (slot: number, x: number, y: number) => void;
  /** plantas de piso (D-041) por id de nivel */
  floorPlans?: Record<string, { plan: PlanGeometry; spaces: FloorPlanSpace[]; realista?: string }>;
  /** plantas horneadas (nivel Premium) */
  planRealista?: boolean;
  planHovered?: string | null;
  onPlanHover?: (unitId: string | null) => void;
  onPlanSelect?: (unitId: string) => void;
}

type Pt = [number, number];

const SLAB = 0.3;
const WALL = 0.22;
const SILL = 0.9;
const WIN_H = 1.6;
const RECESS = -0.14;

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function scaled(pts: Pt[], grow: number): Pt[] {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return pts.map(([x, z]) => {
    const dx = x - cx;
    const dz = z - cz;
    const d = Math.hypot(dx, dz) || 1;
    return [x + (dx / d) * grow, z + (dz / d) * grow];
  });
}

function slabGeometry(pts: Pt[], thickness: number) {
  const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

const facing = (e: Edge) => Math.atan2(e.normal[0], e.normal[1]);

interface FloorParts {
  clad: Box[];
  concrete: Box[];
  frame: Box[];
  glass: Box[];
  rail: Box[];
  green: Box[];
  windows: WindowSpec[];
}

function addWindow(
  p: FloorParts,
  e: Edge,
  t: number,
  y0: number,
  w: number,
  h: number,
  spec: Omit<WindowSpec, 'center' | 'width' | 'height' | 'rotY'>,
  sill = true,
) {
  const fr = 0.06;
  p.frame.push(onEdge(e, t, RECESS + 0.02, y0 + h - fr / 2, w, fr, 0.09));
  p.frame.push(onEdge(e, t, RECESS + 0.02, y0 + fr / 2, w, fr, 0.09));
  p.frame.push(onEdge(e, t - w / 2 + fr / 2, RECESS + 0.02, y0 + h / 2, fr, h, 0.09));
  p.frame.push(onEdge(e, t + w / 2 - fr / 2, RECESS + 0.02, y0 + h / 2, fr, h, 0.09));
  if (w > 1.3) p.frame.push(onEdge(e, t, RECESS + 0.02, y0 + h / 2, 0.05, h - fr * 2, 0.07));
  p.glass.push(onEdge(e, t, RECESS + 0.015, y0 + h / 2, w - fr, h - fr, 0.012));
  if (sill) p.concrete.push(onEdge(e, t, 0.02, y0 - 0.03, w + 0.12, 0.06, 0.16));
  const c = onEdge(e, t, RECESS, y0 + h / 2, 0, 0, 0);
  p.windows.push({ ...spec, center: [c.x, c.y, c.z], width: w - fr, height: h - fr, rotY: facing(e) });
}

/** Fachada del primer piso residencial (D-059): garaje (persiana), local (vitrina) o puerta. */
type GroundBay = 'garaje' | 'local' | 'puerta';
export function residentialGround(bays: number, custom?: GroundBay[]): GroundBay[] {
  // el hotel puede describir su primer piso módulo por módulo (style.groundBays, en hotel.json)
  if (custom?.length === bays) return custom;
  const first = Math.max(1, Math.round(bays * 0.23));
  return Array.from({ length: bays }, (_, b) => (b < first ? 'garaje' : b < first + 2 ? 'local' : b === first + 2 ? 'puerta' : 'garaje'));
}

function floorParts(
  building: Building,
  order: number,
  floorH: number,
  unitAt: Map<string, number>,
  balconyAt: Set<string>,
): FloorParts {
  const isGround = order === 1;
  const isTop = order === building.floors;
  const rand = mulberry32(order * 7919 + 13);
  const p: FloorParts = { clad: [], concrete: [], frame: [], glass: [], rail: [], green: [], windows: [] };
  const base = building.footprint as Pt[];
  const front = frontEdgeIndex(base);

  if (isTop) {
    const fe = edgesOf(base)[front]!;
    p.rail.push(onEdge(fe, fe.length / 2, 0.05, SLAB + 0.55, fe.length - 0.3, 1.1, 0.03));
    p.frame.push(onEdge(fe, fe.length / 2, 0.05, SLAB + 1.12, fe.length - 0.3, 0.05, 0.06));
    for (let t = 1.6; t < fe.length - 1; t += 3.2) {
      p.concrete.push(onEdge(fe, t, -0.5, SLAB + 0.25, 1.6, 0.5, 0.5));
      p.green.push(onEdge(fe, t, -0.5, SLAB + 0.75, 1.4, 0.55, 0.45));
    }
  }

  const ceil = floorH;
  edgesOf(floorFootprint(building, order)).forEach((e) => {
    const bays = bayCount(e.length);
    const bw = e.length / bays;
    const wallOff = -WALL / 2;
    const keyOf = (b: number) => `${order}|${e.index}|${viewerBay(e, b, bays)}`;
    const specFor = (b: number, style: number) => ({
      seed: order * 131 + e.index * 17 + b * 3 + 0.5,
      slot: unitAt.get(keyOf(b)) ?? -1,
      style,
      cell: Math.floor(rand() * 4),
    });

    if (isGround && building.style?.ground === 'residencial' && e.index === front) {
      const kinds = residentialGround(bays, building.style?.groundBays);
      const top = ceil - 0.45;
      for (let b = 0; b < bays; b++) {
        const t0 = b * bw;
        const tc = t0 + bw / 2;
        const k = kinds[b]!;
        // machón de ladrillo entre vanos y dintel arriba
        p.clad.push(onEdge(e, t0 + 0.15, wallOff, (SLAB + ceil) / 2, 0.3, ceil - SLAB, WALL));
        if (k === 'puerta') {
          // puerta pequeña con vidrio y el resto en ladrillo
          const dw = 1.15;
          p.clad.push(onEdge(e, t0 + (bw - dw) / 4 + 0.15, wallOff, (SLAB + ceil) / 2, (bw - dw) / 2 - 0.3, ceil - SLAB, WALL));
          p.clad.push(onEdge(e, t0 + bw - (bw - dw) / 4, wallOff, (SLAB + ceil) / 2, (bw - dw) / 2, ceil - SLAB, WALL));
          p.clad.push(onEdge(e, tc, wallOff, (SLAB + 2.25 + ceil) / 2, dw, ceil - SLAB - 2.25, WALL));
          addWindow(p, e, tc, SLAB, dw - 0.1, 2.2, specFor(b, STYLE.lobby), false);
          continue;
        }
        p.clad.push(onEdge(e, tc + 0.15, wallOff, (top + ceil) / 2, bw - 0.3, ceil - top, WALL));
        if (k === 'local') {
          addWindow(p, e, tc + 0.15, SLAB, bw - 0.4, top - SLAB, specFor(b, STYLE.lobby), false);
        } else {
          // persiana de garaje: lámina gris un poco hundida, con su cajón arriba
          p.concrete.push(onEdge(e, tc + 0.15, wallOff + 0.08, (SLAB + top) / 2, bw - 0.3, top - SLAB, 0.06));
          p.frame.push(onEdge(e, tc + 0.15, wallOff + 0.12, top - 0.12, bw - 0.3, 0.22, 0.12));
        }
      }
      return;
    }

    if (isGround && building.style?.ground !== 'residencial') {
      const glassTop = ceil - 0.7;
      for (let b = 0; b <= bays; b++) {
        p.concrete.push(onEdge(e, b * bw, wallOff + 0.04, (SLAB + ceil) / 2, 0.45, ceil - SLAB, WALL + 0.08));
      }
      p.clad.push(onEdge(e, e.length / 2, wallOff, (glassTop + ceil) / 2, e.length, ceil - glassTop, WALL));
      for (let b = 0; b < bays; b++) {
        addWindow(p, e, (b + 0.5) * bw, SLAB, bw - 0.45, glassTop - SLAB, specFor(b, STYLE.lobby), false);
      }
      return;
    }

    if (isTop && e.index === front) {
      for (let b = 0; b <= bays; b++) p.clad.push(onEdge(e, b * bw, wallOff, (SLAB + ceil) / 2, 0.3, ceil - SLAB, WALL));
      for (let b = 0; b < bays; b++) {
        addWindow(p, e, (b + 0.5) * bw, SLAB + 0.05, bw - 0.3, ceil - SLAB - 0.35, specFor(b, STYLE.sheer), false);
      }
      p.clad.push(onEdge(e, e.length / 2, wallOff, ceil - 0.15, e.length, 0.3, WALL));
      return;
    }

    // muro cortina (D-085): vidrio de piso a techo entre columnas delgadas y el canto de la losa
    // marcado; la torre de lujo se lee moderna y liviana
    if (building.style?.windows === 'muro-cortina') {
      const mull = 0.16;
      for (let b = 0; b <= bays; b++) p.concrete.push(onEdge(e, b * bw, wallOff + 0.05, (SLAB + ceil) / 2, mull, ceil - SLAB, WALL + 0.1));
      p.concrete.push(onEdge(e, e.length / 2, wallOff + 0.06, ceil - 0.11, e.length + 0.1, 0.22, WALL + 0.12));
      for (let b = 0; b < bays; b++) {
        const tc = (b + 0.5) * bw;
        const style = rand() < 0.35 ? STYLE.sheer : STYLE.panels;
        addWindow(p, e, tc, SLAB + 0.06, bw - mull - 0.04, ceil - SLAB - 0.3, specFor(b, style), false);
        // antepecho de vidrio oscuro a la altura de la baranda (una línea fina)
        p.frame.push(onEdge(e, tc, 0.02, SLAB + 1.0, bw - mull, 0.04, 0.05));
      }
      return;
    }
    const winW = Math.min(1.7, bw - 0.9);
    const winY = SLAB + SILL;
    const winTop = winY + WIN_H;
    for (let b = 0; b < bays; b++) {
      const t0 = b * bw;
      const tc = t0 + bw / 2;
      const pier = (bw - winW) / 2;
      p.clad.push(onEdge(e, t0 + pier / 2, wallOff, (SLAB + ceil) / 2, pier, ceil - SLAB, WALL));
      p.clad.push(onEdge(e, t0 + bw - pier / 2, wallOff, (SLAB + ceil) / 2, pier, ceil - SLAB, WALL));
      const style = rand() < 0.3 ? STYLE.sheer : STYLE.panels;
      if (balconyAt.has(keyOf(b))) {
        // puerta-ventana al balcón: de piso a dintel, sin antepecho
        const doorTop = ceil - 0.45;
        p.clad.push(onEdge(e, tc, wallOff, (doorTop + ceil) / 2, winW, ceil - doorTop, WALL));
        addWindow(p, e, tc, SLAB + 0.02, winW, doorTop - SLAB - 0.02, specFor(b, style), false);
        const bwid = Math.min(3.6, bw * 1.35);
        p.concrete.push(onEdge(e, tc, 0.65, SLAB - 0.1, bwid, 0.2, 1.3));
        p.rail.push(onEdge(e, tc, 1.27, SLAB + 0.55, bwid, 1.05, 0.03));
        p.rail.push(onEdge(e, tc - bwid / 2, 0.65, SLAB + 0.55, 0.03, 1.05, 1.24));
        p.rail.push(onEdge(e, tc + bwid / 2, 0.65, SLAB + 0.55, 0.03, 1.05, 1.24));
        p.frame.push(onEdge(e, tc, 1.27, SLAB + 1.1, bwid + 0.04, 0.05, 0.06));
        p.concrete.push(onEdge(e, tc + bwid / 2 - 0.45, 0.85, SLAB + 0.2, 0.5, 0.4, 0.5));
        p.green.push(onEdge(e, tc + bwid / 2 - 0.45, 0.85, SLAB + 0.62, 0.62, 0.6, 0.6));
        continue;
      }
      p.clad.push(onEdge(e, tc, wallOff, (SLAB + winY) / 2, winW, winY - SLAB, WALL));
      p.clad.push(onEdge(e, tc, wallOff, (winTop + ceil) / 2, winW, ceil - winTop, WALL));
      addWindow(p, e, tc, winY, winW, WIN_H, specFor(b, style));
    }
  });
  return p;
}

function useMerged(boxes: Box[], tile: number, yBase: number) {
  const geo = useMemo(() => mergeBoxes(boxes, tile, yBase), [boxes, tile, yBase]);
  useEffect(() => () => geo?.dispose(), [geo]);
  return geo;
}

interface SharedTextures {
  clad: Cladding;
  concrete: Cladding;
  atlas: THREE.Texture;
}

interface Materials {
  clad: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  slab: THREE.MeshStandardMaterial;
  frame: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  rail: THREE.MeshStandardMaterial;
  green: THREE.MeshStandardMaterial;
  windows: THREE.ShaderMaterial;
  glow: THREE.ShaderMaterial;
}

const BASE_OPACITY = { clad: 1, concrete: 1, slab: 1, frame: 1, glass: 0.42, rail: 0.3, green: 1 } as const;

/**
 * La fachada horneada se queda solo con las caras de afuera: las de adentro del muro
 * salieron negras en Blender (ahí no entra luz) y se veían al abrir el piso, antes de que
 * la fachada se retire. Igual los topes de los muros, tapados por la losa de arriba. Una cara vertical que mira de frente hacia adentro del lado más
 * cercano es de adentro (sirve para plantas rectangulares, como las de la demo).
 */
function outerShell(geo: THREE.BufferGeometry) {
  const pos = geo.getAttribute('position');
  const index = geo.getIndex();
  if (!pos || !index) return;
  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const d = new THREE.Vector3();
  const n = new THREE.Vector3();
  const keep: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const [i0, i1, i2] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    a.fromBufferAttribute(pos, i0);
    b.fromBufferAttribute(pos, i1);
    d.fromBufferAttribute(pos, i2);
    n.subVectors(b, a).cross(d.clone().sub(a));
    const len = n.length();
    if (len > 0) n.divideScalar(len);
    // el lado del piso más cercano da la normal de afuera; una cara que mira de frente
    // al revés es la de adentro (los marcos de las ventanas miran de lado y se quedan)
    const x = (a.x + b.x + d.x) / 3;
    const z = (a.z + b.z + d.z) / 3;
    const sides: [number, number, number][] = [
      [x - box.min.x, -1, 0],
      [box.max.x - x, 1, 0],
      [z - box.min.z, 0, -1],
      [box.max.z - z, 0, 1],
    ];
    const [, ox, oz] = sides.reduce((p, q) => (q[0] < p[0] ? q : p));
    if (Math.abs(n.y) < 0.3 && n.x * ox + n.z * oz < -0.7) continue;
    // los topes de los muros quedan bajo la losa de arriba (negros en el horneado) y se
    // veían al sacar el cajón del piso
    if (n.y > 0.7 && Math.min(a.y, b.y, d.y) > box.max.y - 0.06) continue;
    keep.push(i0, i1, i2);
  }
  geo.setIndex(keep);
}

/** Piezas horneadas de un piso (D-074). */
export interface BakedFloor {
  fachada?: THREE.Mesh;
  fachadaMat?: THREE.MeshBasicMaterial;
  losa?: THREE.Mesh;
  losaMat?: THREE.MeshBasicMaterial;
}
const WHITE = new THREE.Color('#ffffff');
const NIGHT_TINT = new THREE.Color('#2a3048');
const WARM_HOVER = new THREE.Color('#ffd9a6');

function makeMaterials(tex: SharedTextures, light: LightUniforms): Materials {
  return {
    clad: new THREE.MeshStandardMaterial({
      map: tex.clad.map,
      bumpMap: tex.clad.bump,
      bumpScale: tex.clad.bumpScale,
      roughness: tex.clad.roughness,
      transparent: true,
    }),
    concrete: new THREE.MeshStandardMaterial({
      map: tex.concrete.map,
      bumpMap: tex.concrete.bump,
      bumpScale: tex.concrete.bumpScale,
      roughness: tex.concrete.roughness,
      transparent: true,
    }),
    slab: new THREE.MeshStandardMaterial({ color: '#d4cfc6', roughness: 0.88, transparent: true }),
    frame: new THREE.MeshStandardMaterial({ color: '#2a2d30', roughness: 0.4, metalness: 0.65, transparent: true }),
    glass: new THREE.MeshStandardMaterial({
      color: '#a9bcc4',
      roughness: 0.03,
      metalness: 0.9,
      envMapIntensity: 1.5,
      transparent: true,
      opacity: BASE_OPACITY.glass,
      depthWrite: false,
    }),
    rail: new THREE.MeshStandardMaterial({
      color: '#c9dad8',
      roughness: 0.05,
      metalness: 0.3,
      transparent: true,
      opacity: BASE_OPACITY.rail,
      depthWrite: false,
    }),
    green: new THREE.MeshStandardMaterial({ color: '#4f6b3c', roughness: 0.95, transparent: true }),
    windows: createWindowMaterial(light, tex.atlas),
    glow: createGlowMaterial(light),
  };
}

const noRaycast = () => null;

function Floor({
  floor,
  building,
  frame,
  tex,
  light,
  cladMaps,
  linen,
  colors,
  state,
  unitAt,
  balconyAt,
  pullDir,
  reduced,
  interactive,
  shadows,
  onHover,
  onSelect,
  onUnitHover,
  onUnitSelect,
  floorPlan,
  planRealista,
  planHovered,
  onPlanHover,
  onPlanSelect,
  baked,
}: {
  /** fachada y losa horneadas en Blender para este piso (nivel Premium, D-074) */
  baked?: BakedFloor;
  floorPlan?: { plan: PlanGeometry; spaces: FloorPlanSpace[]; realista?: string };
  planRealista?: boolean;
  planHovered: string | null;
  onPlanHover: (unitId: string | null) => void;
  onPlanSelect: (unitId: string) => void;
  floor: SceneFloor;
  building: Building;
  frame: BuildingFrame;
  tex: SharedTextures;
  light: LightUniforms;
  cladMaps: CladdingMaps | null;
  linen: THREE.Texture | null;
  colors: BuildingColors;
  state: 'idle' | 'hovered' | 'selected' | 'dimmed' | 'gone';
  unitAt: Map<string, number>;
  balconyAt: Set<string>;
  pullDir: [number, number];
  reduced: boolean;
  interactive: boolean;
  shadows: boolean;
  onHover: Props['onHover'];
  onSelect: Props['onSelect'];
  onUnitHover: Props['onUnitHover'];
  onUnitSelect: Props['onUnitSelect'];
}) {
  const group = useRef<THREE.Group>(null);
  // con un piso abierto, solo su planta recibe toques: la fachada oculta y los pisos de encima
  // (casi transparentes) se quedaban con el clic y la habitación no abría
  const live = interactive && (state === 'idle' || state === 'hovered');
  // atenuado o retirado no proyecta sombra: con opacidad baja igual oscurecía la planta abierta
  const castsShadow = shadows && state !== 'dimmed' && state !== 'gone';
  /** la fachada del piso (todo menos la losa y la planta): se oculta del todo cuando se retira */
  const facadeRef = useRef<THREE.Group>(null);
  const hasPlan = Boolean(floorPlan);
  // la planta amoblada se arma en tiempo libre después del arranque (no en la carga inicial)
  const [planIdle, setPlanIdle] = useState(false);
  useEffect(() => {
    if (!hasPlan) return;
    const run = () => setPlanIdle(true);
    const idle = 'requestIdleCallback' in window;
    const id = idle
      ? window.requestIdleCallback(run, { timeout: 2500 + floor.order * 600 })
      : window.setTimeout(run, 2000 + floor.order * 400);
    return () => (idle ? window.cancelIdleCallback(id) : window.clearTimeout(id));
  }, [hasPlan, floor.order]);
  const planMounted = planIdle || state === 'selected';
  const yBase = (floor.order - 1) * frame.floorHeight;
  const parts = useMemo(
    () => floorParts(building, floor.order, frame.floorHeight, unitAt, balconyAt),
    [building, floor.order, frame.floorHeight, unitAt, balconyAt],
  );
  const slab = useMemo(() => slabGeometry(scaled(building.footprint as Pt[], 0.18), SLAB), [building.footprint]);
  const clad = useMerged(parts.clad, tex.clad.tile, yBase);
  const concrete = useMerged(parts.concrete, tex.concrete.tile, yBase);
  const frameGeo = useMerged(parts.frame, 1, 0);
  const glass = useMerged(parts.glass, 1, 0);
  const rail = useMerged(parts.rail, 1, 0);
  const green = useMerged(parts.green, 1, 0);
  const windowGeo = useMemo(() => buildWindowGeometry(parts.windows), [parts.windows]);
  const glowGeo = useMemo(() => buildGlowGeometry(parts.windows), [parts.windows]);
  const mats = useMemo(() => makeMaterials(tex, light), [tex, light]);
  const nightFacade = useRef<boolean | null>(null);
  // con la fachada horneada, las piezas opacas por código no se dibujan (siguen recibiendo el mouse)
  useEffect(() => {
    const parts = [mats.clad, mats.concrete, mats.frame, mats.green, mats.slab];
    for (const m of parts) m.visible = !baked || (m === mats.slab && !baked.losa);
    nightFacade.current = null;
    return () => {
      for (const m of parts) m.visible = true;
    };
  }, [baked, mats]);
  // la horneada trae el sol de día pintado (sombras de los marcos, balcones y aleros): de noche se
  // veía el sol en plena noche ("las sombras de las ventanas se ven mal", Jacobo 2026-11-16). De
  // noche se dibuja la fachada por código, sin sol, y la horneada se oculta; el cambio es a mitad
  // del paso de día a noche, cuando ya está oscuro, y no se nota
  useFrame(() => {
    if (!baked) return;
    const nightNow = light.uNight.value >= 0.5;
    if (nightFacade.current === nightNow) return;
    nightFacade.current = nightNow;
    for (const m of [baked.fachadaMat, baked.losaMat]) if (m) m.visible = !nightNow;
    for (const m of [mats.clad, mats.concrete, mats.frame, mats.green]) m.visible = nightNow;
    mats.slab.visible = nightNow || !baked.losa;
  });
  // horneada de día: de noche se oscurece con la luz del visor; bajo el puntero se entibia
  useFrame(() => {
    if (!baked) return;
    const n = light.uNight.value;
    for (const m of [baked.fachadaMat, baked.losaMat]) {
      if (!m) continue;
      // de noche la fachada horneada se oscurece menos: con 0,82 casi no se veía el edificio
      m.color.copy(WHITE).lerp(NIGHT_TINT, n * 0.66);
      if (state === 'hovered') m.color.lerp(WARM_HOVER, 0.25);
    }
  });

  // ladrillo real cuando llega (carga progresiva)
  useEffect(() => {
    if (!cladMaps) return;
    const m = mats.clad;
    m.map = cladMaps.map;
    m.normalMap = cladMaps.normalMap;
    m.normalScale.set(0.9, 0.9);
    m.aoMap = cladMaps.arm;
    m.roughnessMap = cladMaps.arm;
    m.roughness = 1;
    m.bumpMap = null;
    m.color.setRGB(1.22, 1.0, 0.88);
    m.needsUpdate = true;
  }, [cladMaps, mats]);

  useEffect(() => {
    if (!linen) return;
    mats.windows.uniforms.uLinen!.value = linen;
    mats.windows.uniforms.uHasLinen!.value = 1;
  }, [linen, mats]);

  useLayoutEffect(() => {
    const gone = state === 'gone';
    const dim = state === 'dimmed' || gone;
    const fade = gone ? 0 : 0.08;
    const selected = state === 'selected';
    const lifted = state === 'hovered' || selected;
    const d = reduced ? 0 : 1.2;
    // con movimiento reducido, el cambio ocurre cuando el fundido está en negro (no antes)
    const rd = reduced ? REDUCED_FADE_OUT : 0;
    const ease = 'power2.inOut';
    const g = group.current;
    if (g && !gone) g.visible = true;
    // al entrar a una habitación el cajón se queda afuera: se desvanece con todo, sin volver a meterse
    if (g && !gone) {
      // cajón: el piso elegido sale con desaceleración (después de que el anterior entra) y vuelve a entrar
      gsap.to(g.position, {
        x: selected ? pullDir[0] * FLOOR_PULL : 0,
        z: selected ? pullDir[1] * FLOOR_PULL : 0,
        duration: reduced ? 0 : selected ? 1.05 : 0.55,
        delay: reduced ? rd : selected ? 0.35 : 0,
        ease: selected ? 'power3.out' : 'power2.in',
        overwrite: true,
      });
    }
    // planta del piso: con el cajón afuera, la fachada de este piso se retira (queda la losa).
    // Retirada, se oculta: con opacidad 0 seguía escribiendo profundidad y tapaba a ratos la planta
    const cutaway = selected && hasPlan;
    // horneada: la fachada se retira mientras el cajón sale (por dentro quedó oscura en Blender)
    const cutDelay = baked ? 0.45 : 1.1;
    const fg = facadeRef.current;
    if (fg && !cutaway) fg.visible = true;
    for (const key of Object.keys(BASE_OPACITY) as (keyof typeof BASE_OPACITY)[]) {
      const mat = mats[key];
      const keep = key === 'slab';
      gsap.to(mat, {
        opacity: dim ? BASE_OPACITY[key] * fade : cutaway && !keep ? 0 : BASE_OPACITY[key],
        // al entrar a una habitación el piso se va desde el principio, cruzándose con la maqueta
        // durante el vuelo (antes esperaba 0,55 s y se veía un salto; Jacobo, 2026-12-02)
        // la losa (clara) se va enseguida: sobre el fondo oscuro, a medio desvanecer se veía como un plano blanco
        duration: gone ? (keep ? 0.08 : d * 0.55) : d * 0.7,
        delay: reduced ? rd : gone ? (keep ? 0 : 0.1) : cutaway ? cutDelay : 0,
        ease,
        overwrite: true,
        onComplete:
          gone && key === 'clad'
            ? () => g && (g.visible = false)
            : cutaway && key === 'clad'
              ? () => fg && (fg.visible = false)
              : undefined,
      });
      if (key !== 'glass' && key !== 'rail') mat.depthWrite = !dim && !(cutaway && !keep);
    }
    for (const m of [mats.windows, mats.glow]) {
      gsap.to(m.uniforms.uOpacity!, {
        value: dim ? fade : cutaway ? 0 : 1,
        duration: d * 0.7,
        delay: reduced ? rd : cutaway ? cutDelay : 0,
        ease,
        overwrite: true,
      });
      m.depthWrite = m === mats.windows ? !dim && !cutaway : false;
    }
    // la fachada horneada sigue al ladrillo y la losa horneada a la losa
    const bakedTo = (m: THREE.MeshBasicMaterial | undefined, keep: boolean) => {
      if (!m) return;
      gsap.to(m, {
        opacity: dim ? fade : cutaway && !keep ? 0 : 1,
        // al entrar a una habitación el piso se va desde el principio, cruzándose con la maqueta
        // durante el vuelo (antes esperaba 0,55 s y se veía un salto; Jacobo, 2026-12-02)
        duration: gone ? (keep ? 0.08 : d * 0.55) : d * 0.7,
        delay: reduced ? rd : gone ? (keep ? 0 : 0.1) : cutaway ? cutDelay : 0,
        ease,
        overwrite: true,
      });
      m.depthWrite = !dim && !(cutaway && !keep);
    };
    bakedTo(baked?.fachadaMat, false);
    bakedTo(baked?.losaMat, true);
    // señal visible de "esto se puede tocar": el piso bajo el puntero se entibia
    const hot = state === 'hovered';
    mats.clad.emissive.set(hot ? '#5a3a1a' : '#000000');
    mats.concrete.emissive.set(hot ? '#3a2a18' : '#000000');
    const slabColor = new THREE.Color(lifted ? colors.accent : '#d4cfc6');
    gsap.to(mats.slab.color, { r: slabColor.r, g: slabColor.g, b: slabColor.b, duration: 0.25, overwrite: true });
  }, [state, reduced, mats, colors, pullDir, hasPlan, baked]);

  const slotAt = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    const geo = (e.object as THREE.Mesh).geometry;
    const face = e.faceIndex ?? -1;
    if (face < 0) return -1;
    const vi = geo.index ? geo.index.getX(face * 3) : face * 3;
    return Math.round(geo.getAttribute('aRoom').getZ(vi));
  };

  return (
    <group
      ref={group}
      name={`piso-${floor.id}`}
      onPointerOver={
        interactive
          ? (e: ThreeEvent<PointerEvent>) => {
              // sobre la planta del piso abierto manda la planta (sus habitaciones)
              if (!live && overOpenPlan(e)) return;
              e.stopPropagation();
              onHover(floor.id);
              document.body.style.cursor = 'pointer';
            }
          : undefined
      }
      onPointerOut={
        interactive
          ? () => {
              onHover(null);
              document.body.style.cursor = '';
            }
          : undefined
      }
      onClick={
        interactive
          ? (e: ThreeEvent<MouseEvent>) => {
              if (!live && overOpenPlan(e)) return;
              e.stopPropagation();
              onSelect(floor.id);
            }
          : undefined
      }
    >
      <group position={[0, yBase, 0]}>
        <mesh name="h-losa" geometry={slab} material={mats.slab} castShadow={castsShadow} receiveShadow={shadows} />
        {baked?.losa ? <primitive object={baked.losa} position-y={-yBase} /> : null}
        <group ref={facadeRef}>
          {baked?.fachada ? <primitive object={baked.fachada} position-y={-yBase} /> : null}
          {clad ? <mesh name="h-fachada" geometry={clad} material={mats.clad} castShadow={castsShadow} receiveShadow={shadows} /> : null}
          {concrete ? (
            <mesh name="h-fachada" geometry={concrete} material={mats.concrete} castShadow={castsShadow} receiveShadow={shadows} />
          ) : null}
          {frameGeo ? <mesh name="h-fachada" geometry={frameGeo} material={mats.frame} castShadow={castsShadow} /> : null}
          {windowGeo ? (
            <mesh
              geometry={windowGeo}
              material={mats.windows}
              onPointerMove={
                live
                  ? (e: ThreeEvent<PointerEvent>) => {
                      const slot = slotAt(e);
                      onUnitHover(slot >= 0 ? slot : null, e.nativeEvent.clientX, e.nativeEvent.clientY);
                    }
                  : undefined
              }
              onPointerLeave={live ? () => onUnitHover(null, 0, 0) : undefined}
              onClick={
                live
                  ? (e: ThreeEvent<MouseEvent>) => {
                      const slot = slotAt(e);
                      if (slot >= 0) {
                        e.stopPropagation();
                        onUnitSelect(slot, e.nativeEvent.clientX, e.nativeEvent.clientY);
                      }
                    }
                  : undefined
              }
            />
          ) : null}
          {glass ? <mesh geometry={glass} material={mats.glass} renderOrder={2} raycast={noRaycast} /> : null}
          {glowGeo ? <mesh geometry={glowGeo} material={mats.glow} renderOrder={4} raycast={noRaycast} /> : null}
          {rail ? <mesh geometry={rail} material={mats.rail} renderOrder={3} raycast={noRaycast} /> : null}
          {green ? <mesh name="h-fachada" geometry={green} material={mats.green} castShadow={castsShadow} /> : null}
        </group>
        {floorPlan && planMounted ? (
          <FloorPlanModel
            plan={floorPlan.plan}
            spaces={floorPlan.spaces}
            position={[frame.center[0], SLAB, frame.center[1]]}
            visible={state === 'selected'}
            hovered={planHovered}
            reduced={reduced}
            shadows={shadows}
            light={light}
            onHover={onPlanHover}
            onSelect={onPlanSelect}
            name={`planta-${floor.id}`}
            leaving={state === 'gone'}
            realista={planRealista ? floorPlan.realista : undefined}
          />
        ) : null}
      </group>
    </group>
  );
}

/** Letrero del hotel en la marquesina: textura con el nombre y emisivo de noche. */
function useSignTextures(name: string) {
  const [fontReady, setFontReady] = useState(false);
  useEffect(() => {
    let alive = true;
    document.fonts?.ready.then(() => alive && setFontReady(true));
    return () => {
      alive = false;
    };
  }, []);
  return useMemo(() => {
    const W = 1024;
    const H = 160;
    const family =
      getComputedStyle(document.documentElement).getPropertyValue('--font-instrument-serif').trim() || 'Georgia, serif';
    const make = (bg: string, fg: string) => {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `400 ${H * 0.62}px ${family}`;
      const text = name.toUpperCase().split('').join(' ');
      ctx.fillText(text, W / 2, H * 0.54);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
    return { map: make('#2d261f', '#e9dcc4'), emissive: make('#000000', '#ffd9a0'), key: fontReady };
  }, [name, fontReady]);
}

function Entrance({
  building,
  frame,
  brandName,
  shadows,
  light,
}: {
  building: Building;
  frame: BuildingFrame;
  brandName: string;
  shadows: boolean;
  light: LightUniforms;
}) {
  const pts = building.footprint as Pt[];
  const e = edgesOf(pts)[frontEdgeIndex(pts)]!;
  const glassTop = frame.floorHeight - 0.7;
  const canopyW = Math.min(7, e.length * 0.45);
  const sign = useSignTextures(brandName);
  const mats = useMemo(
    () => ({
      sign: new THREE.MeshStandardMaterial({
        map: sign.map,
        emissiveMap: sign.emissive,
        emissive: new THREE.Color('#ffcf94'),
        emissiveIntensity: 0.2,
        roughness: 0.5,
        metalness: 0.3,
      }),
      sconce: new THREE.MeshStandardMaterial({ color: '#f3e3c8', emissive: new THREE.Color('#ffcf94'), emissiveIntensity: 0.4 }),
      door: new THREE.MeshStandardMaterial({ color: '#1f2224', roughness: 0.4, metalness: 0.7 }),
      planter: new THREE.MeshStandardMaterial({ color: '#4a4744', roughness: 0.8 }),
      plant: new THREE.MeshStandardMaterial({ color: '#3f5a30', roughness: 1 }),
      canopy: new THREE.MeshStandardMaterial({ color: '#2d261f', roughness: 0.55, metalness: 0.5 }),
    }),
    [sign],
  );
  useFrame(() => {
    const n = light.uNight.value;
    mats.sign.emissiveIntensity = 0.25 + n * 2.2;
    mats.sconce.emissiveIntensity = 0.5 + n * 3.5;
  });

  const residential = building.style?.ground === 'residencial';
  const pieces = useMemo(() => {
    const at = (t: number, off: number, y: number, w: number, h: number, d: number) => onEdge(e, t, off, y, w, h, d);
    if (residential) {
      // edificio residencial (D-059): solo una placa con el nombre sobre la puerta pequeña y un aplique
      const bays = bayCount(e.length);
      const bw = e.length / bays;
      const door = (residentialGround(bays, building.style?.groundBays).indexOf('puerta') + 0.5) * bw;
      return {
        canopy: null,
        sign: at(door, 0.06, 2.5, 1.5, 0.26, 0.04),
        door: null,
        sconces: mergeBoxes([at(door + 0.95, 0.1, 2.1, 0.14, 0.32, 0.12)]),
        planters: null,
        plants: [],
      };
    }
    const mid = e.length / 2;
    return {
      canopy: mergeBoxes([at(mid, 1.25, glassTop + 0.1, canopyW, 0.14, 2.5)]),
      sign: at(mid, 2.5, glassTop + 0.28, canopyW * 0.86, 0.42, 0.05),
      door: mergeBoxes([
        at(mid, RECESS + 0.03, (SLAB + glassTop) / 2, 0.08, glassTop - SLAB, 0.1),
        at(mid - 1.1, RECESS + 0.03, (SLAB + glassTop) / 2, 0.08, glassTop - SLAB, 0.1),
        at(mid + 1.1, RECESS + 0.03, (SLAB + glassTop) / 2, 0.08, glassTop - SLAB, 0.1),
        at(mid, RECESS + 0.03, glassTop - 0.45, 2.3, 0.06, 0.1),
        at(mid - 0.55, RECESS + 0.05, 1.15, 0.03, 0.5, 0.06),
        at(mid + 0.55, RECESS + 0.05, 1.15, 0.03, 0.5, 0.06),
      ]),
      sconces: mergeBoxes([at(mid - 1.7, 0.12, 2.05, 0.16, 0.42, 0.14), at(mid + 1.7, 0.12, 2.05, 0.16, 0.42, 0.14)]),
      planters: mergeBoxes([at(mid - 2.6, 0.75, 0.38, 0.9, 0.76, 0.9), at(mid + 2.6, 0.75, 0.38, 0.9, 0.76, 0.9)]),
      plants: [at(mid - 2.6, 0.75, 1.15, 0, 0, 0), at(mid + 2.6, 0.75, 1.15, 0, 0, 0)],
    };
  }, [e, glassTop, canopyW, residential, building.style?.groundBays]);

  return (
    <group>
      {pieces.canopy ? <mesh geometry={pieces.canopy} material={mats.canopy} castShadow={shadows} receiveShadow={shadows} /> : null}
      <mesh position={[pieces.sign.x, pieces.sign.y, pieces.sign.z]} rotation-y={pieces.sign.rotY} material={mats.sign}>
        <boxGeometry args={[pieces.sign.w, pieces.sign.h, pieces.sign.d]} />
      </mesh>
      {pieces.door ? <mesh geometry={pieces.door} material={mats.door} /> : null}
      {pieces.sconces ? <mesh geometry={pieces.sconces} material={mats.sconce} /> : null}
      {pieces.planters ? <mesh geometry={pieces.planters} material={mats.planter} castShadow={shadows} /> : null}
      {pieces.plants.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, p.z]} scale={[0.62, 0.8, 0.62]} material={mats.plant} castShadow={shadows}>
          <icosahedronGeometry args={[1, 2]} />
        </mesh>
      ))}
    </group>
  );
}

/** Bañadores de luz en la fachada (solo de noche): planos aditivos con degradé vertical. */
function Uplights({ building, light }: { building: Building; light: LightUniforms }) {
  const geo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    // los bañadores suben hasta ~60 % del edificio (antes 9 m fijos: arriba quedaba oscuro)
    const tall = Math.max(9, building.floors * (building.floorHeightM ?? 3) * 0.6);
    for (const e of edgesOf(building.footprint as Pt[])) {
      const bays = bayCount(e.length);
      const bw = e.length / bays;
      for (let b = 0; b <= bays; b++) {
        const box = onEdge(e, b * bw, 0.26, tall / 2, 1.7, tall, 0);
        const g = new THREE.PlaneGeometry(box.w, box.h);
        g.rotateY(facing(e));
        g.translate(box.x, box.y, box.z);
        parts.push(g);
      }
    }
    const merged = mergeGeometriesSafe(parts);
    parts.forEach((p) => p.dispose());
    return merged;
  }, [building]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uNight: light.uNight },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: /* glsl */ `
          uniform float uNight;
          varying vec2 vUv;
          void main() {
            float x = abs(vUv.x - 0.5) * 2.0;
            float a = pow(1.0 - vUv.y, 1.2) * (1.0 - x * x) * 0.62 * uNight;
            gl_FragColor = vec4(vec3(1.0, 0.78, 0.5) * a, 1.0);
          }
        `,
      }),
    [light],
  );
  if (!geo) return null;
  return <mesh geometry={geo} material={mat} renderOrder={5} raycast={noRaycast} />;
}

const mergeGeometriesSafe = (parts: THREE.BufferGeometry[]) => (parts.length ? mergeGeometries(parts, false) : null);

function Roof({
  building,
  frame,
  tex,
  dimmed,
  gone = false,
  shadows,
  baked,
  light,
  topFloor,
  interactive = false,
  onHover,
  onSelect,
}: {
  building: Building;
  frame: BuildingFrame;
  tex: SharedTextures;
  dimmed: boolean;
  gone?: boolean;
  shadows: boolean;
  baked?: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial };
  light: LightUniforms;
  /** el último piso: tocar la cubierta lo abre (Jacobo, 2026-11-26: "no me deja tocar el piso 15";
   *  desde arriba, lo que más se ve del último piso es su cubierta, que no hacía nada) */
  topFloor?: string;
  interactive?: boolean;
  onHover?: (id: string | null) => void;
  onSelect?: (id: string) => void;
}) {
  const footprint = building.footprint as Pt[];
  const roof = useMemo(() => slabGeometry(scaled(footprint, 0.3), 0.4), [footprint]);
  const mats = useMemo(
    () => ({
      concrete: new THREE.MeshStandardMaterial({
        map: tex.concrete.map,
        bumpMap: tex.concrete.bump,
        bumpScale: tex.concrete.bumpScale,
        roughness: 0.9,
        transparent: true,
      }),
      roof: new THREE.MeshStandardMaterial({ color: '#b9b3aa', roughness: 0.95, transparent: true }),
      wood: new THREE.MeshStandardMaterial({ color: '#7b5a3e', roughness: 0.8, transparent: true }),
      rail: new THREE.MeshStandardMaterial({
        color: '#c9dad8',
        roughness: 0.05,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      }),
    }),
    [tex],
  );
  useLayoutEffect(() => {
    for (const [k, m] of Object.entries(mats)) {
      const base = k === 'rail' ? 0.3 : 1;
      gsap.to(m, { opacity: gone ? 0 : dimmed ? base * 0.08 : base, duration: 0.8, overwrite: true });
      if (k !== 'rail') m.depthWrite = !dimmed && !gone;
    }
    if (baked) {
      gsap.to(baked.mat, { opacity: gone ? 0 : dimmed ? 0.08 : 1, duration: 0.8, overwrite: true });
      baked.mat.depthWrite = !dimmed && !gone;
    }
    for (const m of [mats.roof, mats.concrete, mats.wood]) m.visible = !baked;
  }, [dimmed, gone, mats, baked]);
  // la cubierta horneada también se oscurece de noche
  useFrame(() => {
    if (baked) {
      baked.mat.color.copy(WHITE).lerp(NIGHT_TINT, light.uNight.value * 0.66);
      // como la fachada: la cubierta horneada trae el sol de día; de noche queda la de código
      const day = light.uNight.value < 0.5;
      baked.mesh.visible = day;
      for (const m of [mats.roof, mats.concrete, mats.wood]) m.visible = !day;
    }
  });

  const { parapet, beams, rails } = useMemo(() => {
    const edges = edgesOf(scaled(footprint, 0.3));
    const parapet = edges.map((e) => onEdge(e, e.length / 2, -0.12, 0.4 + 0.45, e.length, 0.9, 0.24));
    const rails = edges.map((e) => onEdge(e, e.length / 2, -0.12, 0.4 + 1.25, e.length, 0.7, 0.03));
    const [cx, cz] = frame.center;
    const beams: Box[] = [];
    if (building.style?.roof === 'plana') return { parapet, beams, rails };
    const span = frame.width * 0.5;
    const zc = cz - frame.depth * 0.15;
    const dz = frame.depth * 0.42;
    for (let i = 0; i < 11; i++) {
      beams.push({ x: cx - span / 2 + (i * span) / 10, y: 3.2, z: zc, w: 0.1, h: 0.22, d: dz, rotY: 0 });
    }
    for (const sx of [-1, 1]) {
      beams.push({ x: cx + (sx * span) / 2, y: 3.0, z: zc, w: 0.18, h: 0.25, d: dz + 0.4, rotY: 0 });
      for (const sz of [-1, 1]) {
        beams.push({ x: cx + (sx * span) / 2, y: 1.7, z: zc + (sz * dz) / 2, w: 0.18, h: 2.8, d: 0.18, rotY: 0 });
      }
    }
    return { parapet, beams, rails };
  }, [footprint, frame, building.style?.roof]);

  const parapetGeo = useMemo(() => mergeBoxes(parapet, tex.concrete.tile, frame.height), [parapet, tex, frame.height]);
  const beamGeo = useMemo(() => mergeBoxes(beams), [beams]);
  const railGeo = useMemo(() => mergeBoxes(rails), [rails]);

  const live = interactive && !dimmed && !gone && !!topFloor;
  return (
    <group
      position={[0, frame.height, 0]}
      onPointerOver={
        live
          ? (e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              onHover?.(topFloor!);
              document.body.style.cursor = 'pointer';
            }
          : undefined
      }
      onPointerOut={
        live
          ? () => {
              onHover?.(null);
              document.body.style.cursor = '';
            }
          : undefined
      }
      onClick={
        live
          ? (e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              onSelect?.(topFloor!);
            }
          : undefined
      }
    >
      <mesh name="h-cubierta" geometry={roof} material={mats.roof} castShadow={shadows && !dimmed && !gone} receiveShadow={shadows} />
      {parapetGeo ? (
        <mesh name="h-cubierta" geometry={parapetGeo} material={mats.concrete} castShadow={shadows && !dimmed && !gone} receiveShadow={shadows} />
      ) : null}
      {beamGeo ? <mesh name="h-cubierta" geometry={beamGeo} material={mats.wood} castShadow={shadows && !dimmed && !gone} /> : null}
      {railGeo ? <mesh geometry={railGeo} material={mats.rail} renderOrder={3} raycast={noRaycast} /> : null}
      {baked ? <primitive object={baked.mesh} position-y={-frame.height} /> : null}
    </group>
  );
}

export function BuildingModel({
  building,
  frame,
  floors,
  brandName,
  units,
  light,
  cladMaps,
  linen,
  selectedId,
  gone = false,
  isolate = false,
  hoveredId,
  pullDir,
  colors,
  reduced,
  interactive,
  shadows,
  onHover,
  onSelect,
  onUnitHover,
  onUnitSelect,
  floorPlans,
  planRealista,
  planHovered = null,
  onPlanHover = () => {},
  onPlanSelect = () => {},
  realista,
}: Props & { realista?: string }) {
  const cladding = building.style?.cladding ?? 'estuco';
  // fachada horneada (Premium): una pieza por piso y la cubierta
  const [baked, setBaked] = useState<{ floors: Record<string, BakedFloor>; roof?: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial } } | null>(null);
  useEffect(() => {
    if (!realista) return;
    let alive = true;
    markLoading(10000);
    void (async () => {
      const gltf = await loadGltf(realista);
      if (!alive || !gltf) return;
      const floorsOut: Record<string, BakedFloor> = {};
      let roof: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial } | undefined;
      gltf.scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const src = mesh.material as THREE.MeshStandardMaterial;
        // sin la curva del visor: la luz ya viene horneada con la de Blender
        const mat = new THREE.MeshBasicMaterial({ map: src.map, transparent: true, toneMapped: false });
        mesh.material = mat;
        mesh.raycast = noRaycast;
        // se identifica por el nodo ("piso-<id>-fachada") o, en GLB viejos, por el material
        // ("horneado-piso-<id>-fachada"). Con el atlas (todas las piezas comparten una imagen) el
        // optimizador puede unir materiales iguales, así que el nombre del nodo va primero.
        const clean = (n: string) => n.replace(/^horneado-/, '').replace(/[._]\d+$/, '');
        const byNode = clean(mesh.name || '');
        const name = /^(piso-.+-(fachada|losa)|cubierta)/.test(byNode) ? byNode : clean(src.name || mesh.name || '');
        const m = name.match(/^piso-(.+)-(fachada|losa)$/);
        if (m) {
          const id = m[1]!;
          const f = floorsOut[id] ?? (floorsOut[id] = {});
          if (m[2] === 'fachada') {
            outerShell(mesh.geometry);
            Object.assign(f, { fachada: mesh, fachadaMat: mat });
          }
          else Object.assign(f, { losa: mesh, losaMat: mat });
        } else if (name.startsWith('cubierta')) roof = { mesh, mat };
      });
      setBaked({ floors: floorsOut, roof });
    })();
    return () => {
      alive = false;
    };
  }, [realista]);
  const tex = useMemo<SharedTextures>(
    () => ({
      clad: cladding === 'ladrillo' ? brickTexture() : cladding === 'concreto' ? concreteTexture(17) : stuccoTexture(3, '#d6c8b0'), // estuco color arena: cerca de la piedra de la foto de portada
      concrete: concreteTexture(),
      atlas: interiorAtlas(),
    }),
    [cladding],
  );
  const { unitAt, balconyAt } = useMemo(() => {
    const unitAt = new Map<string, number>();
    const balconyAt = new Set<string>();
    for (const u of units) {
      for (const w of u.windows) unitAt.set(`${u.order}|${w.edge}|${w.window}`, u.slot);
      if (u.balcony) balconyAt.add(`${u.order}|${u.balcony.edge}|${u.balcony.window}`);
    }
    return { unitAt, balconyAt };
  }, [units]);
  const plinth = useMemo(() => slabGeometry(scaled(building.footprint as Pt[], 0.9), 0.2), [building.footprint]);
  const plinthMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#9a948a', roughness: 0.9 }), []);
  const catcher = useMemo(() => new THREE.ShadowMaterial({ opacity: 0.32, transparent: true }), []);
  const [cx, cz] = frame.center;

  // cuando el edificio se va (maqueta en primer plano), tras el fundido se oculta todo:
  // un objeto con opacidad 0 sigue proyectando sombra y ocupando el plano
  const root = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const g = root.current;
    if (!g) return;
    if (!gone) {
      g.visible = true;
      return;
    }
    const call = gsap.delayedCall(reduced ? REDUCED_FADE_OUT : 1.7, () => {
      g.visible = false;
    });
    return () => {
      call.kill();
    };
  }, [gone, reduced]);

  return (
    <group ref={root} name="edificio">
      {/* recibe la sombra del edificio sobre el fondo congelado; con el piso aislado no hay suelo:
          quedaban la sombra del piso y la placa del lote flotando sobre el estudio */}
      {shadows && !(isolate && selectedId) ? (
        <mesh rotation-x={-Math.PI / 2} position={[cx, 0.02, cz]} material={catcher} receiveShadow raycast={noRaycast}>
          <planeGeometry args={[160, 160]} />
        </mesh>
      ) : null}
      {isolate && selectedId ? null : <mesh geometry={plinth} material={plinthMat} position={[0, -0.18, 0]} receiveShadow={shadows} />}
      {floors.map((f) => (
        <Floor
          key={f.id}
          floor={f}
          building={building}
          frame={frame}
          tex={tex}
          light={light}
          cladMaps={cladding === 'ladrillo' ? cladMaps : null}
          linen={linen}
          colors={colors}
          state={
            gone ? 'gone' : selectedId ? (f.id === selectedId ? 'selected' : isolate ? 'gone' : 'dimmed') : f.id === hoveredId ? 'hovered' : 'idle'
          }
          unitAt={unitAt}
          balconyAt={balconyAt}
          pullDir={pullDir}
          reduced={reduced}
          interactive={interactive && !gone}
          shadows={shadows}
          onHover={onHover}
          onSelect={onSelect}
          onUnitHover={onUnitHover}
          onUnitSelect={onUnitSelect}
          floorPlan={floorPlans?.[f.id]}
          planRealista={planRealista}
          baked={realista ? baked?.floors[f.id] : undefined}
          planHovered={planHovered}
          onPlanHover={onPlanHover}
          onPlanSelect={onPlanSelect}
        />
      ))}
      {selectedId || gone ? null : <Entrance building={building} frame={frame} brandName={brandName} shadows={shadows} light={light} />}
      {selectedId || gone ? null : <Uplights building={building} light={light} />}
      <Roof
        building={building}
        frame={frame}
        tex={tex}
        dimmed={selectedId !== null}
        gone={gone || (isolate && selectedId !== null)}
        shadows={shadows}
        baked={realista ? baked?.roof : undefined}
        light={light}
        topFloor={[...floors].sort((a, b) => b.order - a.order)[0]?.id}
        interactive={interactive && !gone}
        onHover={onHover}
        onSelect={onSelect}
      />
    </group>
  );
}

/** El puntero está sobre la planta del piso abierto (marcada con userData.floorPlan). */
function overOpenPlan(e: ThreeEvent<PointerEvent | MouseEvent>) {
  return e.intersections.some((i) => {
    for (let o: THREE.Object3D | null = i.object; o; o = o.parent) if (o.userData.floorPlan === true) return true;
    return false;
  });
}

