// Genera content/hotels/cenit/proyecto.json: la torre Cénit como proyecto sobre planos (2026-12-09).
// 15 pisos: 1 lobby, 2 zonas comunes, 3 a 13 con 4 apartamentos, 14 y 15 con 2 penthouse.
// Medidas en metros; planta de 16,2 × 13,5 m (la misma huella de Cénit), norte arriba.
// Uso: node pipeline/gen_cenit_preventa.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const W = 16.2;
const H = 13.5;
const BAND = [5.6, 2.3]; // franja central: punto fijo y corredor
const r1 = (n) => Math.round(n * 10) / 10;
const area = (rects) => r1(rects.reduce((a, [, , w, h]) => a + w * h, 0));

// recintos de cada tipología en el marco de su apartamento (x, y, ancho, fondo)
const ROOMS = {
  estudio: [
    ['Ambiente (sala y alcoba)', [0, 0, 5.6, 3.4]],
    ['Cocina', [0, 3.4, 3.4, 2.2]],
    ['Baño', [3.4, 3.4, 2.2, 2.2]],
  ],
  dos: [
    ['Alcoba 2', [0, 0, 2.8, 2.6]],
    ['Baño', [2.8, 0, 1.6, 2.6]],
    ['Baño principal', [4.4, 0, 1.6, 2.6]],
    ['Cocina', [6.0, 0, 2.1, 2.6]],
    ['Alcoba principal', [0, 2.6, 3.4, 3.0]],
    ['Sala y comedor', [3.4, 2.6, 4.7, 3.0]],
  ],
  'dos-grande': [
    ['Alcoba 2', [0, 0, 3.0, 3.0]],
    ['Sala y comedor', [3.0, 0, 4.4, 3.0]],
    ['Alcoba principal', [7.4, 0, 3.2, 3.0]],
    ['Baño', [0, 3.0, 1.7, 2.6]],
    ['Cocina', [1.7, 3.0, 3.0, 2.6]],
    ['Entrada', [4.7, 3.0, 1.8, 2.6]],
    ['Baño principal', [6.5, 3.0, 1.7, 2.6]],
    ['Vestier', [8.2, 3.0, 2.4, 2.6]],
  ],
  penthouse: [
    ['Alcoba principal', [0, 0, 4.0, 3.6]],
    ['Baño principal', [0, 3.6, 2.0, 2.0]],
    ['Vestier', [2.0, 3.6, 2.0, 2.0]],
    ['Sala', [4.0, 0, 4.1, 5.6]],
    ['Comedor', [0, 5.6, 5.1, 2.3]],
    ['Alcoba 2', [0, 7.9, 3.0, 2.8]],
    ['Baño', [3.0, 7.9, 1.6, 2.8]],
    ['Cocina', [4.6, 7.9, 3.5, 2.8]],
    ['Alcoba 3', [0, 10.7, 4.6, 2.8]],
    ['Estudio', [4.6, 10.7, 3.5, 2.8]],
  ],
};

const TIPOS = {
  estudio: { name: 'Apartaestudio', group: 'Apartaestudio', alcobas: 1, banos: 1, base: 280_000_000, images: 'estudio' },
  dos: { name: '2 alcobas', group: '2 alcobas', alcobas: 2, banos: 2, base: 420_000_000, images: 'dos-alcobas' },
  'dos-grande': { name: '2 alcobas + vestier', group: '2 alcobas', alcobas: 2, banos: 2, base: 495_000_000, images: 'dos-alcobas' },
  penthouse: { name: 'Penthouse', group: 'Penthouse', alcobas: 3, banos: 2, base: 980_000_000, images: 'penthouse' },
};

// posición de cada apartamento en la planta: tipología, recintos del apartamento (absolutos),
// marco (origen y espejo para los recintos) y orientación
const STD = {
  '01': { tipo: 'estudio', rects: [[0, 0, 5.6, 5.6]], frame: [0, 0, 5.6], mirror: false, orient: 'occidente' },
  '02': { tipo: 'dos-grande', rects: [[5.6, 0, 10.6, 5.6]], frame: [5.6, 0, 10.6], mirror: false, orient: 'oriente' },
  '03': { tipo: 'dos', rects: [[8.1, 7.9, 8.1, 5.6]], frame: [8.1, 7.9, 8.1], mirror: true, orient: 'oriente' },
  '04': { tipo: 'dos', rects: [[0, 7.9, 8.1, 5.6]], frame: [0, 7.9, 8.1], mirror: false, orient: 'occidente' },
};
const PH = {
  '01': { tipo: 'penthouse', rects: [[0, 0, 8.1, 5.6], [0, 5.6, 5.1, 2.3], [0, 7.9, 8.1, 5.6]], frame: [0, 0, 8.1], mirror: false, orient: 'occidente' },
  '02': { tipo: 'penthouse', rects: [[8.1, 0, 8.1, 5.6], [11.1, 5.6, 5.1, 2.3], [8.1, 7.9, 8.1, 5.6]], frame: [8.1, 0, 8.1], mirror: true, orient: 'oriente' },
};
const CORE = [6.5, BAND[0], 3.2, BAND[1]];
const COMMON_STD = [[0, BAND[0], 6.5, BAND[1]], [9.7, BAND[0], 6.5, BAND[1]]];
const COMMON_PH = [[5.1, BAND[0], 1.4, BAND[1]], [9.7, BAND[0], 1.4, BAND[1]]];

const placeRooms = (tipo, [ox, oy, fw], mirror) =>
  ROOMS[tipo].map(([name, [x, y, w, h]]) => ({
    name,
    rect: [r1(ox + (mirror ? fw - x - w : x)), r1(oy + y), w, h],
    areaM2: r1(w * h),
  }));

// pseudoazar fijo: el mismo JSON cada vez
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const units = [];
for (let floor = 3; floor <= 15; floor++) {
  const layout = floor >= 14 ? PH : STD;
  for (const [pos, u] of Object.entries(layout)) {
    const t = TIPOS[u.tipo];
    const built = area(u.rects);
    const alta = floor >= 9;
    const vista = u.orient === 'oriente' ? 'Cerros' : floor <= 5 ? 'Interior' : 'Ciudad';
    units.push({
      id: `${floor}${pos}`,
      floor,
      tipo: u.tipo,
      areaM2: built,
      privateM2: r1(built * 0.9),
      orientation: u.orient,
      view: vista,
      viewImage: `media/vista-${vista === 'Cerros' ? 'cerros' : 'ciudad'}-${alta ? 'alta' : 'baja'}.jpg`,
      balcony: u.tipo === 'penthouse' && floor === 15,
      priceCOP: Math.round((t.base * (1 + 0.008 * (floor - 3))) / 1e5) * 1e5,
      rects: u.rects,
      rooms: placeRooms(u.tipo, u.frame, u.mirror),
      _score: (u.tipo === 'penthouse' ? floor - 3 : floor) + rand() * 7,
    });
  }
}

// estados: 45 % vendido, 15 % separado, 40 % disponible; los pisos bajos se vendieron primero
const order = [...units].sort((a, b) => a._score - b._score);
const nSold = Math.round(units.length * 0.45);
const nHold = Math.round(units.length * 0.15);
order.forEach((u, i) => (u.status = i < nSold ? 'vendido' : i < nSold + nHold ? 'separado' : 'disponible'));
for (const u of units) delete u._score;

const proyecto = {
  slug: 'cenit',
  name: 'Cénit',
  tagline: 'Apartamentos sobre planos',
  city: 'Bogotá',
  area: 'Chapinero Alto (ubicación aproximada)',
  notice: 'Proyecto ficticio · imágenes ilustrativas · precios de ejemplo',
  whatsapp: '573222736749',
  delivery: 'Entrega estimada: segundo semestre de 2028',
  cover: { src: 'media/renders/fachada-noche.jpg', alt: 'Cénit de noche, con el parque al lado (imagen ilustrativa)' },
  building: { width: W, depth: H, floors: 15, floorHeightM: 3.2 },
  floors: [
    { n: 1, name: 'Lobby y locales', common: true },
    { n: 2, name: 'Gimnasio, coworking y salón social', common: true },
    ...Array.from({ length: 13 }, (_, i) => ({ n: i + 3, name: `Piso ${i + 3}`, common: false })),
  ],
  plan: { core: CORE, corridors: { std: COMMON_STD, ph: COMMON_PH } },
  tipos: Object.fromEntries(
    Object.entries(TIPOS).map(([id, t]) => [
      id,
      {
        name: t.name,
        group: t.group,
        alcobas: t.alcobas,
        banos: t.banos,
        interiors: [
          { label: 'Sala', src: `media/${t.images}-sala.jpg` },
          { label: id === 'penthouse' ? 'Terraza' : 'Cocina', src: `media/${t.images}-${id === 'penthouse' ? 'terraza' : 'cocina'}.jpg` },
          { label: 'Alcoba principal', src: `media/${t.images}-alcoba.jpg` },
        ],
      },
    ]),
  ),
  units,
};

mkdirSync('content/hotels/cenit/media', { recursive: true });
writeFileSync('content/hotels/cenit/proyecto.json', JSON.stringify(proyecto, null, 2) + '\n');
const count = (s) => units.filter((u) => u.status === s).length;
console.log(`${units.length} apartamentos · vendidos ${count('vendido')} · separados ${count('separado')} · disponibles ${count('disponible')}`);
