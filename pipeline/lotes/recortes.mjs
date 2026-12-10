// Fotos de La Pradera sacadas del mismo render aéreo (2026-12-10), para que lo que se ve en las
// tarjetas sea lo que se ve en el mapa (regla 9):
//   - media/aereo.jpg: el render crudo con un retoque de color (más cálido, más contraste, viñeta).
//     Mismo tamaño, así los polígonos de aereo.json siguen cayendo exactos.
//   - media/amenidad-*.jpg: un recorte alrededor de cada amenidad (su punto sale de aereo.json).
//   - media/vista-*.jpg: un recorte hacia cada vista, solo si todavía no hay una foto de esa vista
//     (las de Blender a la altura de los ojos, si existen, mandan).
// Uso: node pipeline/lotes/recortes.mjs [render-crudo.jpg]
import { existsSync } from 'node:fs';
import sharp from 'sharp';

const DIR = 'content/hotels/pradera';
const CRUDO = process.argv[2] ?? '.tmp/realista/pradera-aereo-crudo.jpg';
const aereo = JSON.parse(await (await import('node:fs/promises')).readFile(`${DIR}/aereo.json`, 'utf8'));
const lotes = JSON.parse(await (await import('node:fs/promises')).readFile(`${DIR}/lotes.json`, 'utf8'));
const { width: W, height: H } = aereo;

// retoque: un poco más de contraste y una viñeta suave (sin amarillear el pasto)
const vineta = Buffer.from(
  `<svg width="${W}" height="${H}"><defs><radialGradient id="v" cx="50%" cy="58%" r="75%">` +
    `<stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="0.42"/>` +
    `</radialGradient></defs><rect width="100%" height="100%" fill="url(#v)"/></svg>`,
);
// RETOQUE=0: la foto ya viene terminada (p. ej. la versión fotorrealista hecha con IA sobre el
// aéreo ya retocado, 2026-12-10); solo se ajusta al tamaño de aereo.json
const retocada = process.env.RETOQUE === '0'
  ? await sharp(CRUDO).resize(W, H).jpeg({ quality: 86, mozjpeg: true }).toBuffer()
  : await sharp(CRUDO)
  .resize(W, H)
  .recomb([
    [1.02, 0, 0],
    [0, 1.0, 0],
    [0, 0, 0.98],
  ])
  .linear(1.12, -16)
  .modulate({ saturation: 1.06 })
  .composite([{ input: vineta, blend: 'multiply' }])
  .jpeg({ quality: 84, mozjpeg: true })
  .toBuffer();
await sharp(retocada).toFile(`${DIR}/media/aereo.jpg`);

/** recorte 4:3 de `ancho` px de la imagen alrededor de (cx, cy), sin salirse */
async function recorte(cx, cy, ancho, salida) {
  const w = Math.min(ancho, W);
  const h = Math.round((w * 3) / 4);
  const left = Math.round(Math.max(0, Math.min(W - w, cx - w / 2)));
  const top = Math.round(Math.max(0, Math.min(H - h, cy - h / 2)));
  await sharp(retocada)
    .extract({ left, top, width: w, height: h })
    .resize(960, 720, { kernel: 'lanczos3' })
    .sharpen({ sigma: 0.6 })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(salida);
  console.log('  ', salida);
}

// cuánto abrir alrededor de cada amenidad y si el encuadre va corrido hacia arriba
const ENCUADRE = { lago: [620, 0], club: [520, -20], porteria: [520, -60], sendero: [760, -130] };
for (const a of lotes.amenities) {
  const at = aereo.amenities[a.id];
  if (!at || !a.image) continue;
  const [ancho, dy] = ENCUADRE[a.id] ?? [560, 0];
  await recorte(at[0], at[1] + dy, ancho, `${DIR}/${a.image}`);
}

// hacia dónde mira cada vista, en píxeles del aéreo (solo si no hay foto propia de esa vista)
const HACIA = { Montaña: [900, 300, 1200], Lago: [900, 690, 760], Valle: [230, 960, 760], Interior: [900, 760, 980] };
for (const v of lotes.views ?? []) {
  const h = HACIA[v.name];
  if (!h || !v.image || existsSync(`${DIR}/${v.image}`)) continue;
  await recorte(h[0], h[1], h[2], `${DIR}/${v.image}`);
}
console.log('listo');

// el aéreo con los lotes pintados por estado (como en el mapa): para la tarjeta de la portada y la
// imagen al compartir el enlace (pipeline/og.mjs)
const COLOR = {
  disponible: lotes.theme?.mapFree ?? '#46e07a',
  separado: lotes.theme?.mapReserved ?? '#ffb02e',
  vendido: lotes.theme?.mapSold ?? '#8f8f8a',
};
const capa = Buffer.from(
  `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">` +
    lotes.lots
      .map((l) => {
        const q = aereo.lots[l.code].map(([x, y]) => `${x},${y}`).join(' ');
        return `<polygon points="${q}" fill="${COLOR[l.status]}" fill-opacity="${l.status === 'vendido' ? 0.4 : 0.5}" stroke="#fff" stroke-width="2"/>`;
      })
      .join('') +
    `</svg>`,
);
await sharp(retocada).composite([{ input: capa }]).jpeg({ quality: 86, mozjpeg: true }).toFile('.tmp/realista/pradera-aereo-lotes.jpg');
for (const w of [960, 1600]) {
  // encuadre 16:10 alrededor del loteo
  const cw = 1440;
  const ch = Math.round((cw * 10) / 16);
  await sharp('.tmp/realista/pradera-aereo-lotes.jpg')
    .extract({ left: Math.round(900 - cw / 2), top: Math.round(735 - ch / 2 - 60), width: cw, height: ch })
    .resize(w, Math.round((w * 10) / 16))
    .webp({ quality: 78 })
    .toFile(`public/demo/pradera-plano-${w}.webp`);
}
console.log('tarjeta y aéreo con lotes listos');
