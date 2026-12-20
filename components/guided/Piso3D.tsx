'use client';

import { Html, OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { useT } from '@/components/i18n/Lang';
import { FloorPlanModel } from '@/components/scene/FloorPlanModel';
import { createLightUniforms } from '@/components/scene/windows';
import type { LevelPlanSource } from '@/lib/level-plans';
import { parsePlan, polygonLabelPoint } from '@/lib/plan';
import type { PlanGeometry } from '@/lib/types';
import { cn } from '@/lib/utils';

const FREE = '#4d6b3c';
const TAKEN = '#9a4a33';

/**
 * La planta de un piso en 3D dentro de la vista guiada: el mismo modelo del modo libre
 * (`FloorPlanModel`), sólido, que se gira con el dedo o el mouse y cuyas habitaciones se tocan.
 * Reemplaza al giro de fotos, que al arrastrar mezclaba dos ángulos y se veía doble (Jacobo
 * 2026-12-19: "no se ve el 3D que teníamos en el modo libre").
 */
export default function Piso3D({
  source,
  area,
  onPick,
}: {
  source: LevelPlanSource;
  area: { l: number; t: number; r: number; b: number };
  onPick: (id: string, isUnit: boolean) => void;
}) {
  const tr = useT();
  const [plan, setPlan] = useState<PlanGeometry | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(source.url)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((svg) => alive && setPlan(parsePlan(svg, source.url)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [source.url]);
  const light = useMemo(() => createLightUniforms(), []);
  // los letreros van a una capa propia: sin ella, drei a veces no encontraba dónde poner el primero
  const capa = useRef<HTMLDivElement>(null);

  // el número de cada unidad sobre su planta, con su punto verde o terracota (como el modo libre)
  const letreros = useMemo(() => {
    if (!plan) return [];
    return source.spaces.flatMap((sp) => {
      const poly = sp.kind === 'unit' && sp.unitId ? plan.spaces.find((p) => p.id === sp.id) : undefined;
      if (!poly || !sp.unitId) return [];
      const [lx, ly] = polygonLabelPoint(poly.points);
      return [
        {
          id: sp.unitId,
          corto: sp.name.match(/\d+[A-Za-z]?$/)?.[0] ?? sp.name,
          nombre: sp.name,
          ocupada: sp.occupied === true,
          pos: [lx / 100 - plan.width / 200, 1.6, ly / 100 - plan.height / 200] as [number, number, number],
        },
      ];
    });
  }, [plan, source.spaces]);

  // la cámara a tres cuartos, a la distancia que hace caber la planta en el área libre
  // (el círculo que la envuelve cabe en el campo de visión más estrecho, así no se corta al girarla)
  const ancho = area.r - area.l;
  const alto = area.b - area.t;
  const radio = plan ? Math.hypot(plan.width, plan.height) / 200 : 12;
  const medioV = (32 / 2) * (Math.PI / 180);
  const medioH = Math.atan(Math.tan(medioV) * (ancho / Math.max(alto, 1)));
  // en pantallas anchas manda el alto, y la planta (más ancha que honda) deja margen: se acerca un poco más
  const dist = (radio / Math.sin(Math.min(medioV, medioH))) * (medioH < medioV ? 0.92 : 0.74);

  return (
    <motion.div
      className="absolute"
      style={{ left: area.l, top: area.t, width: ancho, height: alto }}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
    >
      {plan ? (
        <Canvas
          key={source.url}
          dpr={[1, 1.75]}
          gl={{ antialias: true, alpha: true }}
          camera={{ fov: 32, near: 0.1, far: 400, position: [0, dist * 0.78, dist * 0.62] }}
          style={{ touchAction: 'none' }}
        >
          <ambientLight intensity={0.95} color="#fff8ee" />
          <hemisphereLight args={['#f5f1e8', '#b9ad9c', 0.7]} />
          <directionalLight position={[8, 14, 6]} intensity={1.2} />
          <FloorPlanModel
            plan={plan}
            spaces={source.spaces}
            position={[0, 0, 0]}
            visible
            hovered={hovered}
            reduced
            shadows={false}
            light={light}
            onHover={setHovered}
            onSelect={(id) => onPick(id, true)}
          />
          {letreros.map((l) => (
            <Html key={l.id} position={l.pos} center zIndexRange={[20, 0]} portal={capa as React.RefObject<HTMLElement>}>
              <button
                type="button"
                aria-label={l.nombre}
                onClick={() => onPick(l.id, true)}
                onPointerEnter={() => setHovered(l.id)}
                onPointerLeave={() => setHovered((h) => (h === l.id ? null : h))}
                className={cn(
                  "pointer-events-auto relative flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap shadow-sm transition-colors after:absolute after:-inset-2 after:content-['']",
                  hovered === l.id ? 'bg-ink text-bone' : 'bg-bone/90 text-ink backdrop-blur-sm',
                )}
              >
                <span aria-hidden className="size-1.5 rounded-full" style={{ background: l.ocupada ? TAKEN : FREE }} />
                {hovered === l.id ? l.nombre : l.corto}
              </button>
            </Html>
          ))}
          <OrbitControls
            makeDefault
            target={[0, 0, 0]}
            enableDamping
            dampingFactor={0.08}
            enablePan={false}
            minDistance={dist * 0.45}
            maxDistance={dist * 1.6}
            minPolarAngle={0.15}
            maxPolarAngle={1.25}
            rotateSpeed={0.6}
          />
        </Canvas>
      ) : null}
      <div ref={capa} aria-hidden={!plan} className="pointer-events-none absolute inset-0 overflow-hidden" />
      {plan ? null : (
        <div role="status" className="absolute inset-0 grid place-items-center text-xs tracking-[0.2em] text-ink/60 uppercase">
          {tr('Cargando el piso…')}
        </div>
      )}
    </motion.div>
  );
}
