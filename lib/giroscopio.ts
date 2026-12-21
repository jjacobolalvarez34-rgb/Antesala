import { Euler, MathUtils, Quaternion, Vector3 } from 'three';

/**
 * «Mover con el teléfono» en los 360° (rehecho el 2026-12-21: en el celular de Jacobo funcionaba «terrible»).
 *
 * Antes la mirada salía de dos ángulos sueltos (alpha → izquierda/derecha, beta → arriba/abajo). Con el
 * celular de frente, que es como se mira un 360°, esos ángulos saltan (bloqueo de cardán), y además no se
 * tenía en cuenta la pantalla acostada ni había suavizado. Ahora:
 * - la orientación completa se pasa a un cuaternión, con la rotación de la pantalla (método de three.js
 *   DeviceOrientationControls); no salta en ninguna posición;
 * - antes de ofrecer el botón se prueba el sensor (`probarGiroscopio`): tiene que haber giroscopio de
 *   verdad (devicemotion con rotationRate), datos seguidos y sin saltos de ruido. Los celulares que sacan
 *   la orientación solo de la brújula tiemblan mucho y quedan sin botón.
 */

const Z = new Vector3(0, 0, 1);
const EULER = new Euler();
const Q_SCREEN = new Quaternion();
// la cámara mira hacia -Z: se gira -90° en X para que el celular de frente mire al horizonte
const Q_FRENTE = new Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));

/** Ángulo de la pantalla en grados (0 de pie, 90 acostada a la izquierda, -90 o 270 a la derecha). */
export function anguloPantalla(): number {
  if (typeof window === 'undefined') return 0;
  const a = window.screen?.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0;
  return typeof a === 'number' ? a : 0;
}

/** Cuaternión de la cámara para una lectura del sensor (grados) y el ángulo de la pantalla. */
export function orientacionACuaternion(alpha: number, beta: number, gamma: number, pantalla: number, out = new Quaternion()): Quaternion {
  EULER.set(MathUtils.degToRad(beta), MathUtils.degToRad(alpha), -MathUtils.degToRad(gamma), 'YXZ');
  out.setFromEuler(EULER);
  out.multiply(Q_FRENTE);
  out.multiply(Q_SCREEN.setFromAxisAngle(Z, -MathUtils.degToRad(pantalla)));
  return out;
}

const F = new Vector3();
/** Longitud y latitud (radianes, convención del visor: x = cos lon cos lat, z = sin lon cos lat) de hacia dónde mira. */
export function mirada(q: Quaternion): { lon: number; lat: number } {
  F.set(0, 0, -1).applyQuaternion(q);
  return { lon: Math.atan2(F.z, F.x), lat: Math.asin(MathUtils.clamp(F.y, -1, 1)) };
}

export type Prueba = { ok: true } | { ok: false; motivo: 'sin-sensor' | 'sin-giroscopio' | 'pocos-datos' | 'ruido' | 'permiso' };

/** iPhone pide permiso (y solo desde un toque); Android no. */
export const pidePermiso = () =>
  typeof window !== 'undefined' &&
  'DeviceOrientationEvent' in window &&
  typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission === 'function';

export async function pedirPermiso(): Promise<boolean> {
  if (!pidePermiso()) return true;
  const D = DeviceOrientationEvent as unknown as { requestPermission: () => Promise<string> };
  const M = (window as unknown as { DeviceMotionEvent?: { requestPermission?: () => Promise<string> } }).DeviceMotionEvent;
  const a = await D.requestPermission().catch(() => 'denied');
  // el de movimiento es el que dice si hay giroscopio; si no lo dan, igual sirve el de orientación
  if (typeof M?.requestPermission === 'function') await M.requestPermission().catch(() => 'denied');
  return a === 'granted';
}

/** Diferencia de ángulos en grados, de -180 a 180. */
const dif = (a: number, b: number) => ((a - b + 540) % 360) - 180;

/**
 * Escucha el sensor `ms` milisegundos y dice si sirve para mover el 360°.
 * - sin-sensor: no llegó ninguna lectura con datos (computador, navegador sin acceso);
 * - sin-giroscopio: hay orientación pero devicemotion no trae rotationRate (solo brújula y acelerómetro);
 * - pocos-datos: menos de ~15 lecturas por segundo (se vería a saltos);
 * - ruido: entre dos lecturas seguidas la orientación salta más de lo que una mano puede girar.
 */
export function probarGiroscopio(ms = 1200): Promise<Prueba> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return resolve({ ok: false, motivo: 'sin-sensor' });
    let n = 0;
    let saltos = 0;
    let giro: boolean | null = null;
    let antes: { a: number; b: number; g: number; t: number } | null = null;
    const t0 = performance.now();
    const onO = (e: DeviceOrientationEvent) => {
      if (e.alpha == null || e.beta == null || e.gamma == null) return;
      const t = performance.now();
      if (antes) {
        const dt = Math.max(1, t - antes.t) / 1000;
        // más de 720° por segundo entre dos lecturas no es una mano: es ruido del sensor
        const v = Math.max(Math.abs(dif(e.alpha, antes.a)), Math.abs(e.beta - antes.b), Math.abs(e.gamma - antes.g)) / dt;
        // cerca del celular de frente gamma y alpha pueden girar juntos sin que la vista cambie: solo cuenta beta ahí
        const cerca = Math.abs(Math.abs(e.beta) - 90) < 12;
        if ((cerca ? Math.abs(e.beta - antes.b) / dt : v) > 720) saltos++;
      }
      antes = { a: e.alpha, b: e.beta, g: e.gamma, t };
      n++;
    };
    const onM = (e: DeviceMotionEvent) => {
      const r = e.rotationRate;
      const hay = !!r && (r.alpha != null || r.beta != null || r.gamma != null);
      giro = (giro ?? false) || hay;
    };
    window.addEventListener('deviceorientation', onO);
    window.addEventListener('devicemotion', onM);
    window.setTimeout(() => {
      window.removeEventListener('deviceorientation', onO);
      window.removeEventListener('devicemotion', onM);
      const s = (performance.now() - t0) / 1000;
      if (n === 0) return resolve({ ok: false, motivo: 'sin-sensor' });
      if (giro === false) return resolve({ ok: false, motivo: 'sin-giroscopio' });
      if (n / s < 15) return resolve({ ok: false, motivo: 'pocos-datos' });
      if (saltos > Math.max(2, n * 0.1)) return resolve({ ok: false, motivo: 'ruido' });
      resolve({ ok: true });
    }, ms);
  });
}

/** Mensaje para la persona cuando su celular no sirve (después de tocar el botón en iPhone). */
export const MENSAJE_PRUEBA: Record<Exclude<Prueba, { ok: true }>['motivo'], string> = {
  'sin-sensor': 'Este celular no deja usar el movimiento. Arrastre con el dedo para mirar.',
  'sin-giroscopio': 'Este celular no tiene giroscopio. Arrastre con el dedo para mirar.',
  'pocos-datos': 'El sensor de este celular es muy lento. Arrastre con el dedo para mirar.',
  ruido: 'El sensor de este celular no es estable. Arrastre con el dedo para mirar.',
  permiso: 'Sin permiso para el movimiento. Arrastre con el dedo para mirar.',
};
