"use client";

import { Hand, Maximize2, Minimize2, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

import { t, type Lang } from "@/lib/i18n";
import { anguloPantalla, MENSAJE_PRUEBA, mirada, orientacionACuaternion, pedirPermiso, pidePermiso, probarGiroscopio } from "@/lib/giroscopio";
import { GIROSCOPIO_360 } from "@/lib/motion";

/**
 * 360° dentro de la página para los salones (2026-12-06). A diferencia de PanoViewer (pantalla
 * completa), al cambiar de imagen no reinicia la mirada: funde una imagen con la otra desde el
 * mismo ángulo, para que se vea que es el mismo lugar con otro montaje. Arrastrar gira, rueda o
 * pellizco acercan y, en el celular, el giroscopio mueve la vista si la persona lo acepta.
 */
/**
 * `compacto`: para cajas angostas (el mosaico de la portada, ~170 px). El botón del giroscopio queda
 * solo con su ícono y arriba a la izquierda, así no choca con el nombre del espacio que va abajo.
 */
/** `giro`: hacia dónde se mira al abrir (grados desde el centro, positivo a la derecha). Después manda la persona. */
/** Sin WebGL no se crea el visor (reventaba la página): queda el centro de la imagen, quieto. */
export function MontajeViewer({ url, alt, file, lang = "es", compacto = false, giro = 0 }: { url: string; alt: string; file: string; lang?: Lang; compacto?: boolean; giro?: number }) {
  const host = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const giroInicial = useRef(giro);
  // la manito que indica que se puede mover: se va con el primer toque (Jacobo, 2026-12-09)
  const [hint, setHint] = useState(true);
  // pantalla completa: la del navegador si existe; si no (iPhone), la caja ocupa toda la ventana
  const [full, setFull] = useState<"no" | "api" | "css">("no");
  const api = useRef<{ show: (u: string) => void; gyro: (on: boolean) => void } | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error" | "sin-gl">("loading");
  const [gyro, setGyro] = useState<"no" | "off" | "on">("no");
  // por qué no se pudo usar el movimiento (se muestra un momento y se va)
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      // sin WebGL: la imagen quieta (se decide en el navegador, después de montar)
      const t = window.setTimeout(() => setState("sin-gl"), 0);
      return () => window.clearTimeout(t);
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(80, el.clientWidth / Math.max(1, el.clientHeight), 0.1, 100);
    const uniforms = {
      tA: { value: null as THREE.Texture | null },
      tB: { value: null as THREE.Texture | null },
      uMix: { value: 1 },
    };
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D tA;
        uniform sampler2D tB;
        uniform float uMix;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float lon = atan(d.x, -d.z);
          float lat = asin(clamp(d.y, -1.0, 1.0));
          vec2 uv = vec2(0.5 + lon / 6.2831853, 0.5 + lat / 3.1415927);
          gl_FragColor = vec4(mix(texture2D(tA, uv).rgb, texture2D(tB, uv).rgb, uMix), 1.0);
          #include <colorspace_fragment>
        }`,
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), mat));

    const loader = new THREE.TextureLoader();
    let alive = true;
    let fadeFrom = 0;
    let wanted = "";
    const show = (u: string) => {
      wanted = u;
      setState("loading");
      loader.load(
        u,
        (t) => {
          if (!alive || u !== wanted) return t.dispose();
          t.colorSpace = THREE.SRGBColorSpace;
          t.wrapS = THREE.RepeatWrapping;
          t.minFilter = THREE.LinearFilter;
          t.generateMipmaps = false;
          const old = uniforms.tA.value;
          uniforms.tA.value = uniforms.tB.value ?? t;
          if (old && old !== uniforms.tA.value) old.dispose();
          uniforms.tB.value = t;
          uniforms.uMix.value = 0;
          fadeFrom = performance.now();
          setState("ready");
        },
        undefined,
        () => alive && u === wanted && setState("error"),
      );
    };

    // mirada: el centro de la imagen mira a la tarima; arranca un poco hacia abajo
    let lon = -Math.PI / 2 + THREE.MathUtils.degToRad(giroInicial.current);
    let lat = -0.06;
    let vLon = 0;
    let vLat = 0;
    const portrait = window.innerWidth < window.innerHeight;
    const FOV_MAX = portrait ? 110 : 95;
    let fov = portrait ? 95 : 80;
    let drag: { x: number; y: number } | null = null;
    const pts = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    // giroscopio (lib/giroscopio.ts): la última lectura, el giro que alinea el sensor con la mirada que
    // había al prenderlo (así no salta) y lo que el dedo corre a los lados mientras está prendido
    let lectura: { a: number; b: number; g: number } | null = null;
    let giroOn = false;
    let alinear: number | null = null;
    const qSensor = new THREE.Quaternion();
    const qAlinear = new THREE.Quaternion();
    const qMeta = new THREE.Quaternion();
    const Y = new THREE.Vector3(0, 1, 0);
    const onDown = (e: PointerEvent) => {
      el.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      drag = { x: e.clientX, y: e.clientY };
      vLon = vLat = 0;
      setHint(false);
    };
    const onMove = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        if (pinch) fov = THREE.MathUtils.clamp(fov * (pinch / d), 40, FOV_MAX);
        pinch = d;
        return;
      }
      if (!drag) return;
      const k = (fov / 75) * 0.0058;
      vLon = -(e.clientX - drag.x) * k;
      vLat = (e.clientY - drag.y) * k;
      if (giroOn && alinear !== null) alinear += vLon;
      else {
        lon += vLon;
        lat = THREE.MathUtils.clamp(lat + vLat, -1.35, 1.35);
      }
      drag = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = 0;
      if (!pts.size) drag = null;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      fov = THREE.MathUtils.clamp(fov + e.deltaY * 0.04, 40, FOV_MAX);
    };
    const onOrient = (e: DeviceOrientationEvent) => {
      if (!giroOn || e.alpha == null || e.beta == null || e.gamma == null) return;
      lectura = { a: e.alpha, b: e.beta, g: e.gamma };
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("deviceorientation", onOrient);
    const ro = new ResizeObserver(() => {
      renderer.setSize(el.clientWidth, el.clientHeight);
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
    });
    ro.observe(el);
    const dir = new THREE.Vector3();
    let cuadro = 0;
    renderer.setAnimationLoop(() => {
      if (!drag && !giroOn) {
        lon += vLon;
        lat = THREE.MathUtils.clamp(lat + vLat, -1.35, 1.35);
        vLon *= 0.86;
        vLat *= 0.86;
      }
      if (uniforms.uMix.value < 1) uniforms.uMix.value = Math.min(1, (performance.now() - fadeFrom) / 700);
      camera.fov += (fov - camera.fov) * 0.2;
      camera.updateProjectionMatrix();
      if (giroOn && lectura) {
        orientacionACuaternion(lectura.a, lectura.b, lectura.g, anguloPantalla(), qSensor);
        // al prenderlo: se gira el sensor para que mire hacia donde ya se miraba (solo a los lados;
        // arriba y abajo los da el celular, así el horizonte queda derecho)
        if (alinear === null) {
          alinear = lon - mirada(qSensor).lon;
          camera.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), dir.set(Math.cos(lon) * Math.cos(lat), Math.sin(lat), Math.sin(lon) * Math.cos(lat)), Y));
        }
        qMeta.copy(qAlinear.setFromAxisAngle(Y, -alinear)).multiply(qSensor);
        // suavizado: quita el temblor del sensor sin sentirse lento
        camera.quaternion.slerp(qMeta, 0.3);
        const m = mirada(camera.quaternion);
        lon = m.lon;
        lat = THREE.MathUtils.clamp(m.lat, -1.35, 1.35);
      } else {
        dir.set(Math.cos(lon) * Math.cos(lat), Math.sin(lat), Math.sin(lon) * Math.cos(lat));
        camera.lookAt(dir);
      }
      // hacia dónde mira, para las pruebas (tests: giroscopio)
      if (++cuadro % 6 === 0) el.dataset.mirada = `${Math.round(THREE.MathUtils.radToDeg(lon))},${Math.round(THREE.MathUtils.radToDeg(lat))}`;
      if (uniforms.tB.value) renderer.render(scene, camera);
    });
    api.current = {
      show,
      gyro: (on) => {
        giroOn = on;
        alinear = null;
        lectura = null;
        vLon = vLat = 0;
      },
    };
    // el botón del giroscopio solo en pantallas táctiles y solo si el sensor sirve (se decide después de
    // montar: el servidor no lo sabe). En iPhone el sensor no habla sin permiso: se prueba al tocar el botón.
    const tGyro = window.setTimeout(() => {
      if (!GIROSCOPIO_360 || !("DeviceOrientationEvent" in window) || !matchMedia("(pointer: coarse)").matches) return;
      if (pidePermiso()) return setGyro("off");
      void probarGiroscopio().then((r) => alive && r.ok && setGyro("off"));
    }, 0);
    return () => {
      window.clearTimeout(tGyro);
      alive = false;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      window.removeEventListener("deviceorientation", onOrient);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
      uniforms.tA.value?.dispose();
      uniforms.tB.value?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      api.current = null;
    };
  }, []);

  useEffect(() => {
    api.current?.show(url);
  }, [url]);

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement ? "api" : "no");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull((f) => (f === "css" ? "no" : f));
    document.addEventListener("fullscreenchange", onChange);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const toggleFull = async () => {
    if (full === "api") return void document.exitFullscreen().catch(() => {});
    if (full === "css") return setFull("no");
    const el = box.current;
    if (el?.requestFullscreen && document.fullscreenEnabled) {
      try {
        await el.requestFullscreen();
        return;
      } catch {
        /* sigue con la de respaldo */
      }
    }
    setFull("css");
  };

  const toggleGyro = async () => {
    const next = gyro !== "on";
    if (next && pidePermiso()) {
      // iPhone: primero el permiso y luego la prueba del sensor
      if (!(await pedirPermiso())) return avisar(MENSAJE_PRUEBA.permiso);
      const r = await probarGiroscopio(900);
      if (!r.ok) {
        setGyro("no");
        return avisar(MENSAJE_PRUEBA[r.motivo]);
      }
    }
    api.current?.gyro(next);
    setGyro(next ? "on" : "off");
    setHint(false);
  };
  const avisar = (m: string) => {
    setAviso(t(lang, m));
    window.setTimeout(() => setAviso(null), 4500);
  };

  return (
    <div
      ref={box}
      className={`touch-none select-none overflow-hidden bg-[#1c1b19] ${full === "css" ? "fixed inset-0 z-[100]" : "relative h-full w-full"}`}
    >
      <div ref={host} className="absolute inset-0 cursor-grab active:cursor-grabbing" role="img" aria-label={alt} />
      {state === "sin-gl" ? (
        // el panorama entero se ve aplastado: se muestra solo su centro, como si se mirara de frente
        // eslint-disable-next-line @next/next/no-img-element -- el centro del panorama, quieto, cuando no hay WebGL
        <img src={url} alt={alt} className="absolute left-1/2 top-1/2 h-[150%] w-auto max-w-none" style={{ transform: `translate(${-50 - (giro / 360) * 100}%, -50%)` }} />
      ) : null}
      {state === "loading" ? (
        <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
          <span className="rounded-full bg-black/45 px-3 py-1 text-xs text-white/90">{t(lang, "Cargando el 360°…")}</span>
        </div>
      ) : null}
      {state === "error" ? (
        <div className="absolute inset-0 flex items-center justify-center bg-[#d9d3c7] p-6 text-center text-sm text-[#1c1b19]/70">
          {t(lang, "Imagen pendiente: {file}", { file })}
        </div>
      ) : null}
      {aviso ? (
        <div role="status" className="pointer-events-none absolute inset-x-3 bottom-16 flex justify-center">
          <span className="rounded-2xl bg-black/70 px-3 py-2 text-center text-xs leading-snug text-white">{aviso}</span>
        </div>
      ) : null}
      {hint && state === "ready" ? (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3">
          <span className="montaje-manito flex h-16 w-16 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm">
            <Hand className="h-8 w-8" aria-hidden />
          </span>
          <span className="rounded-full bg-black/45 px-3 py-1 text-xs text-white/95">{t(lang, "Arrastre para mirar alrededor")}</span>
        </div>
      ) : null}
      {state !== "sin-gl" ? (
      <button
        type="button"
        onClick={toggleFull}
        aria-label={t(lang, full === "no" ? "Pantalla completa" : "Salir de pantalla completa")}
        title={t(lang, full === "no" ? "Pantalla completa" : "Salir de pantalla completa")}
        className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur"
      >
        {full === "no" ? <Maximize2 className="h-5 w-5" aria-hidden /> : <Minimize2 className="h-5 w-5" aria-hidden />}
      </button>
      ) : null}
      {gyro !== "no" ? (
        <button
          type="button"
          onClick={toggleGyro}
          aria-label={compacto ? t(lang, gyro === "on" ? "Mover con el dedo" : "Mover con el teléfono") : undefined}
          aria-pressed={gyro === "on"}
          className={
            compacto
              ? `absolute left-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full text-white backdrop-blur ${gyro === "on" ? "bg-white/30" : "bg-black/55"}`
              : "absolute bottom-3 right-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-black/55 px-4 text-xs text-white backdrop-blur"
          }
        >
          <Smartphone className="h-4 w-4" aria-hidden />
          {compacto ? null : t(lang, gyro === "on" ? "Mover con el dedo" : "Mover con el teléfono")}
        </button>
      ) : null}
    </div>
  );
}
