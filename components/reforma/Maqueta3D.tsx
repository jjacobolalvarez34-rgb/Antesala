'use client';

import { Html, OrbitControls, PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import gsap from 'gsap';
import { Camera } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import type { AmbienteReforma, PlanoReforma, Segmento } from '@/lib/reforma-types';

import { COLORES, construirAcabados, texturaPiso, tonoPiso, uvCaja } from './acabados';
import { altoAmbiente, PISO_M } from './campus';
import { areaM2, centro, limites } from './geo';
import { ExportarMaqueta } from './ExportarMaqueta';
import s from './reforma.module.css';

/**
 * La maqueta de la reforma (2026-12-19, docs/ZAVALIA.md): entra el plano en 2D desde arriba (líneas
 * marfil sobre azul noche) y en ~3 s las paredes suben a 2,6 m mientras la cámara se inclina a una
 * vista de maqueta. Paredes marfil mate, piso de un tono cálido, sin techo ni muebles; lo único
 * especial son las mamparas de vidrio con marco negro. GSAP para la cámara (regla 8).
 */

const ALTO = 2.6;
const S = 0.01; // cm → m
const MARFIL = '#F1EEE7';
const PISO = '#C2AE90';
const CHAMPAN = new THREE.Color('#D2B88C');
// un piso con textura (pasto, cancha) se enciende aclarándose: el champaña sobre el verde se veía oliva
const CLARO = new THREE.Color('#FFF4DE');

type Modo = '3d' | 'plano';

interface Ctl {
  target: THREE.Vector3;
  enabled: boolean;
  enableRotate: boolean;
  autoRotate: boolean;
  autoRotateSpeed: number;
  update: () => void;
  addEventListener: (t: string, f: () => void) => void;
  removeEventListener: (t: string, f: () => void) => void;
}

/** Varios ambientes que se tocan como uno (las zonas de un colegio); el nombre va sobre el primero. */
export interface ZonaMaqueta {
  id: string;
  nombre: string;
  ambientes: string[];
  /** está dentro de otra zona (los espacios de una facultad): su nombre aparece al entrar a ella */
  padre?: string;
}

interface Grupo {
  id: string;
  nombre: string;
  medidas?: string;
  padre?: string;
  /** los que se ven al escogerlo: los suyos y los de las zonas que tiene adentro */
  amb: AmbienteReforma[];
  /** solo los suyos: los que se tocan y se encienden */
  propios: AmbienteReforma[];
}

export interface MaquetaProps {
  plano: PlanoReforma;
  /** sin zonas, cada ambiente con nombre se toca solo (Zavalía); con zonas, los ids de activo/enfocado/conFotos son de zona */
  zonas?: ZonaMaqueta[];
  conFotos: Set<string>;
  /** encendido (tocado o con el mouse encima desde fuera) */
  activo: string | null;
  /** con panel abierto: la cámara se acerca */
  enfocado: string | null;
  modo: Modo;
  /** cambia → la cámara vuelve a la casa entera */
  vista: number;
  movil: boolean;
  onToque: (id: string) => void;
  onListo: () => void;
  /** falso mientras corre la introducción: el plano espera quieto y las paredes suben cuando pasa a verdadero */
  arrancar?: boolean;
  /** la escena ya está montada: la introducción puede irse sin dejar el azul vacío */
  onPreparada?: () => void;
  /** la cámara junto a los nombres que se tocan (falso cuando aún no hay fotos, como en el colegio) */
  icono?: boolean;
}

export default function Maqueta3D(props: MaquetaProps) {
  // celulares medianos: si los cuadros por segundo caen, se dibuja a densidad 1 (menos nítido, pero fluido)
  const [dprMax, setDprMax] = useState(1.75);
  // la sombra cubre el lugar entero: para una casa como Zavalía queda igual que antes; un colegio la agranda
  const L = useMemo(() => limites(props.plano), [props.plano]);
  const k = Math.max(1, (L.w * S) / 2 / 15, (L.h * S) / 2 / 11);
  const campus = props.plano.ambientes.some((a) => a.tipo === 'campus');
  return (
    <Canvas
      className={s.lienzo}
      dpr={[1, dprMax]}
      shadows
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: 35, near: campus ? 2 : 0.5, far: Math.max(400, 5 * Math.hypot(L.w, L.h) * S), position: [0, 60, 0.01] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NoToneMapping;
        // el plano se dibuja de izquierda a derecha con un plano de corte (la entrada)
        gl.localClippingEnabled = true;
        // la casa no se mueve: la sombra se calcula solo cuando suben o bajan las paredes
        gl.shadowMap.autoUpdate = false;
      }}
    >
      {/* fondo transparente: el escenario (luz y cuadrícula de plano) lo pinta el CSS de .escena */}
      <PerformanceMonitor onDecline={() => setDprMax(1)} onFallback={() => setDprMax(1)} flipflops={3} />
      <ambientLight intensity={0.85} color="#fff8ee" />
      <hemisphereLight args={['#f5f1e8', '#2a3352', 1.0]} />
      <directionalLight
        position={[9 * k, 16 * k, 7 * k]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[props.movil ? 1024 : 2048, props.movil ? 1024 : 2048]}
        shadow-bias={-0.0004}
        shadow-radius={3}
        shadow-normalBias={campus ? 0.03 * k * (props.movil ? 2 : 1) : 0.03}
        shadow-camera-left={-17 * k}
        shadow-camera-right={17 * k}
        shadow-camera-top={13 * k}
        shadow-camera-bottom={-13 * k}
        shadow-camera-near={1}
        shadow-camera-far={60 * k}
      />
      <directionalLight position={[-8, 10, -6]} intensity={0.35} color="#c9d4ff" />
      <Escena {...props} />
      <ExportarMaqueta />
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} enablePan={false} minDistance={4} maxDistance={Math.max(140, 3 * Math.hypot(L.w, L.h) * S)} maxPolarAngle={1.3} rotateSpeed={0.6} />
    </Canvas>
  );
}

/** Asigna propiedades fuera del render (la cámara, los controles y los materiales son de three.js, no de React). */
function fijar<T extends object>(o: T, v: Partial<T>) {
  Object.assign(o, v);
}

/**
 * La distancia a la que la casa entera cabe en pantalla desde (polar, az), dejando libre arriba el
 * título y abajo los botones: se proyectan las esquinas de la caja y se busca por bisección.
 */
const EJE_Y = new THREE.Vector3(0, 1, 0);

function encuadre(
  base: THREE.PerspectiveCamera,
  ancho: number,
  alto: number,
  caja: THREE.Box3,
  polar: number,
  az: number,
  reservaArriba: number,
  reservaAbajo: number,
  reservaDerecha = 0,
) {
  const c = base.clone();
  c.aspect = ancho / alto;
  c.clearViewOffset();
  c.updateProjectionMatrix();
  const esquinas: THREE.Vector3[] = [];
  for (const x of [caja.min.x, caja.max.x])
    for (const y of [caja.min.y, caja.max.y]) for (const z of [caja.min.z, caja.max.z]) esquinas.push(new THREE.Vector3(x, y, z));
  const top = 1 - (2 * reservaArriba) / alto;
  const bottom = -1 + (2 * reservaAbajo) / alto;
  const lado = ancho < 600 ? 24 : 48;
  const izq = -1 + (2 * lado) / ancho;
  const der = 1 - (2 * (lado + reservaDerecha)) / ancho;
  const v = new THREE.Vector3();
  // se empieza mirando el centro de la caja: en un campus un salón queda lejos del origen, y de cerca
  // sus esquinas quedaban detrás de la cámara
  const objetivo = caja.getCenter(new THREE.Vector3()).setY(0);
  const medir = (r: number) => {
    v.setFromSphericalCoords(r, polar, az).add(objetivo);
    c.position.copy(v);
    c.lookAt(objetivo);
    c.updateMatrixWorld();
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const e of esquinas) {
      const q = e.clone().project(c);
      x0 = Math.min(x0, q.x);
      x1 = Math.max(x1, q.x);
      y0 = Math.min(y0, q.y);
      y1 = Math.max(y1, q.y);
    }
    return { x0, x1, y0, y1 };
  };
  let r = 40;
  // varias vueltas: el tamaño que cabe en la franja libre, y luego se corre el objetivo para centrarla
  for (let vuelta = 0; vuelta < 5; vuelta++) {
    let lo = 2;
    let hi = 1200;
    for (let i = 0; i < 26; i++) {
      const m = (lo + hi) / 2;
      const b = medir(m);
      if (b.x1 - b.x0 <= der - izq && b.y1 - b.y0 <= top - bottom) hi = m;
      else lo = m;
    }
    r = hi;
    const b = medir(r);
    const tanV = Math.tan(THREE.MathUtils.degToRad(c.fov / 2));
    const tanH = tanV * c.aspect;
    const derecha = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0);
    const arriba = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1);
    const dx = (b.x0 + b.x1) / 2 - (izq + der) / 2;
    const dy = (b.y0 + b.y1) / 2 - (top + bottom) / 2;
    objetivo.addScaledVector(derecha, dx * r * tanH).addScaledVector(arriba, dy * r * tanV);
    objetivo.y = 0;
  }
  return { r: r * 1.02, tx: objetivo.x, ty: 0, tz: objetivo.z };
}

/**
 * La sombra suave al pie de las paredes (una especie de oclusión ambiental pintada una vez): las
 * paredes en un canvas, con capas que se agrandan y se aclaran. Sin ctx.filter (Safari no lo tiene).
 */
function piePared(plano: PlanoReforma, L: ReturnType<typeof limites>, X: (x: number) => number, Z: (y: number) => number) {
  const W = L.w * S + 2;
  const H = L.h * S + 2;
  const ppm = Math.min(40, 1024 / W);
  const c = document.createElement('canvas');
  c.width = Math.round(W * ppm);
  c.height = Math.round(H * ppm);
  const ctx = c.getContext('2d');
  if (ctx) {
    for (let k = 7; k >= 1; k--) {
      const e = k * 0.07 * ppm;
      ctx.fillStyle = `rgba(6, 9, 20, ${0.055})`;
      for (const w of plano.paredes) {
        if (w.alto) continue;
        const x = (X(w.x) + W / 2) * ppm;
        const y = (Z(w.y) + H / 2) * ppm;
        ctx.fillRect(x - e, y - e, w.w * S * ppm + e * 2, w.h * S * ppm + e * 2);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Los rectángulos (x0, z0, x1, z1 en metros) de los ambientes de la zona escogida, y el aire que se deja alrededor. */
const MAX_ISLA = 24;
const AIRE_ISLA = 0.2;
type Isla = { uIslaN: { value: number }; uIslaAire: { value: number }; uIsla: { value: THREE.Vector4[] } };
const crearIsla = (): Isla => ({
  uIslaN: { value: 0 },
  uIslaAire: { value: 80 },
  uIsla: { value: Array.from({ length: MAX_ISLA }, () => new THREE.Vector4()) },
});

/**
 * Una zona puede tener varios ambientes en L o separados: la caja de corte que los encierra a todos
 * también dejaba a la vista los vecinos. Aquí se descarta lo que no cae en ninguno de los suyos.
 */
function conIsla<M extends THREE.Material>(m: M, isla: Isla | null): M {
  if (!isla) return m;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, isla);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vIsla;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvIsla = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vIsla;\nuniform int uIslaN;\nuniform float uIslaAire;\nuniform vec4 uIsla[${MAX_ISLA}];`)
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        if (uIslaN > 0) {
          bool dentro = false;
          for (int i = 0; i < ${MAX_ISLA}; i++) {
            if (i >= uIslaN) break;
            vec4 q = uIsla[i];
            if (vIsla.x > q.x - uIslaAire && vIsla.x < q.z + uIslaAire && vIsla.y > q.y - uIslaAire && vIsla.y < q.w + uIslaAire) dentro = true;
          }
          if (!dentro) discard;
        }`,
      );
  };
  return m;
}

/** Una caja a lo largo de un segmento (cm), de `s0` a `s1` m desde `a`, de `y0` a `y1` m de alto. */
function pieza(seg: Segmento, s0: number, s1: number, y0: number, y1: number, t: number, X: (x: number) => number, Z: (y: number) => number) {
  const [ax, ay] = seg.a;
  const [bx, by] = seg.b;
  const horiz = Math.abs(bx - ax) >= Math.abs(by - ay);
  const largo = (s1 - s0) as number;
  const g = horiz ? new THREE.BoxGeometry(largo, y1 - y0, t) : new THREE.BoxGeometry(t, y1 - y0, largo);
  const len = Math.hypot(bx - ax, by - ay) * S;
  const ux = ((bx - ax) * S) / len;
  const uz = ((by - ay) * S) / len;
  const m = (s0 + s1) / 2;
  g.translate(X(ax) + ux * m, (y0 + y1) / 2, Z(ay) + uz * m);
  return g;
}

function Escena({ plano, zonas, conFotos, activo, enfocado, modo, vista, movil, onToque, onListo, arrancar = true, onPreparada, icono = true }: MaquetaProps) {
  const L = useMemo(() => limites(plano), [plano]);
  const alto = (plano.alto ?? ALTO * 100) / 100;
  const grupos = useMemo<Grupo[]>(() => {
    if (!zonas) return plano.ambientes.filter((a) => a.nombre).map((a) => ({ id: a.id, nombre: a.nombre!, medidas: a.medidas, amb: [a], propios: [a] }));
    const porId = new Map(plano.ambientes.map((a) => [a.id, a]));
    const de = (z: ZonaMaqueta) => z.ambientes.map((id) => porId.get(id)).filter((a): a is AmbienteReforma => Boolean(a));
    return zonas.map((z) => ({ id: z.id, nombre: z.nombre, padre: z.padre, propios: de(z), amb: [...de(z), ...zonas.filter((h) => h.padre === z.id).flatMap(de)] }));
  }, [plano, zonas]);
  const grupoDe = useMemo(() => new Map(grupos.flatMap((g) => g.propios.map((a) => [a.id, g.id] as const))), [grupos]);
  const padreDe = useMemo(() => new Map(grupos.map((g) => [g.id, g.padre])), [grupos]);
  const conHijos = useMemo(() => new Set(grupos.flatMap((g) => (g.padre ? [g.padre] : []))), [grupos]);
  // con la maqueta entera, tocar un salón lleva a su edificio; ya adentro, lleva al salón
  const destino = (id: string) => (enfocado ? id : (padreDe.get(id) ?? id));
  const altoDe = useMemo(() => new Map(grupos.map((g) => [g.id, Math.max(...g.amb.map((a) => altoAmbiente(a, alto)))])), [grupos, alto]);
  const conCampus = plano.ambientes.some((a) => a.tipo === 'campus');
  const puntosDe = useMemo(() => {
    const m = new Map(grupos.map((g) => [g.id, g.amb.flatMap((a) => a.puntos)]));
    return (id: string) => m.get(id) ?? null;
  }, [grupos]);
  const X = useMemo(() => (x: number) => (x - L.cx) * S, [L]);
  const Z = useMemo(() => (y: number) => (y - L.cy) * S, [L]);

  // lo que anima GSAP: cuánto están levantadas las paredes y cuánto se ven los pisos
  const estado = useRef({ levantado: 0.001, pisos: 0, trazo: 0 });

  const geo = useMemo(() => {
    const muros: THREE.BufferGeometry[] = [];
    const ladrillos: THREE.BufferGeometry[] = [];
    for (const w of plano.paredes) {
      const h = (w.alto ?? alto * 100) * S;
      const g = new THREE.BoxGeometry(w.w * S, h, w.h * S);
      g.translate(X(w.x + w.w / 2), h / 2, Z(w.y + w.h / 2));
      (w.ladrillo ? ladrillos : muros).push(g);
    }
    // ventanas: antepecho, vidrio y dintel (la puerta ventana del balcón, vidrio de piso a techo)
    const vidrios: THREE.BufferGeometry[] = [];
    for (const v of plano.ventanas) {
      const len = Math.hypot(v.b[0] - v.a[0], v.b[1] - v.a[1]) * S;
      const base = v.piso ? 0 : 0.9;
      const suyo = v.ladrillo ? ladrillos : muros;
      if (!v.piso) suyo.push(pieza(v, 0, len, 0, base, 0.12, X, Z));
      suyo.push(pieza(v, 0, len, 2.25, alto, 0.12, X, Z));
      vidrios.push(pieza(v, 0, len, base, 2.25, 0.025, X, Z));
    }
    // mamparas: paneles de vidrio esmerilado con marco negro en cuadrícula (como en las fotos)
    const marcos: THREE.BufferGeometry[] = [];
    const esmerilado: THREE.BufferGeometry[] = [];
    const f = 0.045;
    for (const m of plano.mamparas) {
      const len = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]) * S;
      const n = Math.max(2, Math.round(len / 0.62));
      const pw = len / n;
      marcos.push(pieza(m, 0, len, 0, 0.06, 0.07, X, Z));
      marcos.push(pieza(m, 0, len, alto - 0.1, alto, 0.09, X, Z));
      const barras = [
        [0.85, 1.62],
        [1.2, 2.02],
        [0.6, 1.4, 2.1],
      ];
      for (let i = 0; i <= n; i++) {
        const x = Math.min(len - f / 2, Math.max(f / 2, i * pw));
        marcos.push(pieza(m, x - f / 2, x + f / 2, 0.06, alto - 0.1, 0.06, X, Z));
        if (i === n) break;
        for (const y of barras[i % 3]!) marcos.push(pieza(m, i * pw + f / 2, (i + 1) * pw - f / 2, y - 0.018, y + 0.018, 0.05, X, Z));
        esmerilado.push(pieza(m, i * pw + f / 2, (i + 1) * pw - f / 2, 0.06, alto - 0.1, 0.02, X, Z));
      }
    }
    const merge = (gs: THREE.BufferGeometry[]) => {
      if (!gs.length) return null;
      const g = mergeGeometries(gs, false);
      for (const x of gs) x.dispose();
      return g;
    };
    // un piso por ambiente (para encenderlo)
    const pisos = plano.ambientes.map((a) => {
      const sh = new THREE.Shape(a.puntos.map(([x, y]) => new THREE.Vector2(X(x), -Z(y))));
      const g = new THREE.ShapeGeometry(sh);
      g.rotateX(-Math.PI / 2);
      if (a.tipo) uvCaja(g);
      // la cancha de voleibol está dentro del patio: va un poco más arriba para que no se peleen
      if (a.tipo === 'voleibol') return { id: a.id, g, y: 0.009 };
      // en un campus todo va sobre el pasto, y se mira desde lejos: escalones de un par de centímetros
      return { id: a.id, g, y: a.tipo === 'campus' ? 0.002 : a.tipo === 'prado' ? 0.025 : conCampus ? 0.05 : 0.005 };
    });
    // la sombra de la casa sobre el azul
    const sombra = new THREE.PlaneGeometry(L.w * S + 3, L.h * S + 3);
    sombra.rotateX(-Math.PI / 2);
    const pie = new THREE.PlaneGeometry(L.w * S + 2, L.h * S + 2);
    pie.rotateX(-Math.PI / 2);
    return {
      muros: merge(muros),
      ladrillos: merge(ladrillos),
      vidrios: merge(vidrios),
      marcos: merge(marcos),
      esmerilado: merge(esmerilado),
      pisos,
      sombra,
      pie,
    };
  }, [plano, X, Z, L, alto, conCampus]);

  useEffect(
    () => () => {
      geo.muros?.dispose();
      geo.ladrillos?.dispose();
      geo.vidrios?.dispose();
      geo.marcos?.dispose();
      geo.esmerilado?.dispose();
      geo.sombra.dispose();
      geo.pie.dispose();
      for (const p of geo.pisos) p.g.dispose();
    },
    [geo],
  );

  // cuatro planos de corte hacen una caja: en la entrada, el borde derecho corre de izquierda a derecha
  // (el plano se dibuja); al escoger un ambiente, la caja se cierra sobre él y lo demás desaparece
  const cortes = useMemo(
    () => [
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), -1e3), // x ≤ derecha
      new THREE.Plane(new THREE.Vector3(1, 0, 0), 1e3), // x ≥ izquierda
      new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e3), // z ≤ frente
      new THREE.Plane(new THREE.Vector3(0, 0, 1), 1e3), // z ≥ fondo
    ] as [THREE.Plane, THREE.Plane, THREE.Plane, THREE.Plane],
    [],
  );
  const caja = useRef({ x0: -1e3, x1: 1e3, z0: -1e3, z1: 1e3 });
  // solo donde hay zonas de varios ambientes (en Zavalía cada ambiente va solo y basta la caja)
  const isla = useMemo(() => (grupos.some((g) => g.amb.length > 1) ? crearIsla() : null), [grupos]);
  const mat = useMemo(
    () => ({
      muro: conIsla(new THREE.MeshStandardMaterial({
        clippingPlanes: cortes,
        color: MARFIL,
        roughness: 0.92,
        metalness: 0,
      }), isla),
      vidrio: conIsla(new THREE.MeshStandardMaterial({
        clippingPlanes: cortes,
        color: '#a9c1d2',
        roughness: 0.15,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      }), isla),
      marco: conIsla(new THREE.MeshStandardMaterial({
        clippingPlanes: cortes,
        color: '#141414',
        roughness: 0.5,
        metalness: 0.2,
      }), isla),
      esmerilado: conIsla(new THREE.MeshStandardMaterial({
        clippingPlanes: cortes,
        color: '#e4ebee',
        emissive: '#aeb9c0',
        emissiveIntensity: 0.12,
        roughness: 0.35,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }), isla),
      sombra: conIsla(new THREE.MeshBasicMaterial({
        clippingPlanes: cortes,
        color: '#0a1124',
        transparent: true,
        opacity: 0.9,
      }), isla),
      pie: conIsla(new THREE.MeshBasicMaterial({
        clippingPlanes: cortes,
        map: piePared(plano, L, X, Z),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }), isla),
    }),
    [plano, L, X, Z, cortes, isla],
  );
  const pisoMat = useMemo(
    () =>
      new Map(
        plano.ambientes.map((a) => {
          const t = a.tipo ? texturaPiso(a, plano, movil) : null;
          let map: THREE.CanvasTexture | null = null;
          if (t) {
            map = new THREE.CanvasTexture(t.lienzo);
            map.colorSpace = THREE.SRGBColorSpace;
            map.wrapS = THREE.RepeatWrapping;
            map.wrapT = THREE.RepeatWrapping;
            map.repeat.set(...t.repetir);
            map.anisotropy = 4;
          }
          const color = map ? '#ffffff' : (tonoPiso(a.tipo) ?? PISO);
          const m = conIsla(
            new THREE.MeshStandardMaterial({
              clippingPlanes: cortes,
              color,
              map,
              roughness: 0.85,
              transparent: true,
              opacity: 0,
            }),
            isla,
          );
          return [a.id, { m, base: new THREE.Color(color), textura: Boolean(map) }] as const;
        }),
      ),
    // movil solo decide el tamaño de la textura del suelo: no se repinta al girar el celular
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plano, cortes, isla],
  );
  // muebles, canchas, árboles y cubiertas: solo en lugares con uso por ambiente (no en Zavalía)
  const acab = useMemo(() => (plano.ambientes.some((a) => a.tipo) ? construirAcabados(plano, X, Z, alto) : null), [plano, X, Z, alto]);
  const acabMat = useMemo(() => {
    if (!acab) return null;
    const std = (o: THREE.MeshStandardMaterialParameters) => conIsla(new THREE.MeshStandardMaterial({ clippingPlanes: cortes, roughness: 0.8, metalness: 0, ...o }), isla);
    return {
      muebles: new Map([...acab.muebles.keys()].map((c) => [c, std({ color: COLORES[c], metalness: c === 'metal' ? 0.3 : 0, roughness: c === 'pantalla' ? 0.4 : 0.8 })])),
      red: std({ color: '#1d2430', transparent: true, opacity: 0.45, depthWrite: false }),
      copa: std({ color: '#55764A', flatShading: true, roughness: 0.9 }),
      copaClara: std({ color: '#6E8E55', flatShading: true, roughness: 0.9 }),
      tronco: std({ color: '#6B4F36', roughness: 0.95 }),
      cubierta: std({ color: '#EEF0EE', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, roughness: 0.3 }),
      viga: std({ color: '#E9E6DF' }),
      ladrillo: std({ color: COLORES.ladrillo, roughness: 0.95 }),
    };
  }, [acab, cortes, isla]);
  useEffect(
    () => () => {
      mat.pie.map?.dispose();
      for (const m of Object.values(mat)) m.dispose();
      for (const { m } of pisoMat.values()) {
        m.map?.dispose();
        m.dispose();
      }
    },
    [mat, pisoMat],
  );
  useEffect(
    () => () => {
      if (!acab) return;
      for (const g of acab.muebles.values()) g.dispose();
      for (const g of [acab.red, acab.copas, acab.copasClaras, acab.troncos, acab.cubierta, acab.vigas]) g?.dispose();
    },
    [acab],
  );
  useEffect(
    () => () => {
      if (!acabMat) return;
      for (const m of acabMat.muebles.values()) m.dispose();
      for (const m of [acabMat.red, acabMat.copa, acabMat.copaClara, acabMat.tronco, acabMat.cubierta, acabMat.viga, acabMat.ladrillo]) m.dispose();
    },
    [acabMat],
  );

  const area = useMemo(() => new Map(grupos.map((g) => [g.id, g.amb.reduce((t, a) => t + areaM2(a), 0)])), [grupos]);
  const minArea = movil ? 6 : 3.2;
  const [hover, setHover] = useState<string | null>(null);
  const gl = useThree((st) => st.gl);
  // destino fijo para los nombres: si se montan antes de que R3F conecte los eventos, drei los muda de
  // contenedor y algunos quedan vacíos (en el celular faltaban Balcón y Living)
  const capa = useMemo(() => ({ current: gl.domElement.parentElement as HTMLElement }), [gl]);
  // OrbitControls pone touch-action: none (atrapa el dedo y no deja bajar por la página): en el
  // celular se deja el desplazamiento vertical a la página y el giro con el dedo a los lados
  useEffect(() => {
    if (!movil) return;
    const t = setTimeout(() => fijar(gl.domElement.style, { touchAction: 'pan-y' }), 50);
    return () => clearTimeout(t);
  }, [gl, movil]);
  const ultimo = useRef(-1);
  // los nombres en pantalla: si dos chocan, se esconde el de menos prioridad
  const dom = useRef(new Map<string, HTMLElement>());
  const cuadro = useRef(0);
  const muros = useRef<THREE.Group>(null);
  const etiquetas = useRef<THREE.Group>(null);
  const avisada = useRef(false);

  // al escoger un ambiente, la caja de corte se cierra sobre él: lo demás desaparece y queda solo ese
  // ambiente en 3D (como la unidad sola en los hoteles); al soltarlo, la caja se abre a la casa entera
  useEffect(() => {
    if (!geo.sombra.boundingBox) geo.sombra.computeBoundingBox();
    const bb = geo.sombra.boundingBox!;
    const casa = { x0: bb.min.x - 0.2, x1: bb.max.x + 0.2, z0: bb.min.z - 0.2, z1: bb.max.z + 0.2 };
    const c = caja.current;
    const pts = enfocado ? puntosDe(enfocado) : null;
    if (pts) {
      // si venía abierta del todo, arranca desde el borde de la casa (no desde lejos) para que se vea cerrarse
      if (c.x1 > 1e2) fijar(c, casa);
      const xs = pts.map((q) => X(q[0]));
      const zs = pts.map((q) => Z(q[1]));
      // el grueso de las paredes que lo encierran, para que se vean enteras
      const m = 0.2;
      const tw = gsap.to(c, {
        x0: Math.min(...xs) - m,
        x1: Math.max(...xs) + m,
        z0: Math.min(...zs) - m,
        z1: Math.max(...zs) + m,
        duration: 0.9,
        ease: 'power2.inOut',
      });
      return () => {
        tw.kill();
      };
    }
    if (c.x1 > 1e2) return;
    const tw = gsap.to(c, { ...casa, duration: 0.8, ease: 'power2.inOut', onComplete: () => fijar(c, { x0: -1e3, x1: 1e3, z0: -1e3, z1: 1e3 }) });
    return () => {
      tw.kill();
    };
  }, [enfocado, puntosDe, geo, X, Z]);

  // dentro de esa caja, solo los ambientes de la zona: el aire alrededor se cierra al escogerla y se abre al soltarla
  useEffect(() => {
    if (!isla) return;
    const suyos = enfocado ? (grupos.find((g) => g.id === enfocado)?.amb ?? []) : [];
    if (suyos.length) {
      // viene de la maqueta entera: arranca abierto; viene de otra zona: ya está cerca
      fijar(isla.uIslaAire, { value: isla.uIslaN.value ? 12 : 80 });
      suyos.slice(0, MAX_ISLA).forEach((a, i) => {
        const xs = a.puntos.map((q) => X(q[0]));
        const zs = a.puntos.map((q) => Z(q[1]));
        isla.uIsla.value[i]!.set(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
      });
      fijar(isla.uIslaN, { value: Math.min(MAX_ISLA, suyos.length) });
      const tw = gsap.to(isla.uIslaAire, { value: AIRE_ISLA, duration: 0.9, ease: 'power3.out' });
      return () => {
        tw.kill();
      };
    }
    if (!isla.uIslaN.value) return;
    const tw = gsap.to(isla.uIslaAire, { value: 80, duration: 0.8, ease: 'power3.in', onComplete: () => fijar(isla.uIslaN, { value: 0 }) });
    return () => {
      tw.kill();
    };
  }, [enfocado, grupos, isla, X, Z]);

  useFrame((_, dt) => {
    cuadro.current++;
    // al primer cuadro dibujado
    if (!avisada.current) {
      avisada.current = true;
      onPreparada?.();
    }
    if (cuadro.current % 6 === 0) {
      // con la maqueta entera, los edificios; dentro de uno, sus espacios; en un espacio, solo el suyo
      const escondida = (id: string) => {
        const p = padreDe.get(id);
        if (enfocado === null) return p !== undefined;
        return conHijos.has(enfocado) ? p !== enfocado : id !== enfocado;
      };
      const lista = [...dom.current.entries()].map(([id, el]) => {
        const on = id === hover || id === activo || id === enfocado;
        return {
          id,
          el,
          r: el.getBoundingClientRect(),
          prio: (on ? 1000 : 0) + (conFotos.has(id) ? 100 : 0) + (area.get(id) ?? 0),
          // los ambientes chicos sin fotos solo muestran el nombre al pasar o tocar
          chica: !on && (area.get(id) ?? 0) < minArea && !conFotos.has(id),
        };
      });
      lista.sort((a, b) => b.prio - a.prio);
      const puestos: DOMRect[] = [];
      for (const x of lista) {
        const choca = x.chica || estado.current.trazo < 0.98 || escondida(x.id) || puestos.some((q) => x.r.left < q.right + 4 && x.r.right > q.left - 4 && x.r.top < q.bottom + 2 && x.r.bottom > q.top - 2);
        // oculto también para el teclado: el foco no cae en un nombre invisible
        x.el.tabIndex = choca ? -1 : 0;
        if (choca) x.el.dataset.oculta = '';
        else {
          delete x.el.dataset.oculta;
          puestos.push(x.r);
        }
      }
    }
    const e = estado.current;
    // un poco antes y un poco después de la casa, para que empiece vacía y termine entera
    if (!geo.sombra.boundingBox) geo.sombra.computeBoundingBox();
    const bb = geo.sombra.boundingBox!;
    const c = caja.current;
    const trazoX = e.trazo >= 0.999 ? 1e3 : bb.min.x - 0.1 + (bb.max.x - bb.min.x + 0.2) * e.trazo;
    fijar(cortes[0], { constant: Math.min(trazoX, c.x1) });
    fijar(cortes[1], { constant: -c.x0 });
    fijar(cortes[2], { constant: c.z1 });
    fijar(cortes[3], { constant: -c.z0 });
    if (Math.abs(e.levantado - ultimo.current) > 1e-4) {
      ultimo.current = e.levantado;
      fijar(gl.shadowMap, { needsUpdate: true });
    }
    fijar(mat.pie, { opacity: Math.min(1, e.levantado * 1.2) });
    if (muros.current) muros.current.scale.y = e.levantado;
    if (etiquetas.current) etiquetas.current.position.y = 0.15 + (alto + 0.35) * e.levantado;
    const k = 1 - Math.exp(-dt * 10);
    for (const [id, { m, base, textura }] of pisoMat) {
      const g = grupoDe.get(id);
      const on = g !== undefined && (g === hover || g === activo || g === enfocado);
      m.color.lerp(on ? (textura ? CLARO : CHAMPAN) : base, k);
      m.emissive.lerp(on ? CHAMPAN : new THREE.Color(0), k);
      fijar(m, {
        emissiveIntensity: 0.32,
        opacity: e.pisos,
        transparent: e.pisos < 0.999,
      });
    }
  });

  const toque = (id: string) => (ev: ThreeEvent<MouseEvent>) => {
    ev.stopPropagation();
    if (ev.delta > 8) return; // fue un arrastre para girar
    onToque(id);
  };

  return (
    <>
      <mesh geometry={geo.sombra} material={mat.sombra} position={[0, conCampus ? -0.3 : -0.02, 0]} />
      <mesh geometry={geo.pie} material={mat.pie} position={[0, conCampus ? 0.075 : 0.012, 0]} renderOrder={1} />
      {geo.pisos.map(({ id, g, y }) => {
        // se toca si es parte de una zona (sin zonas: si tiene nombre); el toque es de la zona entera
        const zona = grupoDe.get(id);
        const nombrado = zona !== undefined;
        return (
          <mesh
            key={id}
            geometry={g}
            material={pisoMat.get(id)?.m}
            position={[0, y, 0]}
            receiveShadow
            onPointerOver={
              nombrado
                ? (ev) => {
                    ev.stopPropagation();
                    setHover(destino(zona!));
                    document.body.style.cursor = 'pointer';
                  }
                : undefined
            }
            onPointerOut={
              nombrado
                ? () => {
                    setHover((h) => (h === destino(zona!) ? null : h));
                    document.body.style.cursor = '';
                  }
                : undefined
            }
            onClick={nombrado ? toque(destino(zona!)) : undefined}
          />
        );
      })}
      {/* un edificio cerrado también se toca en su volumen: cajas que no se dibujan */}
      {plano.ambientes.flatMap((a) =>
        (a.bloques ?? []).map((b, i) => {
          const zona = grupoDe.get(a.id);
          const h = b.pisos * PISO_M;
          return zona === undefined ? null : (
            <mesh
              key={`${a.id}-${i}`}
              visible={false}
              position={[X(b.x + b.w / 2), h / 2, Z(b.y + b.h / 2)]}
              onPointerOver={(ev) => {
                ev.stopPropagation();
                setHover(zona);
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                setHover((q) => (q === zona ? null : q));
                document.body.style.cursor = '';
              }}
              onClick={toque(zona)}
            >
              <boxGeometry args={[b.w * S, h, b.h * S]} />
            </mesh>
          );
        }),
      )}
      <group ref={muros} scale={[1, 0.001, 1]}>
        {geo.muros && <mesh geometry={geo.muros} material={mat.muro} castShadow receiveShadow />}
        {geo.ladrillos && acabMat && <mesh geometry={geo.ladrillos} material={acabMat.ladrillo} castShadow receiveShadow />}
        {geo.marcos && <mesh geometry={geo.marcos} material={mat.marco} castShadow />}
        {geo.esmerilado && <mesh geometry={geo.esmerilado} material={mat.esmerilado} renderOrder={2} />}
        {geo.vidrios && <mesh geometry={geo.vidrios} material={mat.vidrio} renderOrder={3} />}
        {acab && acabMat && (
          <>
            {[...acab.muebles].map(([c, g]) => (
              <mesh key={c} geometry={g} material={acabMat.muebles.get(c)} castShadow receiveShadow />
            ))}
            {acab.troncos && <mesh geometry={acab.troncos} material={acabMat.tronco} castShadow />}
            {acab.copas && <mesh geometry={acab.copas} material={acabMat.copa} castShadow receiveShadow />}
            {acab.copasClaras && <mesh geometry={acab.copasClaras} material={acabMat.copaClara} castShadow receiveShadow />}
            {acab.vigas && <mesh geometry={acab.vigas} material={acabMat.viga} castShadow />}
            {acab.red && <mesh geometry={acab.red} material={acabMat.red} renderOrder={2} />}
            {acab.cubierta && <mesh geometry={acab.cubierta} material={acabMat.cubierta} renderOrder={4} />}
          </>
        )}
      </group>
      <group ref={etiquetas}>
        {grupos.map((a) => {
          if (!a.propios[0]) return null;
          const on = a.id === hover || a.id === activo || a.id === enfocado;
          const [x, y] = centro(a.propios[0]);
          return (
            <Html key={a.id} portal={capa} position={[X(x), (altoDe.get(a.id) ?? alto) - alto, Z(y)]} center zIndexRange={[20, 0]}>
              <button
                ref={(el) => {
                  if (el) dom.current.set(a.id, el);
                  else dom.current.delete(a.id);
                }}
                type="button"
                className={s.etiqueta}
                // nacen ocultos: el paso de colisiones (cada 6 cuadros) los revela sin que se pisen al principio
                data-oculta=""
                tabIndex={-1}
                data-on={on || undefined}
                data-fotos={conFotos.has(a.id) || undefined}
                onClick={() => onToque(a.id)}
                onPointerEnter={() => setHover(a.id)}
                onPointerLeave={() => setHover((h) => (h === a.id ? null : h))}
              >
                <span className={s.etiquetaNombre}>
                  {a.nombre}
                  {icono && conFotos.has(a.id) && <Camera className={s.etiquetaIcono} strokeWidth={1.6} aria-label="con fotos" />}
                </span>
                {on && a.medidas && <span className={s.etiquetaMedidas}>{a.medidas.replace(' x ', ' × ')} m</span>}
              </button>
            </Html>
          );
        })}
      </group>
      <Camara L={L} alto={alto} altoDe={altoDe} puntosDe={puntosDe} X={X} Z={Z} estado={estado} modo={modo} enfocado={enfocado} vista={vista} movil={movil} onListo={onListo} arrancar={arrancar} />
    </>
  );
}

function Camara({
  L,
  alto,
  altoDe,
  puntosDe,
  X,
  Z,
  estado,
  modo,
  enfocado,
  vista,
  movil,
  onListo,
  arrancar,
}: {
  L: ReturnType<typeof limites>;
  alto: number;
  /** hasta dónde sube cada zona (los edificios cerrados pasan de los muros) */
  altoDe: Map<string, number>;
  puntosDe: (id: string) => [number, number][] | null;
  X: (x: number) => number;
  Z: (y: number) => number;
  estado: React.RefObject<{ levantado: number; pisos: number; trazo: number }>;
  modo: Modo;
  enfocado: string | null;
  vista: number;
  movil: boolean;
  onListo: () => void;
  arrancar: boolean;
}) {
  const { camera, size, controls } = useThree();
  const ctl = controls as unknown as Ctl | null;
  const cam = camera as THREE.PerspectiveCamera;
  // la cámara en esféricas alrededor del objetivo: GSAP mueve esto y useFrame lo aplica
  const p = useRef({ r: 60, polar: 0.001, az: 0, tx: 0, ty: 0, tz: 0 });
  const animando = useRef(true);
  const listo = useRef(false);
  const quieto = useRef(0);
  const movimiento = useRef(0);
  const vaiven = useRef(0);

  // en vertical, la casa (larga) se gira para quedar a lo alto de la pantalla
  const vertical = size.width < size.height;
  const az0 = vertical ? -Math.PI / 2 : 0;
  const techo = Math.max(alto, ...altoDe.values());
  // un campus: los edificios altos no llegan a los bordes, así que basta con parte de su alto
  const caja = new THREE.Box3(new THREE.Vector3((-L.w * S) / 2, 0, (-L.h * S) / 2), new THREE.Vector3((L.w * S) / 2, techo > alto ? techo * (vertical ? 0.6 : 0.4) : alto, (L.h * S) / 2));
  // debajo del título y de la pastilla de ayuda
  // en pantallas bajas (celular acostado) la ayuda no se muestra y el título es lo único arriba
  const arriba = size.height < 500 ? 88 : movil ? 140 : 148;
  const abajo = movil ? 112 : 104;
  const vistaCasa = (tipo: Modo) => {
    const polar = tipo === 'plano' ? 0.001 : vertical ? 0.78 : 0.88;
    const az = tipo === 'plano' ? az0 : az0 + (vertical ? 0.32 : 0.4);
    const plana = tipo === 'plano' ? new THREE.Box3(caja.min, new THREE.Vector3(caja.max.x, 0.01, caja.max.z)) : caja;
    return {
      ...encuadre(cam, size.width, size.height, plana, polar, az, arriba, abajo),
      polar,
      az,
    };
  };

  // lee dónde está la cámara ahora (por si el usuario la giró) antes de animar
  const leer = () => {
    const t = ctl?.target ?? new THREE.Vector3();
    const v = cam.position.clone().sub(t);
    const sp = new THREE.Spherical().setFromVector3(v);
    p.current = {
      r: sp.radius,
      polar: Math.max(0.001, sp.phi),
      az: sp.theta,
      tx: t.x,
      ty: t.y,
      tz: t.z,
    };
  };
  const poner = () => {
    const q = p.current;
    const sp = new THREE.Vector3().setFromSphericalCoords(q.r, q.polar, q.az);
    cam.position.set(q.tx + sp.x, q.ty + sp.y, q.tz + sp.z);
    cam.lookAt(q.tx, q.ty, q.tz);
    if (ctl) ctl.target.set(q.tx, q.ty, q.tz);
  };
  const ir = (dest: (typeof p)['current'], dur: number, extra?: (tl: gsap.core.Timeline) => void, alFinal?: () => void) => {
    leer();
    // el giro más corto
    let daz = dest.az - p.current.az;
    daz = Math.atan2(Math.sin(daz), Math.cos(daz));
    animando.current = true;
    if (ctl) fijar(ctl, { enabled: false });
    // cada movimiento lleva su número: si se toca otro ambiente antes de llegar, el movimiento viejo
    // ya no devuelve la cámara a los controles (la frenaba a medio camino y luego saltaba)
    const id = ++movimiento.current;
    const tl = gsap.timeline({
      onComplete: () => {
        if (id !== movimiento.current) return;
        animando.current = false;
        // en un equipo lento el movimiento puede terminar entre dos cuadros: se pone siempre donde llega
        poner();
        if (ctl) {
          fijar(ctl, { enabled: true });
          ctl.update();
        }
        quieto.current = performance.now();
        alFinal?.();
      },
    });
    tl.to(p.current, { ...dest, az: p.current.az + daz, duration: dur, ease: 'power2.inOut' }, 0);
    extra?.(tl);
    return tl;
  };

  // la entrada: el plano desde arriba, y las paredes suben mientras la cámara se inclina
  useEffect(() => {
    const v = vistaCasa('plano');
    p.current = { ...v };
    fijar(estado.current, { levantado: 0.001, pisos: 0, trazo: 0 });
    // solo al montar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    // con introducción, el plano espera quieto debajo hasta que ella termina
    if (!arrancar) return;
    const d = vistaCasa('3d');
    animando.current = true;
    if (ctl) fijar(ctl, { enabled: false });
    const tl = gsap.timeline({
      delay: 0.1,
      onComplete: () => {
        animando.current = false;
        listo.current = true;
        poner();
        if (ctl) {
          fijar(ctl, { enabled: true });
          ctl.update();
        }
        quieto.current = performance.now();
        onListo();
      },
    });
    // primero el plano se traza de izquierda a derecha y, sin pausa, la cámara se inclina y las paredes suben
    tl.to(estado.current, { trazo: 1, duration: 1.5, ease: 'power1.out' }, 0)
      .to(p.current, { ...d, duration: 3.1, ease: 'power2.inOut' }, 1.1)
      .to(estado.current, { levantado: 1, duration: 2.6, ease: 'power3.inOut' }, 1.45)
      .to(estado.current, { pisos: 1, duration: 1.4, ease: 'power1.out' }, 2.0);
    return () => {
      tl.kill();
    };
    // una vez, cuando arranca (al montar si no hay introducción)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrancar]);

  // plano / 3D
  const primero = useRef(true);
  useEffect(() => {
    if (primero.current) {
      primero.current = false;
      return;
    }
    if (ctl) fijar(ctl, { enableRotate: modo === '3d' });
    ir(vistaCasa(modo), 1.8, (tl) => {
      tl.to(
        estado.current,
        {
          levantado: modo === 'plano' ? 0.001 : 1,
          duration: 1.6,
          ease: 'power2.inOut',
        },
        modo === 'plano' ? 0 : 0.2,
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modo]);

  // acercarse al ambiente con fotos / volver a la casa entera
  const vistaPrevia = useRef(vista);
  useEffect(() => {
    if (!listo.current) return;
    const pts = enfocado ? puntosDe(enfocado) : null;
    if (pts) {
      const xs = pts.map((q) => X(q[0]));
      const zs = pts.map((q) => Z(q[1]));
      // la caja del ambiente con un poco de aire alrededor
      const cajaAmb = new THREE.Box3(
        new THREE.Vector3(Math.min(...xs) - 0.6, 0, Math.min(...zs) - 0.6),
        new THREE.Vector3(Math.max(...xs) + 0.6, modo === 'plano' ? 0.01 : (altoDe.get(enfocado!) ?? alto), Math.max(...zs) + 0.6),
      );
      leer();
      const polar = modo === 'plano' ? 0.001 : 0.72;
      const az = modo === 'plano' ? az0 : p.current.az;
      // el panel tapa abajo (celular) o a la derecha (computador)
      const e = movil
        ? // el panel mide 48svh y queda a 70 px del pie de la escena (reforma.module.css); la pista ya no está
          encuadre(cam, size.width, size.height, cajaAmb, polar, az, 100, 70 + window.innerHeight * 0.48 + 12)
        : encuadre(cam, size.width, size.height, cajaAmb, polar, az, arriba, abajo, Math.min(452, size.width * 0.38 + 32));
      ir({ ...e, r: Math.max(e.r, 7), polar, az }, 1.4);
    } else {
      ir(vistaCasa(modo), 1.4);
    }
    vistaPrevia.current = vista;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enfocado, vista]);

  // el usuario mueve: se apaga el giro solo un rato
  useEffect(() => {
    if (!ctl) return;
    const f = () => {
      quieto.current = performance.now();
    };
    ctl.addEventListener('start', f);
    ctl.addEventListener('end', f);
    return () => {
      ctl.removeEventListener('start', f);
      ctl.removeEventListener('end', f);
    };
  }, [ctl]);

  useFrame(() => {
    if (animando.current) {
      poner();
      return;
    }
    // sin nadie tocando: un vaivén lento alrededor de la vista (una vuelta entera saca la casa del encuadre)
    const ahora = performance.now();
    if (ctl && listo.current && modo === '3d' && !enfocado && ahora - quieto.current > 5000) {
      const t = (ahora - quieto.current - 5000) / 1000;
      const ang = (movil ? 0.1 : 0.18) * Math.sin(t * 0.22);
      const v = cam.position
        .clone()
        .sub(ctl.target)
        .applyAxisAngle(EJE_Y, ang - vaiven.current);
      vaiven.current = ang;
      cam.position.copy(ctl.target).add(v);
      cam.lookAt(ctl.target);
    } else vaiven.current = 0;
  });

  return null;
}
