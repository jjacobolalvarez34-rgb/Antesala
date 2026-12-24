// Plano de la Universidad Los Alisos (ficticia, 2026-12-24) → content/espacios/universidad-demo/plano.json
// (formato PlanoReforma, en cm, el mismo del colegio).
//
//   node pipeline/reforma-plano/universidad/gen.mjs
//
// El campus mide 132 × 96 m y tiene cinco edificios. Cuatro son volúmenes cerrados (bloques con sus pisos) y uno, la
// Facultad de Psicología, está abierto por dentro: un claustro de un piso alrededor de un patio. Así un campus grande no
// multiplica los renders: se recorre por dentro solo lo del programa. Todo se escribe aquí en metros, con el norte arriba.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const cm = (m) => Math.round(m * 100);
const W = 132;
const H = 96;
/** esquina de la facultad en el campus */
const FX = 42;
const FY = 54;
const FW = 48;
const FH = 35;

// --- la facultad, en metros desde su esquina: [id, tipo, x, y, w, h, nombre?, extra?]
const SALAS = [
  ['salon', 'aula', 0, 0, 13, 10, 'Salón', { frente: 'o' }],
  ['hall', 'recepcion', 13, 0, 10, 10, 'Entrada', { frente: 'e' }],
  ['cafeteria', 'comedor', 23, 0, 16, 10, 'Cafetería'],
  ['computo', 'computo', 39, 0, 9, 10, 'Sala de cómputo', { frente: 'e' }],
  ['biblioteca', 'biblioteca', 0, 13, 13, 12, 'Biblioteca'],
  ['neuro', 'neuro', 35, 13, 13, 12, 'Neurociencias', { frente: 'n' }],
  ['observacion', 'observacion', 0, 28, 5, 7, 'Sala de observación', { frente: 'e' }],
  ['entrevista', 'entrevista', 5, 28, 8, 7, 'Cámara de Gesell', { frente: 'o' }],
  ['espera', 'espera', 13, 28, 7, 7, 'Sala de espera'],
  ['consultorio-1', 'consultorio', 20, 28, 5, 7, 'Consultorio 1'],
  ['consultorio-2', 'consultorio', 25, 28, 5, 7, 'Consultorio 2'],
  ['consultorio-3', 'consultorio', 30, 28, 5, 7, 'Consultorio 3'],
  ['grupos', 'grupo', 35, 28, 13, 7, 'Sala de grupos', { frente: 'e' }],
];
const PASILLOS = [
  ['claustro-n', 0, 10, 48, 3],
  ['claustro-s', 0, 25, 48, 3],
  ['claustro-o', 13, 13, 3, 12],
  ['claustro-e', 32, 13, 3, 12],
];
const PATIO = [16, 13, 16, 12];

// huecos sin muro (puertas y pasos anchos), en metros de la facultad
const HUECOS = [
  [16, 0, 20, 0], // la entrada, frente al prado
  [14.5, 10, 21.5, 10],
  [10.4, 10, 11.6, 10],
  [28, 10, 34, 10],
  [41, 10, 42.2, 10],
  [6, 13, 8, 13],
  [35, 17.6, 35, 19],
  [3, 28, 4.1, 28],
  [11, 28, 12.1, 28],
  [14.5, 28, 18.5, 28],
  [21, 28, 22, 28],
  [26, 28, 27, 28],
  [31, 28, 32, 28],
  [36.6, 28, 38, 28],
];
// ventanas: [x1, y1, x2, y2, piso a techo?]
const VENTANAS = [
  [1.5, 0, 6, 0],
  [7, 0, 11.5, 0],
  [13.5, 0, 15.6, 0, true],
  [20.4, 0, 22.5, 0, true],
  [24, 0, 30.5, 0],
  [31.5, 0, 38, 0],
  [40, 0, 47, 0],
  [0, 10.4, 0, 12.6, true],
  [48, 10.4, 48, 12.6, true],
  [0, 25.4, 0, 27.6, true],
  [48, 25.4, 48, 27.6, true],
  [48, 14.2, 48, 18.4],
  [48, 19.6, 48, 23.8],
  [2, 25, 11, 25, true],
  [5, 29, 5, 34], // el espejo de una vía de la cámara de Gesell
  [6.5, 35, 11.5, 35],
  [14, 35, 19, 35],
  [21, 35, 24, 35],
  [26, 35, 29, 35],
  [31, 35, 34, 35],
  [36.5, 35, 41, 35],
  [42.5, 35, 47, 35],
];

// --- los edificios cerrados: volúmenes [x, y, w, h, pisos] en metros del campus
const EDIFICIOS = [
  ['ingenieria', 'Ingeniería', 'ladrillo', [8, 8, 36, 20], [[8, 8, 24, 12, 4], [32, 8, 12, 20, 3], [14, 20, 18, 8, 1]]],
  ['biblioteca-central', 'Biblioteca central', 'concreto', [52, 6, 28, 20], [[52, 6, 28, 15, 3], [57, 21, 18, 5, 1]]],
  ['salud', 'Ciencias de la salud', 'ladrillo', [88, 8, 36, 20], [[104, 8, 20, 12, 5], [88, 8, 16, 20, 3], [104, 20, 14, 8, 1]]],
  ['bienestar', 'Bienestar', 'ladrillo', [104, 42, 20, 24], [[104, 42, 20, 12, 2], [104, 54, 12, 12, 1]]],
];

// --- lo verde: caminos (línea quebrada y ancho), plazas, agua, bancas y árboles
const SENDEROS = [
  { ancho: 5, puntos: [[66, 26], [66, 32], [60, 40], [60, 54]] }, // el eje: de la biblioteca a la facultad
  { ancho: 3.4, puntos: [[36, 30], [98, 30]] },
  { ancho: 3.4, puntos: [[36, 50.5], [98, 50.5]] },
  { ancho: 3.4, puntos: [[36, 30], [36, 96]] },
  { ancho: 3.4, puntos: [[98, 30], [98, 96]] },
  { ancho: 2.2, puntos: [[36, 30], [60, 40], [98, 50.5]] },
  { ancho: 2.2, puntos: [[98, 30], [60, 40], [36, 50.5]] },
  { ancho: 2.6, puntos: [[26, 28], [26, 30], [36, 30]] },
  { ancho: 2.6, puntos: [[98, 30], [110, 30], [110, 28]] },
  { ancho: 2.6, puntos: [[98, 48], [104, 48]] },
  { ancho: 2.6, puntos: [[27, 50], [36, 50]] },
  { ancho: 2.6, puntos: [[36, 92], [98, 92]] },
];
const PLAZAS = [
  { x: 53, y: 26, w: 26, h: 5 },
  { x: 52, y: 50, w: 16, h: 4 },
  { x: 60, y: 40, r: 5.5 },
];
const AGUA = [{ x: 76, y: 35, w: 15, h: 4.5 }];
// [x, y, tamaño]
const ARBOLES = [];
const fila = (n, x0, y0, x1, y1, t = 1.5) => {
  for (let i = 0; i < n; i++) ARBOLES.push([x0 + ((x1 - x0) * i) / (n - 1), y0 + ((y1 - y0) * i) / (n - 1), t]);
};
fila(9, 4, 32, 4, 92, 1.8); // los alisos del borde occidental
fila(8, 128, 34, 128, 92, 1.8);
fila(6, 10, 4, 46, 4, 1.4);
fila(6, 86, 4, 124, 4, 1.4);
fila(4, 33, 56, 33, 88, 1.5);
fila(4, 101.5, 70, 101.5, 90, 1.5);
fila(5, 42, 32.6, 57, 32.6, 1.3);
fila(4, 74, 32.6, 92, 32.6, 1.3);
fila(5, 40, 47.6, 55, 47.6, 1.3);
fila(5, 68, 47.6, 92, 47.6, 1.3);
for (const [x, y, t] of [
  [45, 40, 1.9], [51, 43.4, 1.5], [70, 43, 1.6], [84, 43.4, 1.7], [93, 38, 1.5],
  [12, 72, 1.9], [20, 76, 1.6], [14, 82, 1.7], [24, 84, 1.9], [19, 90, 1.5], [28, 71, 1.4],
  [108, 74, 1.7], [116, 72, 1.9], [122, 78, 1.6], [111, 83, 1.9], [119, 87, 1.7], [106, 91, 1.4],
  [48, 10, 1.5], [48, 18, 1.3], [84, 10, 1.5], [84, 18, 1.3], [48, 24, 1.3], [84, 24, 1.3],
  [58.5 + 2.5, 70.2, 1.05], [69, 75.6, 1.15], [71.5, 69.6, 0.95],
])
  ARBOLES.push([x, y, t]);
// bancas: [x, y, a lo largo de x?]
const BANCAS = [
  [46, 34, 1], [54, 34, 1], [80, 41.2, 1], [87, 41.2, 1], [46, 46, 1], [76, 46, 1], [88, 46, 1],
  [53.8, 40, 0], [66.2, 43, 0], [38.6, 60, 0], [38.6, 72, 0], [38.6, 84, 0],
  [62, 68.2, 1], [68, 68.2, 1], [62, 77.6, 1], [68, 77.6, 1],
];

// --- tramos por línea, como en el plano del colegio: clave "h:y" o "v:x" → intervalos [a, b]
const lineas = new Map();
const tramo = (x1, y1, x2, y2) =>
  y1 === y2 ? { k: `h:${y1}`, a: Math.min(x1, x2), b: Math.max(x1, x2) } : { k: `v:${x1}`, a: Math.min(y1, y2), b: Math.max(y1, y2) };
const sumar = (...s) => {
  const t = tramo(...s);
  lineas.set(t.k, [...(lineas.get(t.k) ?? []), [t.a, t.b]]);
};
const unir = (iv) => {
  const out = [];
  for (const [a, b] of [...iv].sort((p, q) => p[0] - q[0])) {
    const u = out.at(-1);
    if (u && a <= u[1] + 1e-9) u[1] = Math.max(u[1], b);
    else out.push([a, b]);
  }
  return out;
};
for (const [, , x, y, w, h] of SALAS) {
  sumar(x, y, x + w, y);
  sumar(x, y + h, x + w, y + h);
  sumar(x, y, x, y + h);
  sumar(x + w, y, x + w, y + h);
}
// los remates del claustro contra la calle
for (const y of [10, 25]) for (const x of [0, FW]) sumar(x, y, x, y + 3);
for (const [k, iv] of lineas) lineas.set(k, unir(iv));
for (const v of [...HUECOS, ...VENTANAS]) {
  const t = tramo(...v.slice(0, 4));
  if (!lineas.has(t.k)) throw new Error(`hueco sin muro: ${v}`);
  lineas.set(
    t.k,
    lineas.get(t.k).flatMap(([a, b]) => (t.b <= a || t.a >= b ? [[a, b]] : [[a, t.a], [t.b, b]].filter(([p, q]) => q - p > 1e-9))),
  );
}
/** los muros de afuera de la facultad son de ladrillo a la vista */
const deAfuera = (k) => ['h:0', `h:${FH}`, 'v:0', `v:${FW}`].includes(k);
const G = 20;
const paredes = [];
for (const [k, iv] of lineas)
  for (const [a, b] of iv) {
    if (b - a < 0.05) continue;
    const [o, c] = k.split(':');
    const largo = cm(b - a) + G;
    const C = Number(c);
    const r = o === 'h' ? { x: cm(FX + a) - G / 2, y: cm(FY + C) - G / 2, w: largo, h: G } : { x: cm(FX + C) - G / 2, y: cm(FY + a) - G / 2, w: G, h: largo };
    paredes.push(deAfuera(k) ? { ...r, ladrillo: true } : r);
  }
// las columnas del claustro, alrededor del patio
const [px, py, pw, ph] = PATIO;
const columna = (x, y) => paredes.push({ x: cm(FX + x) - 14, y: cm(FY + y) - 14, w: 28, h: 28, alto: 300 });
for (const x of [0, 4, 8, 12, 16]) for (const y of [0, ph]) columna(px + x, py + y);
for (const y of [4, 8]) for (const x of [0, pw]) columna(px + x, py + y);
// el borde del campus: un murete bajo (también fija los límites del plano)
for (const [x, y, w, h] of [[0, 0, W, 0.2], [0, H - 0.2, 36 - 2, 0.2], [38, H - 0.2, 58, 0.2], [100, H - 0.2, W - 100, 0.2], [0, 0, 0.2, H], [W - 0.2, 0, 0.2, H]])
  paredes.push({ x: cm(x), y: cm(y), w: cm(w), h: cm(h), alto: 45 });

const rect = (x, y, w, h) => [[cm(x), cm(y)], [cm(x + w), cm(y)], [cm(x + w), cm(y + h)], [cm(x), cm(y + h)]];
const med = (n) => String(n).replace('.', ',');
const ambientes = [
  { id: 'campus', tipo: 'campus', puntos: rect(0, 0, W, H) },
  { id: 'prado', nombre: 'El prado', tipo: 'prado', puntos: rect(36, 30, 62, 20.5) },
  { id: 'cancha', nombre: 'Cancha', tipo: 'microfutbol', puntos: rect(9, 38, 18, 28) },
  ...EDIFICIOS.map(([id, nombre, estilo, r, bloques]) => ({
    id,
    nombre,
    tipo: 'edificio',
    estilo,
    bloques: bloques.map(([x, y, w, h, pisos]) => ({ x: cm(x), y: cm(y), w: cm(w), h: cm(h), pisos })),
    puntos: rect(...r),
  })),
  ...SALAS.map(([id, tipo, x, y, w, h, nombre, extra]) => ({ id, nombre, medidas: `${med(w)} x ${med(h)}`, tipo, ...extra, puntos: rect(FX + x, FY + y, w, h) })),
  ...PASILLOS.map(([id, x, y, w, h]) => ({ id, tipo: 'circulacion', puntos: rect(FX + x, FY + y, w, h) })),
  { id: 'patio', nombre: 'Patio', tipo: 'patio', puntos: rect(FX + px, FY + py, pw, ph) },
];

// --- las fotos de Blender (lugar_fotos.py): desde dónde, hacia dónde y dónde va el 360°, en metros del campus y de alto.
// Donde no se dice, la cámara va en la esquina del fondo mirando al frente
const CAMARAS = {
  // con el sol a la espalda: el agua, la plaza y, al fondo, la biblioteca central
  prado: { desde: [92.5, 43, 1.65], hacia: [69, 26, 4], pano: [60, 44.5], rumbo: 'n' },
  // desde el claustro, bajo techo, hacia el patio
  patio: { desde: [59.8, 81, 1.6], hacia: [67.5, 67, 1.45], pano: [65, 73.5], rumbo: 'n' },
  hall: { desde: [60.2, 63.3, 1.55], hacia: [58.2, 56, 1.0], pano: [60, 60.6], rumbo: 'e' },
  // entre los dos puestos: la silla, el equipo y, al fondo, la señal
  neuro: { desde: [83.9, 74.2, 1.55], hacia: [81.5, 69, 1.05], pano: [83.5, 72.6], rumbo: 'n' },
  // desde la puerta, hacia los sillones y la ventana
  'consultorio-2': { desde: [70.7, 82.45, 1.55], hacia: [69, 87.6, 0.9], pano: [69.5, 85.2], rumbo: 's' },
};
for (const a of ambientes) if (CAMARAS[a.id]) a.camara = CAMARAS[a.id];

const out = {
  nota: 'Sale de pipeline/reforma-plano/universidad/gen.mjs (universidad ficticia). Centímetros.',
  alto: 300,
  arboles: ARBOLES.map(([x, y, t]) => [cm(x), cm(y), t]),
  senderos: SENDEROS.map((s) => ({ ancho: cm(s.ancho), puntos: s.puntos.map(([x, y]) => [cm(x), cm(y)]) })),
  plazas: PLAZAS.map((p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, cm(v)]))),
  agua: AGUA.map((p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, cm(v)]))),
  bancas: BANCAS.map(([x, y, h]) => ({ x: cm(x), y: cm(y), ...(h ? { horizontal: true } : {}) })),
  imagen: { src: 'plano.png', ancho: W * 10, alto: H * 10, x0: 0, y0: 0, pxPorMetroX: 10, pxPorMetroY: 10 },
  paredes,
  ventanas: VENTANAS.map(([x1, y1, x2, y2, piso]) => ({
    a: [cm(FX + x1), cm(FY + y1)],
    b: [cm(FX + x2), cm(FY + y2)],
    ...(piso ? { piso: true } : {}),
    ...(deAfuera(tramo(x1, y1, x2, y2).k) ? { ladrillo: true } : {}),
  })),
  mamparas: [],
  ambientes,
};
writeFileSync(path.join(RAIZ, 'content/espacios/universidad-demo/plano.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`plano.json: ${paredes.length} paredes, ${out.ventanas.length} ventanas, ${ambientes.length} ambientes, ${ARBOLES.length} árboles`);
