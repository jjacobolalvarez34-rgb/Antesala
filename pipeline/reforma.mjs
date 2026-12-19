// Fotos de una reforma (2026-12-19): content/reformas/<slug>/ → public/demo/<slug>/
//   - cada foto en webp a 1280 y a 480 (miniatura); si tiene `desenfocar`, esa zona va desenfocada
//   - cada pareja antes/después alineada al mismo cuadro (960×720): el antes se escala y se recorta
//     según `escala`, `x`, `y` (en píxeles de la foto a 640 de ancho) para que coincida con el después
//   - el plano (para la página de debug)
// Uso: node pipeline/reforma.mjs zavalia
import { mkdir, readFile, copyFile } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

const slug = process.argv[2] ?? 'zavalia';
const SRC = path.join('content', 'reformas', slug);
const OUT = path.join('public', 'demo', slug);
await mkdir(OUT, { recursive: true });

const r = JSON.parse(await readFile(path.join(SRC, 'reforma.json'), 'utf8'));

/** la foto como buffer, con la zona desenfocada si hace falta */
async function base(archivo, desenfocar) {
  const file = path.join(SRC, 'fotos', archivo);
  if (!desenfocar) return sharp(file).toBuffer();
  const [x, y, w, h] = desenfocar;
  const parche = await sharp(file).extract({ left: x, top: y, width: w, height: h }).blur(16).toBuffer();
  return sharp(file).composite([{ input: parche, left: x, top: y }]).toBuffer();
}

const porId = new Map();
for (const f of r.fotos) {
  const buf = await base(f.archivo, f.desenfocar);
  porId.set(f.id, { ...f, buf });
  await sharp(buf).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(OUT, `${f.id}.webp`));
  await sharp(buf).resize({ width: 480 }).webp({ quality: 72 }).toFile(path.join(OUT, `${f.id}-480.webp`));
}

const W = 960;
const H = 720;
for (const p of r.pares) {
  const d = porId.get(p.despues);
  if (!d) throw new Error(`pareja ${p.id}: no existe la foto ${p.despues}`);
  // escala y recorta una foto a 960×720 (escala, x, y en píxeles de la foto a 640 de ancho)
  const recortar = async (entrada, c, salida) => {
    const meta = await sharp(entrada).metadata();
    const k = (W / 640) * c.escala * (640 / meta.width);
    const sw = Math.round(meta.width * k);
    const sh = Math.round(meta.height * k);
    const left = Math.min(Math.max(0, Math.round(c.x * 1.5)), sw - W);
    const top = Math.min(Math.max(0, Math.round(c.y * 1.5)), sh - H);
    await sharp(entrada).resize(sw, sh).extract({ left, top, width: W, height: H }).webp({ quality: 80 }).toFile(salida);
  };
  // el después: su cuadro completo a 960×720, o recortado si la pareja lo pide (para centrar lo que se conservó)
  const salidaDespues = path.join(OUT, `par-${p.id}-despues.webp`);
  if (p.recorteDespues) await recortar(d.buf, p.recorteDespues, salidaDespues);
  else await sharp(d.buf).resize(W, H, { fit: 'cover' }).webp({ quality: 80 }).toFile(salidaDespues);
  // el antes: escalado y recortado para que lo que coincide (ventana, puerta) quede en el mismo lugar
  await recortar(path.join(SRC, 'fotos', p.antes.archivo), p.antes, path.join(OUT, `par-${p.id}-antes.webp`));
}

await copyFile(path.join(SRC, 'plano.png'), path.join(OUT, 'plano.png'));

// vista previa al compartir (WhatsApp no siempre muestra webp): la primera pareja, del después, en jpg
const portada = porId.get(r.pares[0]?.despues ?? r.fotos[0].id);
await sharp(portada.buf).resize(1200, 630, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(OUT, 'og.jpg'));
console.log(`listo: ${r.fotos.length} fotos y ${r.pares.length} parejas en ${OUT}`);
