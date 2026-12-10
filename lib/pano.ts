/**
 * Orientación de un 360° (2026-12-10). Hay dos clases de panorama:
 * - Los dibujados en SVG (pipeline/panos.mjs): la columna u mira en (x, z) = (cos 2πu, sin 2πu).
 * - Los renderizados en Blender (amoblar.py, cámara con rotación (90°, 0, 0)): el centro de la imagen
 *   mira al norte del plano (−z de la escena), como en components/pano/PanoViewer.tsx.
 * La esfera de la escena y el recorrido 360° usan la primera convención; a los renderizados hay que
 * girarlos −90° en y para que lo que se ve coincida con el plano (los botones de espacio en espacio
 * y el rumbo hacia la ventana salían corridos un cuarto de vuelta).
 */
export function panoGiro(src: string): number {
  return /\.svg(\?|$)/i.test(src) ? 0 : -Math.PI / 2;
}
