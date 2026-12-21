/**
 * Movimiento (D-067). El sitio no apaga sus animaciones por la preferencia del
 * sistema (prefers-reduced-motion): en Windows con los efectos de animación
 * apagados todo se veía a saltos. Menos movimiento = el modo ligero de la web de
 * Antesala (sin 3D ni video), que elige la persona.
 */
export function lessMotion(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem('antesala:modo') === 'ligero';
  } catch {
    return false;
  }
}

/**
 * Mover las imágenes inclinando el teléfono (giroscopio): apagado. Jacobo (2026-12-19): no está
 * calibrado y no lo pidió; le gusta la idea, pero hay que probarlo mejor antes de prenderlo.
 * Lo usan el visor 360° (botón «Mover con el teléfono», MontajeViewer) y las fotos que se miran (LookImage).
 */
export const GIROSCOPIO = false;

/**
 * «Mover con el teléfono» en los 360° (MontajeViewer), rehecho y prendido el 2026-12-21: cuentas con
 * cuaterniones, suavizado y prueba del sensor antes de ofrecer el botón (lib/giroscopio.ts). Las fotos
 * que se inclinan (LookImage) siguen con GIROSCOPIO apagado.
 */
export const GIROSCOPIO_360 = true;
