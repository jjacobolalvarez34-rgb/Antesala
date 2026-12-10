// Vistas previas al compartir (Open Graph, 2026-12-09): una imagen de 1200×630 por página que se manda por
// WhatsApp o redes. Salen de las fotos de cada lugar, con su nombre y el aviso de demo (regla 7).
// Uso: node pipeline/og.mjs   → public/og/<slug>.jpg
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

const W = 1200;
const H = 630;
const OUT = 'public/og';

/** slug → foto de origen, nombre y línea de abajo. Todo es ficticio (demo de venta). */
const PIEZAS = [
  {
    slug: 'antesala',
    src: [
      'content/hotels/frailejon/media/fotos/domo-exterior-dia.jpg',
      'content/hotels/niebla-alta/media/fotos/penthouse-601/sala-amplia.jpg',
      'content/hotels/casa-almendro/media/fachada.jpg',
    ],
    name: 'Antesala',
    line: 'La visita antes de llegar',
    note: 'Hoteles · glampings · preventa · salones',
  },
  {
    slug: 'niebla-alta',
    src: 'content/hotels/niebla-alta/media/fotos/penthouse-601/sala-amplia.jpg',
    name: 'Niebla Alta',
    line: 'Apartahotel en Bogotá · conózcalo por dentro',
    note: 'Demo de Antesala · hotel ficticio',
  },
  {
    slug: 'frailejon',
    src: 'content/hotels/frailejon/media/fotos/domo-exterior-dia.jpg',
    name: 'Frailejón',
    line: 'Glamping de páramo · escoja su refugio',
    note: 'Demo de Antesala · glamping ficticio',
  },
  {
    slug: 'cenit',
    src: 'content/hotels/cenit/media/fotos/superior-izq/habitacion-amplia.jpg',
    name: 'Cénit',
    line: 'Preventa sobre planos · escoja su unidad',
    note: 'Demo de Antesala · proyecto ficticio',
  },
  {
    slug: 'casa-almendro',
    src: 'content/hotels/casa-almendro/media/fachada.jpg',
    name: 'Casa Almendro',
    line: 'Salón de eventos · mírelo montado en 360°',
    note: 'Demo de Antesala · salón ficticio',
  },
  {
    slug: 'pradera',
    // el plano de la página con el estado de cada lote (captura de /l/pradera); cuando exista, la foto aérea
    src: 'content/hotels/pradera/media/plano-estado.png',
    name: 'La Pradera',
    line: 'Lotes campestres · escoja el suyo desde arriba',
    note: 'Demo de Antesala · parcelación ficticia',
  },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const capa = ({ name, line, note }) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.35" stop-color="#0b0f16" stop-opacity="0"/>
      <stop offset="1" stop-color="#0b0f16" stop-opacity="0.86"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <text x="64" y="${H - 150}" font-family="Georgia, 'Times New Roman', serif" font-size="76" fill="#f4f1ea">${esc(name)}</text>
  <text x="66" y="${H - 96}" font-family="'Segoe UI', Arial, sans-serif" font-size="32" fill="#f4f1ea" fill-opacity="0.9">${esc(line)}</text>
  <text x="66" y="${H - 52}" font-family="'Segoe UI', Arial, sans-serif" font-size="22" letter-spacing="1" fill="#f4f1ea" fill-opacity="0.62">${esc(note)}</text>
</svg>`);

/** una foto, o varias en franjas verticales (la portada muestra tres lugares) */
const fondo = async (src) => {
  if (typeof src === 'string') return sharp(src).resize(W, H, { fit: 'cover', position: 'attention' }).toBuffer();
  const w = Math.ceil(W / src.length);
  const tiras = await Promise.all(src.map((f) => sharp(f).resize(w, H, { fit: 'cover', position: 'attention' }).toBuffer()));
  return sharp({ create: { width: W, height: H, channels: 3, background: '#0b0f16' } })
    .composite(tiras.map((input, i) => ({ input, left: Math.min(i * w, W - w), top: 0 })))
    .png()
    .toBuffer();
};

await mkdir(OUT, { recursive: true });
for (const p of PIEZAS) {
  const file = path.join(OUT, `${p.slug}.jpg`);
  const info = await sharp(await fondo(p.src))
    .composite([{ input: capa(p) }])
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(file);
  console.log(file, Math.round(info.size / 1024), 'KB');
}
