'use client';

/* eslint-disable @next/next/no-img-element -- miniaturas del contenido del hotel (ver components/gallery/Gallery.tsx) */
import { ArrowUp, Hand, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';

import { useT } from '@/components/i18n/Lang';
import { panoGiro } from '@/lib/pano';
import { cn } from '@/lib/utils';

export interface Espacio360 {
  id: string;
  name: string;
  /** url del 360° (equirectangular) */
  url: string;
  /** hacia dónde mira al entrar (radianes, convención de pipeline/panos.mjs) */
  yaw?: number;
  hotspots: { yaw: number; pitch: number; label: string; target?: string }[];
  /** miniatura para la fila de abajo */
  foto?: string;
}

/**
 * La unidad en 360°, de espacio en espacio (Jacobo, 2026-12-10: "que se abra en el 360 directamente,
 * con botones para ir de espacio en espacio como en el libre de Niebla Alta"). Pantalla completa,
 * three.js solo (sin la escena): se carga cuando se abre. Los botones flotan sobre la puerta hacia
 * cada espacio; abajo, todos los espacios en fila. Al cambiar de espacio se avanza (acerca y funde)
 * mirando hacia donde se iba, como quien camina.
 * Convención igual a components/scene/PanoSphere.tsx: la columna u mira en (cos 2πu, sin 2πu).
 */
export function Recorrido360({ titulo, espacios, inicio, onClose }: { titulo: string; espacios: Espacio360[]; inicio?: string; onClose: () => void }) {
  const tr = useT();
  const host = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(() => espacios.find((e) => e.id === inicio)?.id ?? espacios[0]?.id);
  const [cargando, setCargando] = useState(true);
  const [pista, setPista] = useState(true);
  const botones = useRef(new Map<string, HTMLButtonElement>());
  // estado de la cámara fuera de React: se mueve en cada cuadro
  const cam = useRef({ yaw: 0, pitch: 0, fov: 72, objetivoFov: 72 });
  const api = useRef<{ ir: (id: string, rumbo?: number) => void } | null>(null);
  const espacio = espacios.find((e) => e.id === actual);

  useEffect(() => {
    const el = host.current;
    if (!el || !espacios.length) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = 'none';
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 100);
    const geo = new THREE.SphereGeometry(10, 64, 32);
    geo.scale(-1, 1, 1);
    // dos esferas: la de ahora y la que entra, para fundir de una a otra
    const mallas: THREE.Mesh[] = [];
    const capa = () => {
      const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false });
      const mesh = new THREE.Mesh(geo, m);
      scene.add(mesh);
      mallas.push(mesh);
      return m;
    };
    const capas = [capa(), capa()];
    let frente = 0;
    const loader = new THREE.TextureLoader();
    const cache = new Map<string, Promise<THREE.Texture>>();
    const cargar = (url: string) => {
      let p = cache.get(url);
      if (!p) {
        p = loader.loadAsync(url).then((t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = renderer.capabilities.getMaxAnisotropy();
          return t;
        });
        cache.set(url, p);
      }
      return p;
    };
    let fundido = 1; // 0 → 1 mientras entra la nueva
    let vivo = true;
    const c = cam.current;

    const ir = (id: string, rumbo?: number) => {
      const e = espacios.find((x) => x.id === id);
      if (!e) return;
      setCargando(true);
      // "caminar" hacia la puerta: se acerca mientras carga
      c.objetivoFov = 52;
      cargar(e.url).then((t) => {
        if (!vivo) return;
        const atras = capas[frente]!;
        frente = 1 - frente;
        const nueva = capas[frente]!;
        // los 360° renderizados tienen el norte al centro (lib/pano.ts)
        mallas[frente]!.rotation.y = panoGiro(e.url);
        nueva.map = t;
        nueva.needsUpdate = true;
        nueva.opacity = 0;
        atras.opacity = 1;
        fundido = 0;
        // se llega mirando hacia donde se iba (si se viene de un botón) o hacia la ventana
        c.yaw = rumbo ?? e.yaw ?? 0;
        c.pitch = 0;
        c.fov = 60;
        c.objetivoFov = 72;
        setActual(id);
        setCargando(false);
        // los vecinos se precargan: el siguiente paso entra sin espera
        for (const h of e.hotspots) {
          const v = espacios.find((x) => x.id === h.target);
          if (v) void cargar(v.url);
        }
      });
    };
    api.current = { ir };
    ir(actual!);

    const medir = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);

    // arrastrar para mirar, rueda o pellizco para acercar
    const punteros = new Map<number, { x: number; y: number }>();
    let distancia = 0;
    const abajo = (e: PointerEvent) => {
      renderer.domElement.setPointerCapture(e.pointerId);
      punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
      setPista(false);
    };
    const mover = (e: PointerEvent) => {
      const p = punteros.get(e.pointerId);
      if (!p) return;
      if (punteros.size === 2) {
        const [a, b] = [...punteros.values()];
        const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        if (distancia) c.objetivoFov = THREE.MathUtils.clamp(c.objetivoFov * (distancia / d), 35, 90);
        distancia = d;
      } else {
        const k = (c.fov / 72) * 0.0042;
        c.yaw += (e.clientX - p.x) * k;
        c.pitch = THREE.MathUtils.clamp(c.pitch + (e.clientY - p.y) * k, -1.3, 1.3);
      }
      punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const arriba = (e: PointerEvent) => {
      punteros.delete(e.pointerId);
      distancia = 0;
    };
    const rueda = (e: WheelEvent) => {
      e.preventDefault();
      c.objetivoFov = THREE.MathUtils.clamp(c.objetivoFov + e.deltaY * 0.04, 35, 90);
    };
    const cv = renderer.domElement;
    cv.addEventListener('pointerdown', abajo);
    cv.addEventListener('pointermove', mover);
    cv.addEventListener('pointerup', arriba);
    cv.addEventListener('pointercancel', arriba);
    cv.addEventListener('wheel', rueda, { passive: false });

    const v = new THREE.Vector3();
    let raf = 0;
    const cuadro = () => {
      raf = requestAnimationFrame(cuadro);
      c.fov += (c.objetivoFov - c.fov) * 0.12;
      camera.fov = c.fov;
      camera.updateProjectionMatrix();
      const cp = Math.cos(c.pitch);
      camera.lookAt(Math.cos(c.yaw) * cp, Math.sin(c.pitch), Math.sin(c.yaw) * cp);
      if (fundido < 1) {
        fundido = Math.min(1, fundido + 0.06);
        capas[frente]!.opacity = fundido;
        capas[1 - frente]!.opacity = 1 - fundido;
      } else {
        capas[frente]!.opacity = 1;
        capas[1 - frente]!.opacity = 0;
      }
      renderer.render(scene, camera);
      // los botones siguen a su puerta; detrás de la cámara se esconden
      const w = el.clientWidth;
      const h = el.clientHeight;
      for (const [key, b] of botones.current) {
        const [y, pt] = key.split('|').slice(1).map(Number) as [number, number];
        const q = Math.cos(pt);
        v.set(Math.cos(y) * q, Math.sin(pt), Math.sin(y) * q).project(camera);
        const visible = v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15;
        b.style.opacity = visible ? '1' : '0';
        b.style.pointerEvents = visible ? 'auto' : 'none';
        b.style.transform = `translate(-50%, -50%) translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
      }
    };
    cuadro();

    return () => {
      vivo = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      cv.removeEventListener('wheel', rueda);
      renderer.dispose();
      geo.dispose();
      capas.forEach((m) => m.dispose());
      void Promise.all([...cache.values()].map((p) => p.then((t) => t.dispose(), () => {})));
      el.removeChild(cv);
      api.current = null;
    };
    // se arma una vez; los cambios de espacio pasan por api.ir
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // teclado: Esc cierra, flechas miran
  const cerrar = useCallback(() => onClose(), [onClose]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar();
      if (e.key === 'ArrowLeft') cam.current.yaw -= 0.15;
      if (e.key === 'ArrowRight') cam.current.yaw += 0.15;
    };
    window.addEventListener('keydown', k);
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', k);
      document.body.style.overflow = antes;
    };
  }, [cerrar]);
  useEffect(() => {
    const t = window.setTimeout(() => setPista(false), 5000);
    return () => window.clearTimeout(t);
  }, []);

  // en body: algún contenedor de la página crea su propio apilamiento y el encabezado quedaba encima
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={tr('{x} en 360°', { x: titulo })} className="fixed inset-0 z-[120] bg-ink text-bone">
      <div ref={host} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* las puertas: un botón por cada espacio al que se puede pasar desde aquí */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {espacio?.hotspots.map((h) =>
          h.target ? (
            <button
              key={`${espacio.id}-${h.target}`}
              ref={(b) => {
                const k = `${h.target}|${h.yaw}|${h.pitch}`;
                if (b) botones.current.set(k, b);
                else botones.current.delete(k);
              }}
              type="button"
              onClick={() => api.current?.ir(h.target!, h.yaw)}
              className="puerta-360 group absolute top-0 left-0 flex items-center gap-2.5 rounded-full py-1.5 pr-4 pl-1.5 text-left opacity-0 transition-opacity duration-300"
            >
              <span aria-hidden className="relative grid size-9 place-items-center rounded-full bg-[var(--c360)] text-[var(--c360-ink)]">
                <span className="absolute inset-0 animate-ping rounded-full bg-[var(--c360)] opacity-40 [animation-duration:2.4s]" />
                <ArrowUp className="relative size-4" />
              </span>
              <span className="leading-tight">
                <span className="block text-[10px] tracking-[0.16em] text-bone/70 uppercase">{tr('Pasar a')}</span>
                <span className="block text-[15px] font-medium">{h.label}</span>
              </span>
            </button>
          ) : null,
        )}
      </div>

      {/* arriba: dónde se está y cerrar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 bg-gradient-to-b from-ink/80 to-transparent px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-10 md:px-8">
        <div className="min-w-0">
          <p className="truncate text-[11px] tracking-[0.18em] text-bone/70 uppercase">
            {titulo} · {tr('Imagen ilustrativa')}
          </p>
          <p className="mt-1 truncate font-display text-[28px] leading-none italic md:text-[36px]">{espacio?.name}</p>
        </div>
        <button
          type="button"
          onClick={cerrar}
          aria-label={tr('Cerrar el 360°')}
          className="pointer-events-auto grid size-11 flex-none place-items-center rounded-full border border-bone/30 bg-ink/50 backdrop-blur-md transition-colors hover:bg-ink/80"
        >
          <X className="size-5" />
        </button>
      </div>

      {cargando ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="size-10 animate-spin rounded-full border-2 border-bone/25 border-t-bone" />
        </div>
      ) : null}
      {pista && !cargando ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="flex flex-col items-center gap-2">
            <span className="montaje-manito grid size-14 place-items-center rounded-full bg-ink/55 backdrop-blur-sm">
              <Hand className="size-6" />
            </span>
            <span className="rounded-full bg-ink/55 px-3 py-1 text-xs backdrop-blur-sm">{tr('Arrastre para mirar alrededor')}</span>
          </span>
        </div>
      ) : null}

      {/* abajo: todos los espacios */}
      <nav aria-label={tr('Espacios')} className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 to-transparent pt-10 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <ul className="scrollbar-none mx-auto flex max-w-4xl gap-2.5 overflow-x-auto px-4 md:justify-center md:px-8">
          {espacios.map((e) => (
            <li key={e.id} className="flex-none">
              <button
                type="button"
                aria-current={e.id === actual ? 'true' : undefined}
                onClick={() => e.id !== actual && api.current?.ir(e.id)}
                className={cn(
                  'flex items-center gap-2.5 rounded-full border py-1 pr-4 pl-1 text-sm transition-colors',
                  e.id === actual ? 'border-[var(--c360)] bg-[var(--c360)] text-[var(--c360-ink)]' : 'border-bone/25 bg-ink/50 text-bone backdrop-blur-md hover:border-bone/60',
                )}
              >
                {e.foto ? <img src={e.foto} alt="" className="size-9 rounded-full object-cover" /> : <span aria-hidden className="size-9 rounded-full bg-bone/15" />}
                <span className="font-medium whitespace-nowrap">{e.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>,
    document.body,
  );
}
