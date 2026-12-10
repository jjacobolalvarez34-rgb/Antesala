'use client';

import { Environment, Lightformer, OrbitControls, PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import * as THREE from 'three';

import {
  buildingFrame,
  facadeDir,
  facadePose,
  facadesOf,
  floorPose,
  FLOOR_PULL,
  REDUCED_FADE_OUT,
  spacePose,
  unitPose,
  windowViewpoint,
  type Facade,
} from '@/lib/building';
import { isLoading, lowerQuality, markLoading, raiseQuality, type Quality } from '@/lib/capabilities';
import { useLang, useRoutes } from '@/components/i18n/Lang';
import { formatCOP, offerTexts } from '@/lib/hotel';
import { t } from '@/lib/i18n';
import { parsePlan, polygonLabelPoint } from '@/lib/plan';
import { useTour } from '@/lib/store';
import type { Building, Offer, PlanGeometry } from '@/lib/types';

import { UnitTagLayer, type UnitTag } from './UnitTags';
import { setGltfRenderer } from './gltf';
import { ASSETS, loadBrick, loadEnvironment, loadLinen, prefetch, type CladdingMaps } from './assets';
import { Backdrop, VIEW_ONLY_LAYER, type BackdropApi } from './Backdrop';
import { BuildingModel, type BuildingColors, type FacadeUnit, type SceneFloor } from './Building';
import type { FloorPlanSpace } from './FloorPlanModel';
import { CameraRig } from './CameraRig';
import { Context, DayNightLights } from './Context';
import { PanoSphere, panoDirection } from './PanoSphere';
import { groupPois, PoiLayer, PoiProjector, SpaceLabelLayer, type ScenePoi } from './Pois';
import { useRealContext } from './RealContext';
import { TourGuide, type GuideStep } from './TourGuide';
import { useNivel } from '@/components/hotel/Nivel';

import { CaptureHook } from './CaptureHook';
import { ExportHook } from './ExportHook';
import { NEIGHBOR_MUTE } from './textures';
import { type FloorTag, FloorTagLayer, FloorTagProjector } from './FloorTags';
import { prefetchBaked } from './bakedCache';
import { panoEyes, spaceCenter, UnitModel, type UnitSpaceMeta } from './UnitModel';
import { UnitOverlay } from './UnitOverlay';
import { ViewpointOverlay } from './ViewpointOverlay';
import { createLightUniforms, envIntensity, MAX_UNITS, type LightUniforms } from './windows';

export interface SceneUnit {
  id: string;
  name: string;
  category?: string;
  levelId: string;
  levelName?: string;
  price?: number;
  viewPremium?: number;
  view?: string;
  href: Route;
  exterior: { facade: number; windows: number[] }[];
  balcony: boolean;
  /** ocupada en las fechas de la demo (D-054) */
  occupied?: boolean;
}

export interface SceneData {
  slug: string;
  brandName: string;
  building: Building;
  floors: SceneFloor[];
  pois: ScenePoi[];
  units: SceneUnit[];
  colors: BuildingColors;
  /** planta de cada piso (D-041) */
  /** plantas de piso: el SVG se pide y se interpreta en el cliente (D-058) */
  levelPlanSources: Record<string, { url: string; spaces: FloorPlanSpace[]; realista?: string }>;
  /**
   * Demo (D-046): el 360° de cada espacio se recorre por dentro de la maqueta
   * amoblada, en vivo. Un hotel real muestra sus fotos 360° capturadas.
   */
  liveInterior: boolean;
  /** contexto real (vecinos del catastro y calles de OpenStreetMap, D-056) */
  contextUrl?: string;
  /** fachada horneada (D-074); solo se usa en el nivel Premium */
  buildingRealista?: string;
  /** qué se ofrece: noche, mes o venta (D-057) */
  offer?: Offer;
  /** plano parseado y espacios de cada unidad (maqueta del bloque 3) */
  unitPlans: Record<string, { plan: PlanGeometry; spaces: UnitSpaceMeta[]; realista?: string }>;
}

/**
 * Lo que manda el servidor (D-058): cada plano de unidad una sola vez y, por
 * unidad, cuál le toca. SceneLayer lo expande a unitPlans en el cliente.
 */
export type SceneDataWire = Omit<SceneData, 'unitPlans'> & {
  unitPlanTypes: Record<string, { plan: PlanGeometry; spaces: UnitSpaceMeta[]; realista?: string }>;
  unitPlanOf: Record<string, string>;
}

export type SceneStage =
  | { kind: 'explorar' }
  | { kind: 'piso'; levelId: string }
  | { kind: 'unidad'; unitId: string; spaceId: string | null };

/** Dónde se ubica la maqueta: dentro del edificio, sobre la losa de su piso. */
function unitAnchor(data: SceneData, frame: ReturnType<typeof buildingFrame>, unitId: string): [number, number, number] | null {
  const unit = data.units.find((u) => u.id === unitId);
  const order = unit ? data.floors.find((f) => f.id === unit.levelId)?.order : undefined;
  if (order === undefined) return null;
  return [frame.center[0], (order - 1) * frame.floorHeight + 0.3, frame.center[1]];
}

interface Props {
  data: SceneData;
  stage: SceneStage;
  active: boolean;
  quality: Exclude<Quality, 'lista'>;
  qualityLocked: boolean;
  reduced: boolean;
  intro: boolean;
}

const FOV = 30;

/** En el 360° la cámara se abre (gran angular, como una foto de interior); afuera vuelve al tele. */
function FovController({ wide, reduced }: { wide: boolean; reduced: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useEffect(() => {
    const target = wide ? 75 : FOV;
    const tween = gsap.to(camera, {
      fov: target,
      duration: reduced ? 0 : 0.9,
      // con movimiento reducido, el cambio de lente espera al negro del fundido (no se ve el salto)
      delay: reduced ? REDUCED_FADE_OUT : 0,
      ease: 'power2.inOut',
      overwrite: true,
      onUpdate: () => camera.updateProjectionMatrix(),
      onComplete: () => camera.updateProjectionMatrix(),
    });
    return () => {
      tween.kill();
    };
  }, [wide, reduced, camera]);
  return null;
}

/** En un mirador se ven también los vecinos del corredor de vista (capa VIEW_ONLY). */
function ViewLayerController({ on }: { on: boolean }) {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    if (on) camera.layers.enable(VIEW_ONLY_LAYER);
    else camera.layers.disable(VIEW_ONLY_LAYER);
  }, [on, camera]);
  return null;
}

/**
 * Con un piso abierto las sombras no aportan y cuestan (propuesta de Jacobo, D-064):
 * se calculan una vez cuando el cajón termina de salir y se congelan. Al volver
 * al edificio, se calculan en cada cuadro otra vez. Congelar (y no apagar la luz)
 * evita recompilar los materiales en plena transición.
 */
function ShadowFreeze({ frozen }: { frozen: boolean }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    if (!frozen) {
      gl.shadowMap.autoUpdate = true;
      return;
    }
    const t = window.setTimeout(() => {
      gl.shadowMap.autoUpdate = false;
      gl.shadowMap.needsUpdate = true;
    }, 2600);
    return () => {
      window.clearTimeout(t);
      gl.shadowMap.autoUpdate = true;
    };
  }, [frozen, gl]);
  return null;
}

function ReadySignal() {
  const frames = useRef(0);
  const gl = useThree((st) => st.gl);
  useEffect(() => setGltfRenderer(gl), [gl]);
  const setSceneReady = useTour((s) => s.setSceneReady);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 3) setSceneReady(true);
  });
  return null;
}

/** Cámara: fachada elegida en la vista exterior; el piso visto desde esa fachada. */
function Rig({
  data,
  stage,
  facade,
  reduced,
  intro,
  pano,
  vp,
  in360,
  hold,
}: Pick<Props, 'data' | 'stage' | 'reduced' | 'intro'> & {
  facade: Facade;
  in360: boolean;
  /** la habitación aún compila sus shaders: la cámara se queda en su piso (D-089) */
  hold: boolean;
  pano: { yaw: number; eye: [number, number, number]; live: boolean } | null;
  vp: { key: string; position: [number, number, number]; yaw: number } | null;
}) {
  const frame = useMemo(() => buildingFrame(data.building), [data.building]);
  const size = useThree((s) => s.size);
  const aspect = size.width / Math.max(size.height, 1);
  const wide = size.width >= 768;
  const layout = wide ? 'side' : 'sheet';
  const floorOrder = stage.kind === 'piso' ? data.floors.find((f) => f.id === stage.levelId)?.order : undefined;
  let pose = facadePose(frame, facade, FOV, aspect, wide);
  let stageKey = `explorar-${facade.index}`;
  let depth = 1;
  if (vp && stage.kind === 'explorar') {
    // mirador: la cámara se para en el punto y mira hacia yaw, un poco hacia abajo
    pose = {
      target: vp.position,
      radius: 0.05,
      polar: Math.PI / 2 - 0.1,
      azimuth: Math.atan2(-Math.cos(vp.yaw), -Math.sin(vp.yaw)),
      shiftX: 0,
      shiftY: 0,
    };
    stageKey = `vp-${vp.key}`;
    depth = 3;
  } else if (floorOrder !== undefined) {
    pose = floorPose(frame, floorOrder, facade, FOV, aspect, layout);
    stageKey = `piso-${floorOrder}`;
    depth = 2;
  } else if (stage.kind === 'unidad' && hold) {
    // primero se compila la habitación (en segundo plano) y luego la cámara vuela: así el vuelo no se traba
    const lv = data.units.find((u) => u.id === stage.unitId)?.levelId;
    const order = data.floors.find((f) => f.id === lv)?.order;
    if (order !== undefined) {
      pose = floorPose(frame, order, facade, FOV, aspect, layout);
      stageKey = `piso-${order}`;
      depth = 2;
    }
  } else if (stage.kind === 'unidad') {
    const anchor = unitAnchor(data, frame, stage.unitId);
    const plan = data.unitPlans[stage.unitId]?.plan;
    if (anchor && plan) {
      const c = stage.spaceId ? spaceCenter(plan, stage.spaceId) : null;
      if (c && pano) {
        // 360°: la cámara se para en el punto de vista y mira hacia la ventana
        // (por dentro de la maqueta, un poco hacia abajo para ver también los muebles)
        const look = pano.yaw;
        pose = {
          target: pano.eye,
          radius: 0.05,
          polar: pano.live ? Math.PI / 2 - 0.2 : Math.PI / 2,
          azimuth: Math.atan2(-Math.cos(look), -Math.sin(look)),
          shiftX: 0,
          shiftY: 0,
        };
        stageKey = `pano-${stage.unitId}-${stage.spaceId}`;
        depth = 5;
      } else if (c) {
        // solo queda el espacio elegido (el resto se hunde): encuadrarlo a su tamaño
        const sp = plan.spaces.find((x) => x.id === stage.spaceId);
        const xs = sp?.points.map((p) => p[0] * 0.01) ?? [];
        const zs = sp?.points.map((p) => p[1] * 0.01) ?? [];
        const half = xs.length ? Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 : 3;
        const reach = Math.min(4.2, Math.max(2.2, half + 0.5));
        pose = spacePose([anchor[0] + c[0], anchor[1] + 0.6, anchor[2] + c[1]], facade, FOV, aspect, layout, reach);
        stageKey = `espacio-${stage.unitId}-${stage.spaceId}`;
        depth = 4;
      } else {
        pose = unitPose([anchor[0], anchor[1] + 0.4, anchor[2]], [plan.width / 100, plan.height / 100], facade, FOV, aspect, layout);
        stageKey = `unidad-${stage.unitId}`;
        depth = 3;
      }
    }
  }
  // límites alrededor del encuadre de cada vista: se puede acercar, alejar e inclinar
  // un poco, pero no tanto como para perder el edificio o ver el vacío del fondo
  return (
    <>
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.15} // frena más rápido al soltar (Jacobo, 2026-11-16: "el freno es muy largo")
        enableZoom={!in360}
        minDistance={in360 ? 0.04 : pose.radius * 0.65}
        maxDistance={in360 ? 0.06 : pose.radius * 1.3}
        minPolarAngle={in360 ? 0.35 : Math.max(0.2, pose.polar - 0.55)}
        maxPolarAngle={in360 ? 2.8 : Math.min(1.48, pose.polar + 0.14)}
        rotateSpeed={in360 ? -0.5 : 0.9}
      />
      <CameraRig pose={pose} stageKey={stageKey} depth={depth} intro={intro} reduced={reduced} autoRotate={false} />
    </>
  );
}

/** Enciende o apaga la luz de cada unidad con una transición suave. */
function UnitLights({ light, units }: { light: LightUniforms; units: SceneUnit[] }) {
  const hovered = useTour((s) => s.hoveredUnit?.id ?? null);
  const selected = useTour((s) => s.selectedUnit);
  // al pasar por un piso (o tocarlo), sus ventanas se encienden como un edificio real
  // (Jacobo, 2026-11-26); de día también, para que se note el piso elegido
  const hoveredLevel = useTour((s) => s.hoveredLevelId);
  useFrame((_, delta) => {
    const arr = light.uUnitLight.value;
    const k = 1 - Math.exp(-delta * 16);
    for (let i = 0; i < Math.min(units.length, MAX_UNITS); i++) {
      const id = units[i]!.id;
      const target = id === hovered || id === selected || (hoveredLevel !== null && units[i]!.levelId === hoveredLevel) ? 1 : 0;
      arr[i] = arr[i]! + (target - arr[i]!) * k;
    }
  });
  return null;
}

/** Entorno del edificio: HDRI real cuando llega; mientras tanto, luces de estudio. */
function BuildingEnvironment({ map, light, interior }: { map: THREE.Texture | null; light: LightUniforms; interior: boolean }) {
  const scene = useThree((s) => s.scene);
  const k = useRef(1);
  useFrame((_, delta) => {
    // por dentro de la unidad el cielo no ilumina todo por igual: baja y deja ver el pañete
    k.current += ((interior ? 0.55 : 1) - k.current) * (1 - Math.exp(-delta * 4));
    scene.environmentIntensity = envIntensity(light.uNight.value) * k.current;
  });
  if (map) return <Environment map={map} />;
  return (
    <Environment resolution={128} frames={1}>
      <Lightformer form="rect" intensity={1.1} color="#9fb9cf" position={[0, 60, 0]} rotation-x={Math.PI / 2} scale={[200, 200, 1]} />
      <Lightformer form="rect" intensity={3} color="#ffe2bd" position={[60, 25, 45]} scale={[30, 14, 1]} />
      <Lightformer form="rect" intensity={0.9} color="#dfe3e1" position={[-60, 12, 0]} rotation-y={Math.PI / 2} scale={[120, 20, 1]} />
      <Lightformer form="rect" intensity={0.35} color="#7a7368" position={[0, -10, 0]} rotation-x={-Math.PI / 2} scale={[200, 200, 1]} />
    </Environment>
  );
}

/** la cámara está quieta (CameraRig marca <html data-camera>): para no mostrar etiquetas en pleno vuelo */
function subscribeCamera(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-camera'] });
  return () => mo.disconnect();
}
function useCameraIdle() {
  return useSyncExternalStore(subscribeCamera, () => document.documentElement.dataset.camera !== 'moving', () => false);
}

export default function Scene({ data, stage, active, quality, qualityLocked, reduced, intro }: Props) {
  const router = useRouter();
  const lang = useLang();
  const routes = useRoutes();
  const offer = offerTexts(data.offer, lang);
  const frame = useMemo(() => buildingFrame(data.building), [data.building]);
  const facades = useMemo(() => facadesOf(data.building), [data.building]);
  const hoveredLevelId = useTour((s) => s.hoveredLevelId);
  const setHoveredLevel = useTour((s) => s.setHoveredLevel);
  const setQuality = useTour((s) => s.setQuality);
  // techo de calidad: la del equipo al arrancar (al recuperarse no sube más allá)
  const ceiling = useRef<Quality>(quality);
  const sceneReady = useTour((s) => s.sceneReady);
  const night = useTour((s) => s.night);
  const facadeIndex = useTour((s) => s.facade);
  const setHoveredUnit = useTour((s) => s.setHoveredUnit);
  // nivel de la demo: la maqueta realista solo en Premium (D-075)
  const nivel = useNivel();
  // Premium: el entorno se apaga para que el edificio horneado mande
  useEffect(() => {
    NEIGHBOR_MUTE.value = nivel === 'premium' ? 1 : 0;
  }, [nivel]);
  // Premium: con un piso abierto se precargan sus habitaciones horneadas (al tocar una, ya está)
  const openLevel = stage.kind === 'piso' ? stage.levelId : null;
  useEffect(() => {
    if (nivel !== 'premium' || !openLevel) return;
    // después de que el cajón sale: decodificar en plena animación la trababa
    const t = window.setTimeout(() => {
      for (const u of data.units) {
        const url = u.levelId === openLevel ? data.unitPlans[u.id]?.realista : undefined;
        if (url) prefetchBaked(url);
      }
    }, 2200);
    return () => window.clearTimeout(t);
  }, [nivel, openLevel, data]);
  // al cambiar de etapa se borra la etiqueta de la ventana que quedó bajo el mouse:
  // la fachada deja de recibir eventos y su "pointerleave" nunca llegaba (se veía
  // "Suite 404" sobre la planta del piso 2)
  const stageId = stage.kind === 'piso' ? `piso-${stage.levelId}` : stage.kind === 'unidad' ? `u-${stage.unitId}` : stage.kind;
  useEffect(() => {
    setHoveredUnit(null);
  }, [stageId, setHoveredUnit]);
  const setSelectedUnit = useTour((s) => s.setSelectedUnit);
  // sombras y detalle se deciden una vez (al montar): prenderlos y apagarlos en marcha obligaba
  // a recompilar materiales y vaciaba el fondo (tirones, colores dañados, fondo negro en celular).
  // En marcha solo baja la resolución (DPR), una vez y con la cámara quieta.
  const [startQuality] = useState(quality);
  const high = startQuality === 'alto';
  const shadows = startQuality !== 'bajo';
  const selectedId = stage.kind === 'piso' ? stage.levelId : null;
  const inUnit = stage.kind === 'unidad';
  const unitId = stage.kind === 'unidad' ? stage.unitId : null;
  const spaceId = stage.kind === 'unidad' ? stage.spaceId : null;
  const [hoveredSpace, setHoveredSpace] = useState<string | null>(null);
  const [planHovered, setPlanHovered] = useState<string | null>(null);
  // la unidad que se prepara escondida (D-089): la última señalada en el piso abierto (primer
  // toque del letrero o mouse encima). Se carga y compila mientras se lee su precio; al
  // entrar, la cámara vuela sin esperar
  const [warmUnit, setWarmUnit] = useState<string | null>(null);
  if (stage.kind === 'piso' && planHovered && planHovered !== warmUnit && data.unitPlans[planHovered]) setWarmUnit(planHovered);
  const modelUnit = unitId ?? (stage.kind === 'piso' ? warmUnit : null);
  const floorAnchors = useRef(new Map<string, HTMLElement>());
  const poiGroups = useMemo(() => groupPois(data.pois), [data.pois]);
  // los pisos pegados al costado del edificio (FloorTags): en la vista exterior y dentro de un piso
  const tagAnchors = useRef(new Map<string, HTMLElement>());
  const floorTags = useMemo<FloorTag[]>(
    () =>
      data.floors.map((f) => {
        const units = data.units.filter((u) => u.levelId === f.id);
        const free = units.filter((u) => !u.occupied).length;
        const word = t(lang, data.offer && data.offer !== 'noche' ? (free === 1 ? 'disponible' : 'disponibles') : free === 1 ? 'libre' : 'libres');
        const pois = data.pois.filter((p) => p.levelName === f.name).map((p) => p.name);
        return {
          id: f.id,
          order: f.order,
          name: f.name,
          href: routes.piso(data.slug, f.id),
          note: units.length ? (free ? `${free} ${word}` : t(lang, data.offer === 'venta' ? 'vendido' : 'sin cupo')) : pois.join(' · ') || f.name,
        };
      }),
    [data.floors, data.units, data.pois, data.offer, data.slug, lang, routes],
  );
  const levelPlans = useLevelPlans(data.levelPlanSources, stage.kind === 'piso' ? stage.levelId : null);
  // contornos de las unidades y los lugares del piso abierto, en el mundo (solo para la captura de la vista guiada, D-095)
  const captureSpaces = useMemo(() => {
    if (stage.kind !== 'piso') return [];
    const entry = levelPlans[stage.levelId];
    const order = data.floors.find((f) => f.id === stage.levelId)?.order;
    if (!entry || order === undefined) return [];
    const fc = facadesOf(data.building);
    const [px, pz] = facadeDir(fc[facadeIndex % fc.length]!);
    const y = (order - 1) * frame.floorHeight + 0.2;
    return entry.spaces.flatMap((sp) => {
      if (sp.kind !== 'unit' && sp.kind !== 'poi') return [];
      const poly = entry.plan.spaces.find((p) => p.id === sp.id);
      if (!poly) return [];
      return [
        {
          id: sp.kind === 'unit' ? sp.unitId! : sp.id,
          kind: sp.kind,
          points: poly.points.map(
            ([lx, ly]) =>
              [
                frame.center[0] + lx / 100 - entry.plan.width / 200 + px * FLOOR_PULL,
                y,
                frame.center[1] + ly / 100 - entry.plan.height / 200 + pz * FLOOR_PULL,
              ] as [number, number, number],
          ),
        },
      ];
    });
  }, [stage, levelPlans, data.floors, data.building, facadeIndex, frame]);
  const floorLabels = useMemo(() => {
    if (stage.kind !== 'piso') return [];
    const entry = levelPlans[stage.levelId];
    const order = data.floors.find((f) => f.id === stage.levelId)?.order;
    if (!entry || order === undefined) return [];
    const fc = facadesOf(data.building);
    const [px, pz] = facadeDir(fc[facadeIndex % fc.length]!);
    const levelName = data.floors.find((f) => f.id === stage.levelId)?.name;
    return entry.spaces.flatMap((sp): UnitTag[] => {
      // lo que hay en un piso común (bar, restaurante, café, spa): en su lugar, con su descripción (D-090)
      if (sp.kind === 'poi') {
        const poly = entry.plan.spaces.find((p) => p.id === sp.id);
        if (!poly) return [];
        const info = data.pois.find((p) => p.name === sp.name && (!p.levelName || p.levelName === levelName));
        const [lx, ly] = polygonLabelPoint(poly.points);
        return [
          {
            id: `poi-${sp.id}`,
            kind: 'poi' as const,
            short: sp.name,
            name: sp.name,
            detail: info?.description ?? sp.name,
            occupied: false,
            position: [
              frame.center[0] + lx / 100 - entry.plan.width / 200 + px * FLOOR_PULL,
              (order - 1) * frame.floorHeight + 1.9,
              frame.center[1] + ly / 100 - entry.plan.height / 200 + pz * FLOOR_PULL,
            ] as [number, number, number],
          },
        ];
      }
      if (sp.kind !== 'unit' || !sp.unitId) return [];
      const poly = entry.plan.spaces.find((p) => p.id === sp.id);
      const unit = data.units.find((u) => u.id === sp.unitId);
      if (!poly || !unit) return [];
      const [lx, ly] = polygonLabelPoint(poly.points);
      const x = frame.center[0] + lx / 100 - entry.plan.width / 200 + px * FLOOR_PULL;
      const z = frame.center[1] + ly / 100 - entry.plan.height / 200 + pz * FLOOR_PULL;
      const y = (order - 1) * frame.floorHeight + 1.9;
      return [
        {
          id: sp.unitId,
          kind: 'unit' as const,
          short: unit.name.match(/\d+[A-Za-z]?$/)?.[0] ?? unit.name,
          name: unit.name,
          detail: unit.occupied
            ? offer.takenShort
            : unit.price !== undefined
              ? `${formatCOP(unit.price)}${offer.suffix ?? ''}`
              : t(lang, 'Libre'),
          occupied: !!unit.occupied,
          position: [x, y, z] as [number, number, number],
          href: unit.href,
        },
      ];
    });
  }, [stage, data, frame, facadeIndex, levelPlans, lang, offer.suffix, offer.takenShort]);
  const view360 = useTour((s) => s.view360);
  const currentPano =
    unitId && spaceId ? (data.unitPlans[unitId]?.spaces.find((s) => s.id === spaceId)?.pano ?? null) : null;
  const in360Pano = view360 && currentPano !== null && active;
  const viewpoint = useTour((s) => s.viewpoint);
  const setViewpoint = useTour((s) => s.setViewpoint);
  const vpPoi = viewpoint && stage.kind === 'explorar' ? data.pois.find((p) => p.id === viewpoint.poiId) : undefined;
  const vpData = vpPoi?.viewpoints?.[viewpoint!.index] ?? null;
  const in360 = in360Pano || (vpData !== null && active);
  useEffect(() => {
    if (stage.kind !== 'explorar' && viewpoint) setViewpoint(null);
  }, [stage.kind, viewpoint, setViewpoint]);
  useEffect(() => {
    document.documentElement.dataset.viewpoint = vpData ? 'on' : 'off';
  }, [vpData]);
  // punto de vista del 360: centro del espacio a 1,5 m del piso. Por dentro de la
  // maqueta (demo) retrocede hacia el muro opuesto a la ventana: se ve el cuarto y la ventana
  const panoSpot = useTour((s) => s.panoSpot);
  const unitReady = useTour((s) => s.unitReady);
  const setUnitReady = useTour((s) => s.setUnitReady);
  // la cámara espera en el piso hasta que la habitación compila sus shaders (D-089)
  const holdCamera = stage.kind === 'unidad' && unitReady !== `${stage.unitId}-${nivel}`;
  const cameraIdle = useCameraIdle();
  // los puntos del 360° en vivo del espacio (uno o dos: ver panoEyes)
  const spots = useMemo<[number, number][]>(() => {
    if (!unitId || !spaceId || !data.liveInterior) return [];
    const entry = data.unitPlans[unitId];
    const yaw = entry?.spaces.find((s) => s.id === spaceId)?.pano?.yaw;
    if (!entry || yaw === undefined) return [];
    const [dx, , dz] = panoDirection(yaw, 0);
    return panoEyes(entry.plan, spaceId, [dx, dz]);
  }, [unitId, spaceId, data]);
  useEffect(() => {
    useTour.setState({ panoSpot: 0, panoSpots: spots.length });
  }, [spots]);
  const eye = useMemo<[number, number, number] | null>(() => {
    if (!unitId || !spaceId) return null;
    const entry = data.unitPlans[unitId];
    const anchor = unitAnchor(data, frame, unitId);
    const c = entry ? spaceCenter(entry.plan, spaceId) : null;
    if (!anchor || !c || !entry) return null;
    let [x, z] = c;
    const spot = spots[Math.min(panoSpot, spots.length - 1)];
    if (spot) [x, z] = spot;
    return [anchor[0] + x, anchor[1] + 1.5, anchor[2] + z];
  }, [unitId, spaceId, data, frame, spots, panoSpot]);
  const panoAnchors = useRef(new Map<string, HTMLElement>());
  const panoLinks = useMemo(() => {
    if (!currentPano || !eye || !unitId) return [];
    return currentPano.hotspots.flatMap((h) => {
      if (!h.target) return [];
      const [dx, dy, dz] = panoDirection(h.yaw, h.pitch);
      return [
        {
          id: h.target,
          name: h.label,
          position: [eye[0] + dx * 5, eye[1] + dy * 5, eye[2] + dz * 5] as [number, number, number],
          href: routes.espacio(data.slug, unitId, h.target),
        },
      ];
    });
  }, [currentPano, eye, unitId, data.slug, routes]);
  const [cx, cz] = frame.center;
  const anchors = useRef(new Map<string, HTMLElement>());
  const spaceAnchors = useRef(new Map<string, HTMLElement>());
  // etiquetas de los espacios de la unidad actual (HTML proyectado)
  const spaceLabels = useMemo(() => {
    if (!unitId) return [];
    const entry = data.unitPlans[unitId];
    const anchor = unitAnchor(data, frame, unitId);
    if (!entry || !anchor) return [];
    return entry.spaces.flatMap((s) => {
      const c = spaceCenter(entry.plan, s.id);
      return c
        ? [{ id: s.id, name: s.name, position: [anchor[0] + c[0], anchor[1] + 1.3, anchor[2] + c[1]] as [number, number, number], href: routes.espacio(data.slug, unitId, s.id) }]
        : [];
    });
  }, [unitId, data, frame, routes]);
  const guideStep: GuideStep =
    in360 ? 'mirar' : stage.kind === 'piso' ? 'piso' : stage.kind === 'unidad' ? (spaceId ? 'espacio' : 'unidad') : 'explorar';
  /**
   * Entrar a una habitación (D-050): la luz se enciende y se queda un momento
   * (en celular no hay hover: es la única vez que se ve), con su nombre; luego
   * empieza la transición de cámara. La página ya se precargó al tocar.
   */
  const holdTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(holdTimer.current), []);
  const enterUnit = (u: SceneUnit, at?: { x: number; y: number }) => {
    router.prefetch(u.href);
    setSelectedUnit(u.id);
    setPlanHovered(u.id);
    if (at) setHoveredUnit({ id: u.id, x: at.x, y: at.y });
    document.body.style.cursor = '';
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(
      () => {
        setHoveredUnit(null);
        router.push(u.href);
      },
      reduced ? 450 : 750,
    );
  };
  // ya dentro de la unidad, la luz de su ventana se apaga (el edificio ya se fue)
  useEffect(() => {
    if (stage.kind !== 'unidad') return;
    const t = window.setTimeout(() => setSelectedUnit(null), 2500);
    return () => window.clearTimeout(t);
  }, [stage.kind, setSelectedUnit]);
  const realContext = useRealContext(data.contextUrl);
  // el fondo es una foto fija: cuando llega el contexto real hay que volver a tomarla
  useEffect(() => {
    if (realContext) backdrop.current?.invalidate(2);
  }, [realContext]);
  const backdrop = useRef<BackdropApi | null>(null);
  // los puntos de lugares comunes ya no van sobre el edificio (Jacobo, 2026-11-24: "molestan a la
  // vista"): esa información aparece al abrir el piso donde está, con sus letreros (D-090)
  const showPois = false;
  const facade = facades[facadeIndex % facades.length]!;
  const pullDir = facadeDir(facade);
  const light = useMemo(() => {
    const l = createLightUniforms();
    data.units.forEach((u, i) => {
      if (i < l.uOccupied.value.length) l.uOccupied.value[i] = u.occupied ? 1 : 0;
    });
    return l;
  }, [data.units]);

  // unidades en la fachada (slot = índice en data.units)
  const facadeUnits = useMemo<FacadeUnit[]>(
    () =>
      data.units.flatMap((u, slot) => {
        const order = data.floors.find((f) => f.id === u.levelId)?.order;
        if (order === undefined || !u.exterior.length) return [];
        const windows = u.exterior.flatMap((e) =>
          facades[e.facade] ? e.windows.map((w) => ({ edge: facades[e.facade]!.index, window: w })) : [],
        );
        const first = u.exterior[0]!;
        const mid = first.windows[Math.floor(first.windows.length / 2)]!;
        const balcony = u.balcony && facades[first.facade] ? { edge: facades[first.facade]!.index, window: mid } : undefined;
        return [{ slot, order, windows, balcony }];
      }),
    [data.units, data.floors, facades],
  );

  // carga progresiva: lo real del día cuando la escena ya pintó; lo de noche después
  const [envs, setEnvs] = useState<{ dia?: THREE.Texture; noche?: THREE.Texture }>({});
  const [cladMaps, setCladMaps] = useState<CladdingMaps | null>(null);
  const [linen, setLinen] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    if (!sceneReady) return;
    let alive = true;
    markLoading(8000);
    loadEnvironment(ASSETS.envDia).then((t) => alive && setEnvs((e) => ({ ...e, dia: t })), () => {});
    if ((data.building.style?.cladding ?? 'estuco') === 'ladrillo') {
      loadBrick().then((m) => alive && setCladMaps(m), () => {});
    }
    loadLinen().then((l) => alive && setLinen(l.map), () => {});
    // la noche solo se adelanta en escritorio; en celular se baja al pedirla (no compite con Premium)
    const later = window.matchMedia('(pointer: coarse)').matches ? 0 : window.setTimeout(() => prefetch('noche'), 12000);
    return () => {
      alive = false;
      window.clearTimeout(later);
    };
  }, [sceneReady, data.building.style?.cladding]);
  useEffect(() => {
    if (!night || envs.noche) return;
    let alive = true;
    loadEnvironment(ASSETS.envNoche).then((t) => alive && setEnvs((e) => ({ ...e, noche: t })), () => {});
    return () => {
      alive = false;
    };
  }, [night, envs.noche]);
  // el HDRI cambia a mitad del crepúsculo (no al tocar el botón): ver envIntensity
  const [envNight, setEnvNight] = useState(night);
  const envNightRef = useRef(night);
  const environment = envNight ? (envs.noche ?? envs.dia ?? null) : (envs.dia ?? null);
  useEffect(() => {
    backdrop.current?.invalidate(2);
  }, [environment]);
  // el fondo (barrio y cielo) se dibuja aparte y solo cuando se le pide: al cambiar de nivel
  // (Inmersivo ↔ Premium) cambian los vecinos y la luz de la escena, y quedaba el fondo viejo
  // hasta pasar a día y volver a noche (reporte de Jacobo, 2026-11-14)
  useEffect(() => {
    markLoading(8000);
    backdrop.current?.invalidate(2);
    const ts = [300, 1200, 3000].map((ms) => window.setTimeout(() => backdrop.current?.invalidate(2), ms));
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [nivel]);

  // vista desde la ventana: se pide desde el panel de la unidad y se renderiza aquí
  const viewRequest = useTour((s) => s.viewRequest);
  const requestView = useTour((s) => s.requestView);
  const setView = useTour((s) => s.setView);
  useEffect(() => {
    if (!viewRequest) return;
    const unit = data.units.find((u) => u.id === viewRequest);
    const ext = unit?.exterior[0];
    const order = unit ? data.floors.find((f) => f.id === unit.levelId)?.order : undefined;
    const f = ext ? facades[ext.facade] : undefined;
    requestView(null);
    if (!unit || !ext || !f || order === undefined || !backdrop.current) return;
    const vp = windowViewpoint(data.building, f.index, order, ext.windows[Math.floor(ext.windows.length / 2)]!);
    if (!vp) return;
    const from = new THREE.Vector3(...vp.position);
    const dir = new THREE.Vector3(vp.normal[0], -0.08, vp.normal[1]).normalize();
    setView({ unitId: unit.id, src: backdrop.current.snapshot(from, dir, 960, 600) });
  }, [viewRequest, requestView, setView, data, facades]);

  // transición día/noche: el fondo se re-renderiza (desenfocado) mientras dura
  useEffect(() => {
    const syncEnv = () => {
      const n = light.uNight.value >= 0.5;
      if (n !== envNightRef.current) {
        envNightRef.current = n;
        setEnvNight(n);
      }
    };
    gsap.to(light.uNight, {
      value: night ? 1 : 0,
      duration: reduced ? 0 : 2.2,
      ease: 'power2.inOut',
      overwrite: true,
      onUpdate: () => {
        syncEnv();
        backdrop.current?.invalidate(1);
      },
      onComplete: () => {
        syncEnv();
        backdrop.current?.invalidate(1);
      },
    });
  }, [night, reduced, light]);

  return (
    <div className="relative size-full">
      {/* el canvas es decorativo para lectores de pantalla: todo se puede hacer con los controles HTML */}
      <Canvas
        aria-hidden
        frameloop={active ? 'always' : 'never'}
        shadows={shadows ? 'soft' : false}
        // en celular "bajo" no es 1: en pantallas de 3x se veía pixelado (reporte de un amigo de Jacobo)
        dpr={quality === 'alto' ? [1, 2] : quality === 'medio' ? [1, 1.75] : [1, 1.25]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ fov: FOV, near: 0.5, far: 3000, position: [cx + 60, 60, cz + 80] }}
        onPointerMissed={() => {
          // tocar el vacío cancela la entrada a una habitación
          window.clearTimeout(holdTimer.current);
          setHoveredLevel(null);
          setSelectedUnit(null);
        }}
      >
        {/* por dentro (recorrido en vivo) por las ventanas se ve la ciudad, no el estudio */}
        {/* con un piso abierto, solo el piso sobre el fondo de estudio, sin ciudad (Jacobo, 2026-11-26:
            "que solo se vea el piso; el fondo así está desagradable"); por dentro, la ciudad */}
        <Backdrop
          apiRef={backdrop}
          environment={environment}
          light={light}
          studio={(inUnit && !(in360Pano && data.liveInterior)) || stage.kind === 'piso'}
          reduced={reduced}
        >
          <Context
            frame={frame}
            facades={facades}
            shadows={shadows}
            high={high}
            light={light}
            real={realContext}
            footprint={data.building.footprint as [number, number][]}
          />
        </Backdrop>

        {/* escena del edificio (en vivo) */}
        <DayNightLights frame={frame} light={light} shadows={shadows} high={high} />
        <BuildingEnvironment map={environment} light={light} interior={in360Pano && data.liveInterior} />
        <BuildingModel
          realista={nivel === 'premium' ? data.buildingRealista : undefined}
          building={data.building}
          frame={frame}
          floors={data.floors}
          brandName={data.brandName}
          units={facadeUnits}
          light={light}
          cladMaps={cladMaps}
          linen={linen}
          selectedId={selectedId}
          gone={inUnit}
          isolate={stage.kind === 'piso'}
          floorPlans={levelPlans}
          planRealista={nivel === 'premium'}
          planHovered={planHovered}
          onPlanHover={setPlanHovered}
          onPlanSelect={(id) => {
            const u = data.units.find((x) => x.id === id);
            if (u) enterUnit(u);
          }}
          hoveredId={hoveredLevelId}
          pullDir={pullDir}
          colors={data.colors}
          reduced={reduced}
          interactive={active}
          shadows={shadows}
          onHover={setHoveredLevel}
          onSelect={(id) => router.push(routes.piso(data.slug, id))}
          onUnitHover={(slot, x, y) => {
            const u = slot === null ? undefined : data.units[slot];
            setHoveredUnit(u ? { id: u.id, x, y } : null);
            document.body.style.cursor = u ? 'pointer' : '';
          }}
          onUnitSelect={(slot, x, y) => {
            const u = data.units[slot];
            if (u) enterUnit(u, { x, y });
          }}
        />
        <UnitLights light={light} units={data.units} />
        <ExportHook />
        <CaptureHook
          footprint={data.building.footprint as [number, number][]}
          floorHeight={frame.floorHeight}
          floors={data.floors}
          spaces={captureSpaces}
        />
        <PoiProjector pois={poiGroups} anchors={anchors} />

        {/* maqueta de la unidad actual (bloque 3), o la que se prepara escondida desde el piso */}
        {modelUnit && data.unitPlans[modelUnit] && unitAnchor(data, frame, modelUnit) ? (
          <UnitModel
            key={`${modelUnit}-${nivel}`}
            plan={data.unitPlans[modelUnit]!.plan}
            spaces={data.unitPlans[modelUnit]!.spaces}
            realista={nivel === 'premium' ? data.unitPlans[modelUnit]!.realista : undefined}
            position={unitAnchor(data, frame, modelUnit)!}
            visible={inUnit && active}
            warm={!inUnit && active}
            selectedSpace={spaceId}
            hoveredSpace={hoveredSpace}
            reduced={reduced}
            shadows={shadows}
            cut={spaceId !== null && !in360}
            focus={spaceId !== null && !in360 ? spaceId : null}
            interior={in360Pano && data.liveInterior}
            onHover={setHoveredSpace}
            onSelect={(sid) => router.push(routes.espacio(data.slug, modelUnit, sid))}
            onReady={() => setUnitReady(`${modelUnit}-${nivel}`)}
          />
        ) : null}
        <PoiProjector pois={spaceLabels} anchors={spaceAnchors} />
        <PoiProjector pois={floorLabels} anchors={floorAnchors} anchor="bottom" />
        {currentPano && eye && !data.liveInterior ? (
          <PanoSphere key={spaceId} url={currentPano.url} position={eye} visible={in360} reduced={reduced} />
        ) : null}
        <PoiProjector pois={panoLinks} anchors={panoAnchors} />

        <Rig data={data} stage={stage} facade={facade} reduced={reduced} intro={intro} in360={in360} hold={holdCamera} pano={in360Pano && currentPano && eye ? { yaw: currentPano.yaw, eye, live: data.liveInterior } : null}
          vp={vpData && vpPoi ? { key: `${vpPoi.id}-${vpData.id}`, position: vpData.position, yaw: vpData.yaw } : null}
        />

        {!qualityLocked ? (
          <PerformanceMonitor
            // no cuenta durante una transición ni mientras carga algo pesado (al cargar Premium los
            // cuadros siempre caen un momento y el celular quedaba para siempre en la resolución
            // más baja). Si el equipo se recupera, sube otra vez hasta su techo.
            onDecline={() => {
              if (document.documentElement.dataset.camera === 'moving' || isLoading()) return;
              setQuality(lowerQuality(quality));
            }}
            onIncline={() => {
              if (isLoading()) return;
              const up = raiseQuality(quality, ceiling.current);
              if (up !== quality) setQuality(up);
            }}
            flipflops={4}
          />
        ) : null}
        <FovController wide={in360} reduced={reduced} />
        <ViewLayerController on={vpData !== null} />
        <ShadowFreeze frozen={stage.kind === 'piso' && shadows} />
        <ReadySignal />
        <FloorTagProjector
          tags={floorTags}
          anchors={tagAnchors}
          footprint={data.building.footprint as [number, number][]}
          floorHeight={frame.floorHeight}
          visible={active && !inUnit && vpData === null}
        />
      </Canvas>
      {/* los números de piso, solo con el edificio entero: con el piso aislado se cambia desde su panel */}
      <FloorTagLayer tags={floorTags} anchors={tagAnchors} visible={active && stage.kind === 'explorar' && vpData === null} currentId={selectedId} />
      <PoiLayer pois={poiGroups} anchors={anchors} visible={showPois} />
      {stage.kind === 'explorar' && active ? <ViewpointOverlay pois={data.pois} /> : null}
      <UnitTagLayer tags={floorLabels} anchors={floorAnchors} visible={stage.kind === 'piso' && active} hovered={planHovered} onHover={setPlanHovered} />
      <SpaceLabelLayer
        labels={panoLinks}
        anchors={panoAnchors}
        visible={in360}
        current={null}
        hovered={null}
        onHover={() => {}}
        ariaLabel="Ir a otro espacio"
        puerta
      />
      <SpaceLabelLayer
        // con un espacio elegido solo queda su etiqueta: el resto se hundió (los demás, en el panel)
        labels={spaceId ? spaceLabels.filter((l) => l.id === spaceId) : spaceLabels}
        anchors={spaceAnchors}
        // solo con la cámara ya en la habitación y la maqueta lista: en pleno vuelo desde el piso
        // ensuciaban la pantalla (Jacobo, 2026-11-30)
        visible={inUnit && active && !in360 && !holdCamera && cameraIdle}
        current={spaceId}
        hovered={hoveredSpace}
        onHover={setHoveredSpace}
      />
      <UnitOverlay data={data} visible={(stage.kind === 'explorar' || stage.kind === 'piso') && active} />
      <TourGuide step={guideStep} active={active} />
    </div>
  );
}

/**
 * Plantas de piso pedidas aparte (D-058): primero la del piso abierto y, en tiempo
 * libre, las demás. Así no viajan dentro de cada página.
 */
function useLevelPlans(sources: SceneData['levelPlanSources'], priority: string | null) {
  const [plans, setPlans] = useState<Record<string, { plan: PlanGeometry; spaces: FloorPlanSpace[]; realista?: string }>>({});
  const asked = useRef(new Set<string>());
  useEffect(() => {
    let alive = true;
    const askedIds = asked.current;
    const load = (id: string) => {
      const src = sources[id];
      if (!src || askedIds.has(id)) return;
      askedIds.add(id);
      fetch(src.url)
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
        .then((svg) => {
          // si el efecto se reinició mientras bajaba (modo estricto, o los datos llegaron otra vez),
          // se olvida que se pidió: si no, ese piso se quedaba para siempre sin planta (la vista
          // guiada salía con plantas distintas entre sí)
          if (!alive) {
            askedIds.delete(id);
            return;
          }
          const plan = parsePlan(svg, src.url);
          setPlans((p) => ({ ...p, [id]: { plan, spaces: src.spaces, realista: src.realista } }));
        })
        .catch(() => askedIds.delete(id));
    };
    if (priority) load(priority);
    const rest = () => Object.keys(sources).forEach(load);
    const idle = 'requestIdleCallback' in window;
    const h = idle ? window.requestIdleCallback(rest, { timeout: 4000 }) : window.setTimeout(rest, 2500);
    return () => {
      alive = false;
      // lo que quedó en vuelo se vuelve a pedir en la próxima pasada
      if (priority) askedIds.delete(priority);
      if (idle) window.cancelIdleCallback(h);
      else window.clearTimeout(h);
    };
  }, [sources, priority]);
  return plans;
}
