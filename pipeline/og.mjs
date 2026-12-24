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
    src: 'public/demo/cenit-noche-1600.webp',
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
    // la foto aérea con los lotes pintados por estado (pipeline/lotes/recortes.mjs)
    src: 'public/demo/pradera-plano-1600.webp',
    name: 'La Pradera',
    line: 'Lotes campestres · recorra el terreno y escoja el suyo',
    note: 'Demo de Antesala · parcelación ficticia',
  },
  {
    slug: 'colegio-demo',
    // la maqueta levantada del colegio, sacada de su propia página (cap de /e/colegio-demo, 2026-12-21)
    src: 'public/demo/colegio-maqueta-1600.webp',
    name: 'Colegio Los Arrayanes',
    line: 'Conozca el colegio antes de la visita',
    note: 'Demo de Antesala · colegio de ejemplo',
  },
  {
    slug: 'universidad-demo',
    src: 'public/demo/universidad-prado-1600.webp',
    name: 'Universidad Los Alisos',
    line: 'Así es estudiar Psicología aquí',
    note: 'Demo de Antesala · universidad de ejemplo',
  },
];
// SOLO=colegio-demo: solo esa pieza (las demás no se tocan)
const SOLO = process.env.SOLO;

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
for (const p of PIEZAS.filter((x) => !SOLO || x.slug === SOLO)) {
  const file = path.join(OUT, `${p.slug}.jpg`);
  const info = await sharp(await fondo(p.src))
    .composite([{ input: capa(p) }])
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(file);
  console.log(file, Math.round(info.size / 1024), 'KB');
}

// Antesala 360° (2026-12-11): pieza propia con la marca: azul noche, el texto a la izquierda y la foto en
// el arco tipo puerta a la derecha (la firma de la marca en Instagram)
if (!SOLO) {
  const AW = 330;
  const AH = 470;
  const AX = W - AW - 110;
  const AY = (H - AH) / 2 + 8;
  const arco = `M0,${AH} L0,${AW / 2} A${AW / 2},${AW / 2} 0 0 1 ${AW},${AW / 2} L${AW},${AH} Z`;
  const foto = await sharp('content/hotels/niebla-alta/media/fotos/penthouse-601/sala-amplia.jpg')
    .resize(AW, AH, { fit: 'cover', position: 'attention' })
    .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${AW}" height="${AH}"><path d="${arco}" fill="#fff"/></svg>`), blend: 'dest-in' }])
    .png()
    .toBuffer();
  const texto = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="#111b33"/>
  <g transform="translate(${AX},${AY})">
    <path d="${arco}" fill="none" stroke="#d2b88c" stroke-opacity="0.5" stroke-width="2" transform="translate(-14,-14) scale(${(AW + 28) / AW},${(AH + 14) / AH})"/>
  </g>
  <text x="100" y="150" font-family="'Segoe UI', Arial, sans-serif" font-size="20" letter-spacing="7" fill="#d2b88c">ANTESALA 360°</text>
  <rect x="80" y="130" width="2" height="24" fill="#f2e8d6"/>
  <text x="80" y="290" font-family="Georgia, 'Times New Roman', serif" font-size="66" letter-spacing="2" fill="#f1eee7">SU NEGOCIO,</text>
  <text x="80" y="370" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="64" fill="#f2e8d6">visto por dentro.</text>
  <text x="82" y="450" font-family="'Segoe UI', Arial, sans-serif" font-size="25" fill="#f1eee7" fill-opacity="0.78">Recorrido 360° para Instagram, WhatsApp y Google Maps</text>
  <text x="82" y="530" font-family="'Segoe UI', Arial, sans-serif" font-size="19" letter-spacing="4" fill="#d2b88c">RESTAURANTES · LOCALES · CONSULTORIOS</text>
</svg>`);
  const file = path.join(OUT, 'antesala-360.jpg');
  const info = await sharp(texto)
    .composite([{ input: foto, left: AX, top: AY }])
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(file);
  console.log(file, Math.round(info.size / 1024), 'KB');
}
