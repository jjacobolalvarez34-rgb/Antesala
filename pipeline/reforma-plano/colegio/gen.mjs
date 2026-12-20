// Plano del Colegio Los Arrayanes (ficticio): de plano-ampliado.json (metros, el que aprobó Jacobo el 2026-12-20)
// a content/espacios/colegio-demo/plano.json (formato PlanoReforma, en cm, el mismo de Zavalía).
//
//   node pipeline/reforma-plano/colegio/gen.mjs
//
// Reglas: cada ambiente cerrado lleva muros de 20 cm centrados en sus bordes; las puertas son huecos; las aberturas
// y los pasos entre circulaciones no llevan muro; las zonas verdes, las canchas y el coliseo no tienen muros (el
// coliseo va sobre columnas y el borde del lote lleva una reja baja). Las ventanas son tramos del muro con antepecho,
// vidrio y dintel, como en Zavalía.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '../../..');
const src = JSON.parse(readFileSync(path.join(AQUI, 'plano-ampliado.json'), 'utf8'));

const cm = (m) => Math.round(m * 100);
const GROSOR = 20;

/** uso de cada ambiente: decide qué se dibuja en la maqueta (muebles, pasto, líneas de cancha) */
const TIPO = {
  jardin: 'huerta',
  comedor: 'comedor',
  biblioteca: 'biblioteca',
  labs: 'laboratorio',
  cancha: 'microfutbol',
  sala1: 'preescolar',
  sala2: 'aula',
  sala3: 'aula',
  sala4: 'aula',
  sala5: 'aula',
  entrada: 'recepcion',
  lockers: 'lockers',
  hall: 'circulacion',
  paso: 'circulacion',
  pasillo: 'circulacion',
  patio: 'patio',
  voley: 'voleibol',
  computo: 'computo',
};
const ABIERTOS = new Set(['jardin', 'cancha', 'patio', 'voley']);
const CUBIERTOS = new Set(['cancha', 'pasillo']);

// el plano original no le daba puerta a la Sala 1 (Preescolar): se abre a la recepción
src.puertas.push({ x1: 2.5, y1: src.ambientes.find((a) => a.id === 'sala1').y + 8, x2: 4.5, y2: src.ambientes.find((a) => a.id === 'sala1').y + 8 });

// tramos sin muro, además de las aberturas del plano: el paso de la entrada se abre al hall, al pasillo y a los lockers
const SIN_MURO = [
  ...src.aberturas.map((a) => [a.x1, a.y1, a.x2, a.y2]),
  [12, 37, 12, 39],
  [8, 39, 12, 39],
  [8, 37, 12, 37],
];

// ventanas en metros: [x1, y1, x2, y2, piso?]
const VENTANAS = [
  // bloque norte, hacia el patio y hacia la calle
  [23, 12, 27, 12],
  [31.5, 12, 35, 12],
  [37, 12, 40, 12],
  [44, 12, 47, 12],
  [49, 12, 52, 12],
  [56, 12, 59, 12],
  [24, 0, 34, 0],
  [38, 0, 46, 0],
  [50, 0, 58, 0],
  // preescolar y primaria hacia la calle
  [0, 27, 0, 33],
  [0, 40.5, 0, 44.5],
  [0, 46.5, 0, 50.5],
  [1.5, 52, 6.5, 52],
  // salones del sur
  [9.5, 52, 17.5, 52],
  [20.5, 52, 28.5, 52],
  [31.5, 52, 39.5, 52],
  // cómputo
  [43, 52, 50, 52],
  [51, 52, 58, 52],
  [60, 41, 60, 50],
  [44, 39, 57, 39],
  // hall hacia el patio: vidrio de piso a techo
  [22, 27, 22, 30, true],
  [22, 34.5, 22, 38, true],
];

// --- tramos por línea: clave "h:y" o "v:x" → intervalos [a, b] en metros
const lineas = new Map();
function tramo(x1, y1, x2, y2) {
  if (y1 === y2) return { k: `h:${y1}`, a: Math.min(x1, x2), b: Math.max(x1, x2) };
  if (x1 === x2) return { k: `v:${x1}`, a: Math.min(y1, y2), b: Math.max(y1, y2) };
  throw new Error(`tramo inclinado ${x1},${y1} → ${x2},${y2}`);
}
function sumar(t) {
  if (!lineas.has(t.k)) lineas.set(t.k, []);
  lineas.get(t.k).push([t.a, t.b]);
}
function unir(iv) {
  const s = [...iv].sort((p, q) => p[0] - q[0]);
  const out = [];
  for (const [a, b] of s) {
    const u = out[out.length - 1];
    if (u && a <= u[1] + 1e-9) u[1] = Math.max(u[1], b);
    else out.push([a, b]);
  }
  return out;
}
function restar(iv, [c, d]) {
  const out = [];
  for (const [a, b] of iv) {
    if (d <= a || c >= b) out.push([a, b]);
    else {
      if (c > a) out.push([a, c]);
      if (d < b) out.push([d, b]);
    }
  }
  return out;
}

for (const a of src.ambientes) {
  if (ABIERTOS.has(a.id)) continue;
  const { x, y, w, h } = a;
  sumar(tramo(x, y, x + w, y));
  sumar(tramo(x, y + h, x + w, y + h));
  sumar(tramo(x, y, x, y + h));
  sumar(tramo(x + w, y, x + w, y + h));
}
for (const [k, iv] of lineas) lineas.set(k, unir(iv));
const quitar = (x1, y1, x2, y2) => {
  const t = tramo(x1, y1, x2, y2);
  if (lineas.has(t.k)) lineas.set(t.k, restar(lineas.get(t.k), [t.a, t.b]));
};
for (const s of SIN_MURO) quitar(...s);
for (const p of src.puertas) quitar(p.x1, p.y1, p.x2, p.y2);
for (const v of VENTANAS) quitar(v[0], v[1], v[2], v[3]);

const paredes = [];
const muro = (k, a, b, grosor = GROSOR, alto) => {
  const [o, c] = k.split(':');
  const C = cm(Number(c));
  const A = cm(a);
  const B = cm(b);
  const r =
    o === 'h' ? { x: A - grosor / 2, y: C - grosor / 2, w: B - A + grosor, h: grosor } : { x: C - grosor / 2, y: A - grosor / 2, w: grosor, h: B - A + grosor };
  if (alto) r.alto = alto;
  paredes.push(r);
};
for (const [k, iv] of lineas) for (const [a, b] of iv) if (b - a > 0.05) muro(k, a, b);

// reja del lote donde no hay edificio (huerta, coliseo, patio): baja y delgada
for (const [x1, y1, x2, y2] of [
  [0, 0, 22, 0],
  [0, 0, 0, 26],
  [60, 12, 60, 39],
])
  muro(tramo(x1, y1, x2, y2).k, Math.min(x1 === x2 ? y1 : x1, x1 === x2 ? y2 : x2), Math.max(x1 === x2 ? y1 : x1, x1 === x2 ? y2 : x2), 10, 180);

// columnas: el coliseo (cubierta alta) y el borde del pasillo cubierto que da al patio
const columna = (x, y, lado, alto) => paredes.push({ x: cm(x) - lado / 2, y: cm(y) - lado / 2, w: lado, h: lado, alto });
// separadas 0,5 m de los bordes: al aislar una zona vecina (huerta, comedor) la caja de corte no las alcanza
for (const x of [0.5, 5.75, 11, 16.25, 21.5]) columna(x, 12.5, 40, 700);
columna(21.5, 19, 40, 700);
for (const x of [26.75, 31.5, 36.25]) columna(x, 38.85, 30, 300);

// arrayanes (metros): a lo largo de la reja de la huerta, en el borde oriente del patio y alrededor de la cancha
const ARBOLES = [
  [3, 1.8], [9, 1.8], [15, 1.8], [20.2, 2.2], [1.8, 6.5], [1.8, 10.5],
  [58, 14.5], [58, 20], [58, 25.5], [58, 31], [58, 36.5],
  [25.5, 15.5], [25.5, 23.5], [26, 35.5], [29, 31], [53.5, 15.5], [53.5, 33.5], [45.5, 35], [38, 15],
];

const ventanas = VENTANAS.map(([x1, y1, x2, y2, piso]) => ({
  a: [cm(x1), cm(y1)],
  b: [cm(x2), cm(y2)],
  ...(piso ? { piso: true } : {}),
}));

// el muro del tablero: el primero sin puerta ni ventana (de preferencia a un lado, para que la luz entre de lado)
const CON_TABLERO = new Set(['aula', 'preescolar', 'computo', 'laboratorio']);
function frente(a) {
  const lados = {
    o: [a.x, a.y, a.x, a.y + a.h],
    e: [a.x + a.w, a.y, a.x + a.w, a.y + a.h],
    n: [a.x, a.y, a.x + a.w, a.y],
    s: [a.x, a.y + a.h, a.x + a.w, a.y + a.h],
  };
  const huecos = [...src.puertas.map((p) => [p.x1, p.y1, p.x2, p.y2]), ...VENTANAS];
  const libre = ([x1, y1, x2, y2]) =>
    !huecos.some(([a1, b1, a2, b2]) =>
      x1 === x2 ? a1 === a2 && a1 === x1 && Math.max(b1, b2) > y1 && Math.min(b1, b2) < y2 : b1 === b2 && b1 === y1 && Math.max(a1, a2) > x1 && Math.min(a1, a2) < x2,
    );
  return ['o', 'e', 'n', 's'].find((k) => libre(lados[k])) ?? 'o';
}

const medidas = (a) => `${String(a.w).replace('.', ',')} x ${String(a.h).replace('.', ',')}`;
const ambientes = src.ambientes.map((a) => ({
  id: a.id,
  ...(a.name ? { nombre: a.name } : {}),
  ...(a.name ? { medidas: medidas(a) } : {}),
  tipo: TIPO[a.id],
  ...(CUBIERTOS.has(a.id) ? { cubierta: true } : {}),
  ...(CON_TABLERO.has(TIPO[a.id]) ? { frente: frente(a) } : {}),
  puntos: [
    [cm(a.x), cm(a.y)],
    [cm(a.x + a.w), cm(a.y)],
    [cm(a.x + a.w), cm(a.y + a.h)],
    [cm(a.x), cm(a.y + a.h)],
  ],
}));
for (const a of ambientes) if (!a.tipo) throw new Error(`sin tipo: ${a.id}`);

const [W, H] = src.tamano_total;
const out = {
  nota: 'Sale de pipeline/reforma-plano/colegio/plano-ampliado.json con gen.mjs (colegio ficticio; plano ampliado aprobado por Jacobo el 2026-12-20). Centímetros.',
  alto: 300,
  arboles: ARBOLES.map(([x, y]) => [cm(x), cm(y)]),
  imagen: { src: 'plano.png', ancho: 60 * 18 + 160, alto: (H) * 18 + 300, x0: 80, y0: 160, pxPorMetroX: 18, pxPorMetroY: 18 },
  paredes,
  ventanas,
  mamparas: [],
  ambientes,
};
if (W !== 60) throw new Error('el ancho de la imagen supone 60 m');
const destino = path.join(RAIZ, 'content/espacios/colegio-demo/plano.json');
writeFileSync(destino, JSON.stringify(out, null, 1) + '\n');
console.log(`plano.json: ${paredes.length} paredes, ${ventanas.length} ventanas, ${ambientes.length} ambientes`);
