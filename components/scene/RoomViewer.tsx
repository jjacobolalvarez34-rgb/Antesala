'use client';

import { Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

import { useNivel } from '@/components/hotel/Nivel';
import { useT } from '@/components/i18n/Lang';
import { polygonLabelPoint } from '@/lib/plan';
import type { PlanGeometry } from '@/lib/types';
import { useTour } from '@/lib/store';

import { setGltfRenderer } from './gltf';
import { UnitModel, type UnitSpaceMeta } from './UnitModel';

export interface RoomViewerProps {
  plan: PlanGeometry;
  spaces: UnitSpaceMeta[];
  /** maqueta horneada (Premium, D-075) */
  realista?: string;
  /** a dónde lleva tocar cada espacio (sus fotos y 360°) */
  hrefs: Record<string, string>;
  /** domo de glamping: cúpula geodésica en vez de muros (D-101) */
  dome?: boolean;
  /** tocar un espacio: si se da, en vez de ir a su página (en la vista guiada se abre ahí mismo) */
  onPick?: (spaceId: string) => void;
  /** la maqueta ya está completa (compilada y, en Premium, la horneada): se quita el cristal de carga */
  onReady?: () => void;
  /** el espacio señalado, controlado desde afuera (la fila de nombres bajo la maqueta) */
  hovered?: string | null;
  onHoverChange?: (id: string | null) => void;
}

/** registra el renderer para leer los GLB con texturas KTX2 (igual que la escena completa) */
function RendererHook() {
  const gl = useThree((s) => s.gl);
  useEffect(() => setGltfRenderer(gl), [gl]);
  return null;
}

/**
 * La maqueta de una habitación sola, sin el edificio (paquete "solo habitaciones", Jacobo
 * 2026-11-30): un lienzo propio y liviano, con luz de estudio. Se gira con el dedo, da una
 * vuelta lenta al abrir y al tocar un espacio lleva a sus fotos y 360°.
 */
export default function RoomViewer({ plan, spaces, realista, hrefs, dome = false, onPick, onReady, hovered: hoveredProp, onHoverChange }: RoomViewerProps) {
  const router = useRouter();
  const nivel = useNivel();
  const quality = useTour((s) => s.quality);
  const [hoveredOwn, setHoveredOwn] = useState<string | null>(null);
  const hovered = hoveredProp !== undefined ? hoveredProp : hoveredOwn;
  const setHovered = (v: string | null | ((h: string | null) => string | null)) => {
    const next = typeof v === 'function' ? v(hovered) : v;
    setHoveredOwn(next);
    onHoverChange?.(next);
  };
  const [spin, setSpin] = useState(true);
  const [ready, setReady] = useState(false);
  // el nombre de cada espacio sobre la maqueta: se sabe a dónde lleva cada clic (Jacobo, 2026-12-02)
  const labels = useMemo(() => {
    const names = new Map(spaces.map((s) => [s.id, s.name]));
    return plan.spaces.flatMap((s) => {
      const name = names.get(s.id);
      if (!name || !s.points.length) return [];
      const [px, pz] = polygonLabelPoint(s.points);
      return [{ id: s.id, name, pos: [px * 0.01 - plan.width / 200, dome ? 1.1 : 1.4, pz * 0.01 - plan.height / 200] as [number, number, number] }];
    });
  }, [plan, spaces, dome]);
  // doble toque para entrar (Jacobo, 2026-12-10: "para que no den un clic sin querer"): el primero
  // señala el espacio y avisa; el segundo sobre el mismo espacio (o sobre su nombre) entra
  const tr = useT();
  const [armado, setArmadoState] = useState<{ id: string; t: number } | null>(null);
  // también en una ref: la maqueta guarda el onSelect de su primer render y leería un estado viejo
  const armadoRef = useRef<{ id: string; t: number } | null>(null);
  const setArmado = (v: { id: string; t: number } | null) => {
    armadoRef.current = v;
    setArmadoState(v);
  };
  useEffect(() => {
    if (!armado) return;
    const id = window.setTimeout(() => {
      armadoRef.current = null;
      setArmadoState(null);
    }, 5000);
    return () => window.clearTimeout(id);
  }, [armado]);
  const entrar = (sid: string) => {
    setArmado(null);
    if (onPick) return onPick(sid);
    const href = hrefs[sid];
    if (href) router.push(href as Parameters<typeof router.push>[0]);
  };
  const pick = (sid: string) => {
    const a = armadoRef.current;
    if (a?.id === sid && Date.now() - a.t < 5000) return entrar(sid);
    setArmado({ id: sid, t: Date.now() });
    setHovered(sid);
  };
  const otraVez = tr('Toque otra vez para entrar');
  const w = plan.width / 100;
  const h = plan.height / 100;
  const FOV = 35;
  const radius = Math.hypot(w, h) / 2;
  const d = (radius / Math.tan(((FOV / 2) * Math.PI) / 180)) * 0.78;
  const dir = dome ? [0.6, 0.55, 0.85] : [0.5, 0.85, 0.75];
  const len = Math.hypot(dir[0]!, dir[1]!, dir[2]!);
  const cam: [number, number, number] = [(dir[0]! / len) * d, (dir[1]! / len) * d, (dir[2]! / len) * d];
  const shadows = quality === 'alto' || quality === 'medio';

  return (
    <Canvas
      shadows={shadows ? 'soft' : false}
      dpr={quality === 'alto' ? [1, 2] : [1, 1.75]}
      gl={{ antialias: true, alpha: true }}
      // el domo, un poco más de lado: se lee la cúpula (más de arriba solo se ve el piso)
      camera={{ fov: FOV, near: 0.1, far: 200, position: cam }}
      className="touch-none"
      onPointerDown={() => setSpin(false)}
    >
      <RendererHook />
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={1.1} color="#dfe6ec" position={[0, 20, 0]} rotation-x={Math.PI / 2} scale={[40, 40, 1]} />
        <Lightformer form="rect" intensity={2.4} color="#ffe2bd" position={[14, 8, 10]} scale={[10, 5, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#e8e4dc" position={[-14, 5, 0]} rotation-y={Math.PI / 2} scale={[30, 8, 1]} />
      </Environment>
      <ambientLight intensity={0.25} />
      <directionalLight
        position={[w * 0.6 + 3, 9, h * 0.4 + 4]}
        intensity={1.6}
        color="#fff1dc"
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-d}
        shadow-camera-right={d}
        shadow-camera-top={d}
        shadow-camera-bottom={-d}
        shadow-bias={-0.0004}
      />
      {/* un piso de estudio que recibe la sombra de la maqueta */}
      {shadows ? (
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]} receiveShadow>
          <planeGeometry args={[d * 3, d * 3]} />
          <shadowMaterial opacity={0.18} />
        </mesh>
      ) : null}
      <UnitModel
        plan={plan}
        spaces={spaces}
        realista={nivel === 'premium' ? realista : undefined}
        position={[0, 0, 0]}
        visible
        selectedSpace={null}
        hoveredSpace={hovered}
        reduced={false}
        shadows={shadows}
        cut
        dome={dome}
        onHover={setHovered}
        onSelect={pick}
        onReady={() => {
          setReady(true);
          onReady?.();
        }}
      />
      {ready
        ? labels.filter((l) => l.id === hovered || l.id === armado?.id).map((l) => (
            <Html key={l.id} position={l.pos} center zIndexRange={[20, 0]}>
              <button
                type="button"
                // tocar el nombre ya es el segundo toque: entra de una
                onClick={() => entrar(l.id)}
                onPointerEnter={() => setHovered(l.id)}
                onPointerLeave={() => setHovered((h) => (h === l.id ? null : h))}
                className={`relative rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap shadow-sm transition-colors after:absolute after:-inset-2 after:content-[''] ${
                  armado?.id === l.id ? 'boton-360 border-0 px-3 py-1.5' : hovered === l.id ? 'bg-bone text-ink' : 'bg-ink/80 text-bone backdrop-blur-sm'
                }`}
              >
                {l.name}
                {armado?.id === l.id ? <span className="block text-[10px] font-normal opacity-80">{otraVez}</span> : null}
              </button>
            </Html>
          ))
        : null}
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.15}
        target={[0, dome ? 1.2 : 0.6, 0]}
        minDistance={d * 0.45}
        maxDistance={d * 1.5}
        minPolarAngle={0.25}
        maxPolarAngle={1.25}
        autoRotate={spin && ready}
        autoRotateSpeed={0.8}
      />
    </Canvas>
  );
}
