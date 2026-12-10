// Copia las fotos de las vistas de Blender (lotes.py -- vistas, a la altura de los ojos) al contenido
// de La Pradera, comprimidas. Reemplazan los recortes del aéreo que deja recortes.mjs.
// Uso: node pipeline/lotes/vistas.mjs [carpeta-de-renders]
import { existsSync } from 'node:fs';
import sharp from 'sharp';

const DE = process.argv[2] ?? '.tmp/realista/vistas';
for (const n of ['vista-lago', 'vista-montana', 'vista-valle', 'vista-interior']) {
  const src = `${DE}/${n}.jpg`;
  if (!existsSync(src)) continue;
  await sharp(src)
    .linear(1.06, -6)
    .modulate({ saturation: 1.05 })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(`content/hotels/pradera/media/${n}.jpg`);
  console.log('  ', n);
}
