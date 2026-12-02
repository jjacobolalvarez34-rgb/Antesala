'use client';

import { Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { useNivel } from '@/components/hotel/Nivel';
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
export default function RoomViewer({ plan, spaces, realista, hrefs, dome = false, onPick, onReady }: RoomViewerProps) {
  const router = useRouter();
  const nivel = useNivel();
  const quality = useTour((s) => s.quality);
  const [hovered, setHovered] = useState<string | null>(null);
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
  const pick = (sid: string) => {
    if (onPick) return onPick(sid);
    const href = hrefs[sid];
    if (href) router.push(href as Parameters<typeof router.push>[0]);
  };
  const w = plan.width / 100;
  const h = plan.height / 100;
  const d = Math.max(w, h) * 1.35 + 2;
  const shadows = quality === 'alto' || quality === 'medio';

  return (
    <Canvas
      shadows={shadows ? 'soft' : false}
      dpr={quality === 'alto' ? [1, 2] : [1, 1.75]}
      gl={{ antialias: true, alpha: true }}
      // el domo, un poco más de lado: se lee la cúpula (más de arriba solo se ve el piso)
      camera={{ fov: 35, near: 0.1, far: 200, position: dome ? [d * 0.62, d * 0.62, d * 0.95] : [d * 0.55, d * 0.95, d * 0.8] }}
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
        ? labels.map((l) => (
            <Html key={l.id} position={l.pos} center zIndexRange={[20, 0]}>
              <button
                type="button"
                onClick={() => pick(l.id)}
                onPointerEnter={() => setHovered(l.id)}
                onPointerLeave={() => setHovered((h) => (h === l.id ? null : h))}
                className={`relative rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap shadow-sm transition-colors after:absolute after:-inset-2 after:content-[''] ${
                  hovered === l.id ? 'bg-bone text-ink' : 'bg-ink/80 text-bone backdrop-blur-sm'
                }`}
              >
                {l.name}
              </button>
            </Html>
          ))
        : null}
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.15}
        target={[0, 0.6, 0]}
        minDistance={d * 0.55}
        maxDistance={d * 1.6}
        minPolarAngle={0.25}
        maxPolarAngle={1.25}
        autoRotate={spin && ready}
        autoRotateSpeed={0.8}
      />
    </Canvas>
  );
}
