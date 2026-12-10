// La Pradera · Lotes campestres en Sopó (proyecto ficticio, 2026-12-09). Fase A del plan de lotes.
// Genera content/hotels/pradera/lotes.json y el plano del loteo (media/plano-loteo.svg y .png).
// Metros, norte arriba (y crece hacia el sur). La montaña queda al norte, el valle al occidente.
// Uso: node pipeline/gen_pradera.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const W = 480;
const H = 320;
const ROAD = 8;
const r1 = (n) => Math.round(n * 10) / 10;

let seed = 11;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const areaOf = (pts) => Math.abs(pts.reduce((a, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return a + x * y2 - x2 * y; }, 0)) / 2;
const centroid = (pts) => [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];

// lindero: el borde norte sigue el pie de la montaña
const boundary = [[0, 34], [120, 24], [240, 30], [360, 22], [480, 36], [480, H], [0, H]];
const northAt = (x) => { for (let i = 0; i < 4; i++) { const [x1, y1] = boundary[i], [x2, y2] = boundary[i + 1]; if (x >= x1 && x <= x2) return y1 + ((y2 - y1) * (x - x1)) / (x2 - x1); } return 30; };

// vías (ejes): entrada con portería al sur, y la U
const WEST = 96;
const EAST = 384;
const BOTTOM = 252;
const TOP = 62;
const roads = [
  { id: 'entrada', points: [[240, H], [240, BOTTOM]] },
  { id: 'u-sur', points: [[WEST, BOTTOM], [EAST, BOTTOM]] },
  { id: 'u-occidente', points: [[WEST, BOTTOM], [WEST, TOP]] },
  { id: 'u-oriente', points: [[EAST, BOTTOM], [EAST, TOP]] },
];
const turnarounds = [[WEST, TOP - 4], [EAST, TOP - 4]];
const trail = Array.from({ length: 13 }, (_, i) => { const x = 8 + (i * 464) / 12; return [r1(x), r1(northAt(x) + 7 + Math.sin(i * 1.7) * 1.5)]; });

// lago con orilla irregular, en la zona verde dentro de la U
const lake = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2;
  const k = 1 + 0.1 * Math.sin(a * 3 + 0.6) + 0.06 * Math.sin(a * 5 + 2);
  return [r1(240 + Math.cos(a) * 54 * k), r1(132 + Math.sin(a) * 30 * k)];
});
const club = [100, 198, 46, 46]; // casa club y piscina, esquina suroccidental de la U
const clubHouse = [104, 204, 24, 14];
const pool = [110, 224, 16, 7];
const gate = [246, 300, 6, 5];

const lots = [];
const pushLot = (manzana, i, poly, frontM, depthM) => lots.push({ code: `${manzana}-${String(i + 1).padStart(2, '0')}`, manzana, polygon: poly.map(([x, y]) => [r1(x), r1(y)]), frontM: r1(frontM), depthM: r1(depthM) });

// M1: al occidente de la vía occidental, de norte a sur
{
  const fronts = [26, 24, 23, 23, 24, 24, 24, 24];
  const depths = [70, 64, 60, 58, 56, 58, 62, 66];
  const edge = WEST - ROAD / 2;
  let y = 56;
  fronts.forEach((f, i) => {
    const d = depths[i];
    const top = i === 0 ? [edge - d, Math.max(y - 6, northAt(edge - d) + 12)] : [edge - d, y];
    pushLot('M1', i, [[edge, y], [edge, y + f], [edge - d, y + f], top], f, d);
    y += f;
  });
}
// M3: al oriente de la vía oriental, de norte a sur
{
  const fronts = [25, 25, 24, 23, 23, 24, 24, 24];
  const depths = [72, 66, 62, 60, 58, 60, 64, 68];
  const edge = EAST + ROAD / 2;
  let y = 56;
  fronts.forEach((f, i) => {
    const d = Math.min(depths[i], W - 6 - edge);
    const top = i === 0 ? [edge + d, Math.max(y - 8, northAt(edge + d) + 12)] : [edge + d, y];
    pushLot('M3', i, [[edge, y], top, [edge + d, y + f], [edge, y + f]], f, d);
    y += f;
  });
}
// M2: dentro de la U, sobre la vía del sur, de occidente a oriente; atrás, la zona verde y el lago
{
  const fronts = [28, 29, 29, 28, 28, 29, 29, 30];
  const edge = BOTTOM - ROAD / 2;
  const d = 50;
  let x = club[0] + club[2] + 4;
  fronts.forEach((f, i) => {
    pushLot('M2', i, [[x, edge], [x + f, edge], [x + f, edge - d], [x, edge - d]], f, d);
    x += f;
  });
}

// vista, etiquetas, nombre, precio
for (const l of lots) {
  const n = Number(l.code.slice(3));
  const [cx] = centroid(l.polygon);
  if (l.manzana === 'M2') l.view = cx > 186 && cx < 296 ? 'Lago' : 'Interior';
  else l.view = n <= 2 || (l.manzana === 'M3' && n <= 3) ? 'Montaña' : 'Valle';
  const tags = [];
  if (n === 1 && l.manzana !== 'M2') tags.push('Colinda con el sendero');
  if (n === 8 && l.manzana !== 'M2') tags.push('Esquinero');
  if (l.manzana === 'M2' && n === 1) tags.push('Junto a la casa club');
  if (l.view === 'Lago') tags.push('Frente al lago');
  if (l.manzana !== 'M2' && l.view === 'Valle') tags.push('Vista al valle');
  // árbol nativo: el mismo que aparece en el render (regla 9)
  if (rand() < 0.3) {
    const [x, y] = centroid(l.polygon);
    l.nativeTree = [r1(x + (rand() - 0.5) * l.depthM * 0.4), r1(y + (rand() - 0.5) * l.frontM * 0.4)];
    tags.push('Árbol nativo');
  }
  l.tags = tags;
  l.name = tags.includes('Colinda con el sendero') ? 'Lote del Sendero' : { Montaña: 'Lote Mirador', Lago: 'Lote del Lago', Valle: 'Lote del Valle', Interior: 'Lote Jardín' }[l.view];
  l.areaM2 = Math.round(areaOf(l.polygon));
  l.priceCOP = Math.round((l.areaM2 * (l.view === 'Montaña' || l.view === 'Lago' ? 230_000 : 190_000)) / 1e6) * 1e6;
}

// estados: 50 % vendido, 12 % separado, 38 % disponible; los de vista se vendieron primero
const score = (l) => (l.view === 'Montaña' || l.view === 'Lago' ? 0 : 3) + rand() * 6;
const order = lots.map((l) => [score(l), l]).sort((a, b) => a[0] - b[0]).map(([, l]) => l);
const nSold = Math.round(lots.length * 0.5);
const nHold = Math.round(lots.length * 0.12);
order.forEach((l, i) => (l.status = i < nSold ? 'vendido' : i < nSold + nHold ? 'separado' : 'disponible'));

const manzanas = ['M1', 'M2', 'M3'].map((id) => {
  const pts = lots.filter((l) => l.manzana === id).flatMap((l) => l.polygon);
  return { id, name: `Manzana ${id.slice(1)}`, bbox: [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))] };
});

const data = {
  slug: 'pradera',
  name: 'La Pradera',
  tagline: 'Lotes campestres en Sopó',
  city: 'Sopó, Cundinamarca (ubicación aproximada)',
  notice: 'Proyecto ficticio · imágenes ilustrativas · precios de ejemplo',
  whatsapp: '573222736749',
  site: { width: W, height: H, boundary, roadWidth: ROAD },
  roads,
  turnarounds,
  trail,
  lake,
  club: { area: club, house: clubHouse, pool },
  gate,
  manzanas,
  lots,
  amenities: [
    { id: 'lago', name: 'Lago y zona verde', text: 'El centro del proyecto: agua, prado y los árboles que se quedan.', at: [240, 132], image: 'media/amenidad-lago.jpg' },
    { id: 'club', name: 'Casa club y piscina', text: 'Salón, cocina y piscina para los propietarios, junto a la manzana 1.', at: [118, 214], image: 'media/amenidad-club.jpg' },
    { id: 'sendero', name: 'Sendero ecológico', text: 'Un camino al pie de la montaña, entre el bosque y los lotes.', at: [240, northAt(240) + 7], image: 'media/amenidad-sendero.jpg' },
    { id: 'porteria', name: 'Portería 24 h', text: 'Control de acceso de día y de noche, a la entrada del camino.', at: [249, 302], image: 'media/amenidad-porteria.jpg' },
  ],
  // la foto de cada vista: la ficha del lote la muestra (pipeline/lotes/recortes.mjs o Blender)
  views: [
    { name: 'Montaña', text: 'Al norte, la montaña con bosque, de frente.', image: 'media/vista-montana.jpg', pano: 'media/vista-montana-360.jpg' },
    { name: 'Lago', text: 'Al frente, el lago y la zona verde común.', image: 'media/vista-lago.jpg', pano: 'media/vista-lago-360.jpg' },
    { name: 'Valle', text: 'Hacia afuera, la sabana abierta y las cercas vivas.', image: 'media/vista-valle.jpg', pano: 'media/vista-valle-360.jpg' },
    { name: 'Interior', text: 'Hacia la zona verde del proyecto, más resguardado.', image: 'media/vista-interior.jpg', pano: 'media/vista-interior-360.jpg' },
  ],
  // la zona en el satélite (Mapbox, imagen estática): un círculo en la sabana al occidente de Sopó, no un predio;
  // coordenadas verificadas con el geocodificador de Mapbox, minutos en carro aproximados
  zone: {
    center: [-73.972, 4.9],
    radiusM: 1000,
    zoom: 11.6,
    places: [
      { name: 'Sopó, el pueblo', at: [-73.9417, 4.9078], minutes: 8 },
      { name: 'Parque Jaime Duque', at: [-73.9607, 4.9469], minutes: 15 },
      { name: 'Tocancipá', at: [-73.9131, 4.9659], minutes: 20 },
      { name: 'Chía', at: [-74.0589, 4.8621], minutes: 25 },
      { name: 'Guasca', at: [-73.8763, 4.8678], minutes: 30 },
      { name: 'Embalse de Tominé', at: [-73.8347, 4.9342], minutes: 35 },
      { name: 'Bogotá, Portal Norte', at: [-74.0459, 4.7546], minutes: 40 },
      { name: 'Aeropuerto El Dorado', at: [-74.1422, 4.6983], minutes: 70 },
    ],
  },
};

mkdirSync('content/hotels/pradera/media', { recursive: true });
writeFileSync('content/hotels/pradera/lotes.json', JSON.stringify(data, null, 2) + '\n');

// plano del loteo: verde claro, vías grises, lotes con borde blanco y su código (sin otros textos)
const P = (pts) => pts.map((p) => p.join(',')).join(' ');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="#b9d3a0"/>
  <polygon points="${P(boundary)}" fill="#cfe3b8"/>
  <polyline points="${P(trail)}" fill="none" stroke="#a9855a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  ${roads.map((r) => `<polyline id="via-${r.id}" points="${P(r.points)}" fill="none" stroke="#9a9a96" stroke-width="${ROAD}" stroke-linecap="square"/>`).join('\n  ')}
  ${turnarounds.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#9a9a96"/>`).join('\n  ')}
  <polygon id="lago" points="${P(lake)}" fill="#7fb2c9"/>
  <rect id="club" x="${club[0]}" y="${club[1]}" width="${club[2]}" height="${club[3]}" fill="#c4dcae"/>
  <rect x="${clubHouse[0]}" y="${clubHouse[1]}" width="${clubHouse[2]}" height="${clubHouse[3]}" fill="#d8cdb8"/>
  <rect x="${pool[0]}" y="${pool[1]}" width="${pool[2]}" height="${pool[3]}" fill="#6fb6d6"/>
  <rect id="porteria" x="${gate[0]}" y="${gate[1]}" width="${gate[2]}" height="${gate[3]}" fill="#d8cdb8"/>
  ${lots.map((l) => `<polygon id="${l.code}" points="${P(l.polygon)}" fill="#dcebc9" stroke="#ffffff" stroke-width="1.2"/>`).join('\n  ')}
  ${lots.map((l) => { const [x, y] = centroid(l.polygon); return `<text x="${r1(x)}" y="${r1(y + 2)}" font-family="Arial, sans-serif" font-size="6" text-anchor="middle" fill="#2f4a24">${l.code}</text>`; }).join('\n  ')}
</svg>
`;
writeFileSync('content/hotels/pradera/media/plano-loteo.svg', svg);
await sharp(Buffer.from(svg), { density: 72 * (3000 / W) }).resize(3000, 2000).png().toFile('content/hotels/pradera/media/plano-loteo.png');

const c = (s) => lots.filter((l) => l.status === s).length;
console.log(`${lots.length} lotes · ${Math.min(...lots.map((l) => l.areaM2))}–${Math.max(...lots.map((l) => l.areaM2))} m² · vendidos ${c('vendido')} · separados ${c('separado')} · disponibles ${c('disponible')}`);
