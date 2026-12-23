// Cénit, versión inmobiliaria (2026-12-09, opción A de Jacobo): habitaciones hoteleras para invertir.
// Una sola torre para todo (regla 9): /h/cenit (guiado, fotos, 360°, 3D) y /p/cenit (torre por pisos,
// ficha, calculadora) muestran las mismas 52 unidades, con el mismo precio y el mismo estado.
// El hotel original queda en content/hotels/cenit-hotel (/h/cenit-hotel).
// Uso: node pipeline/gen_cenit_inversion.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const DIR = 'content/hotels/cenit';
const hotel = JSON.parse(readFileSync(`${DIR}/hotel.json`, 'utf8'));
const old = JSON.parse(readFileSync(`${DIR}/proyecto.json`, 'utf8'));

let seed = 93;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const r1 = (n) => Math.round(n * 10) / 10;

// precio de venta por tipo (piso 3) y alza por piso
const BASE = { deluxe: 520_000_000, superior: 345_000_000 };
const PER_FLOOR = 0.008;

// ---------------------------------------------------------------- planos (SVG en centímetros)
const pts = (s) => s.trim().split(/\s+/).map((p) => p.split(',').map(Number));
const polys = (svg) =>
  [...svg.matchAll(/<polygon id="([^"]+)"[^>]*points="([^"]+)"/g)].map((m) => ({ id: m[1], points: pts(m[2]) }));
const bbox = (p) => {
  const xs = p.map((q) => q[0]);
  const ys = p.map((q) => q[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};
/** polígono ortogonal → rectángulos (barrido por franjas horizontales, unidas si tienen el mismo ancho) */
function toRects(p) {
  const ys = [...new Set(p.map((q) => q[1]))].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < ys.length - 1; i++) {
    const ym = (ys[i] + ys[i + 1]) / 2;
    const xs = [];
    for (let k = 0; k < p.length; k++) {
      const [x1, y1] = p[k];
      const [x2, y2] = p[(k + 1) % p.length];
      if (x1 === x2 && Math.min(y1, y2) < ym && Math.max(y1, y2) > ym) xs.push(x1);
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const prev = out.find((r) => r.x0 === xs[k] && r.x1 === xs[k + 1] && r.y1 === ys[i]);
      if (prev) prev.y1 = ys[i + 1];
      else out.push({ x0: xs[k], x1: xs[k + 1], y0: ys[i], y1: ys[i + 1] });
    }
  }
  return out.sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0));
}
const m = (cm) => r1(cm / 100);

const unitPlans = {};
const planOf = (file) => (unitPlans[file] ??= polys(readFileSync(`${DIR}/${file}`, 'utf8')));

// ---------------------------------------------------------------- unidades del hotel
const byId = Object.fromEntries(hotel.units.map((u) => [u.id, u]));
const resolved = (u) => (u.sameAs ? { ...byId[u.sameAs], ...u, spaces: byId[u.sameAs].spaces, plan: byId[u.sameAs].plan } : u);
const floorOf = (u) => Number(u.levelId);

const units = [];
for (const raw of hotel.units) {
  const u = resolved(raw);
  const floor = floorOf(u);
  const floorPlan = polys(readFileSync(`${DIR}/plans/piso-${floor}.svg`, 'utf8'));
  const poly = floorPlan.find((p) => p.id === u.id);
  if (!poly) throw new Error(`sin polígono ${u.id} en piso-${floor}`);
  const [x0, y0, x1, y1] = bbox(poly.points);
  // el plano de la unidad incluye sus muros (15 cm): su origen cae 15 cm antes del polígono
  const ox = x0 - 15;
  const oy = y0 - 15;
  const rooms = [];
  for (const sp of planOf(u.plan)) {
    const space = u.spaces.find((s) => s.id === sp.id);
    if (!space) continue;
    toRects(sp.points).forEach((r, k) =>
      rooms.push({
        // la pieza más grande lleva el nombre; las demás del mismo espacio (una L) van sin rótulo
        name: k === 0 ? space.name : '',
        rect: [m(ox + r.x0), m(oy + r.y0), m(r.x1 - r.x0), m(r.y1 - r.y0)],
        areaM2: k === 0 ? space.areaM2 ?? r1(((r.x1 - r.x0) * (r.y1 - r.y0)) / 1e4) : 0,
      }),
    );
  }
  const viewText = (u.view ?? '').toLowerCase();
  const view = viewText.includes('panorámica') ? 'Cerros y ciudad' : viewText.includes('cerros') ? 'Cerros' : viewText.includes('parque') ? 'Parque' : 'Interior';
  const variant = u.plan.split('/').pop().replace('.svg', '');
  units.push({
    id: u.id,
    floor,
    tipo: u.categoryId,
    areaM2: u.areaM2,
    privateM2: r1(u.areaM2 * 0.9),
    orientation: y0 > 700 ? 'sur' : 'norte',
    view,
    viewImage: `media/fotos/${variant}/habitacion-amplia.jpg`,
    balcony: false,
    priceCOP: Math.round((BASE[u.categoryId] * (1 + PER_FLOOR * (floor - 3))) / 1e5) * 1e5,
    rects: [[m(x0), m(y0), m(x1 - x0), m(y1 - y0)]],
    rooms,
    variant,
    status: 'disponible',
  });
}

// estados: 46 % vendido; los pisos altos y las suites se vendieron primero (inversión)
const order = units.map((u) => [-(u.floor + (u.tipo === 'deluxe' ? 3 : 0)) + rand() * 9, u]).sort((a, b) => a[0] - b[0]);
const nSold = Math.round(units.length * 0.46);
order.forEach(([, u], i) => (u.status = i < nSold ? 'vendido' : 'disponible'));
const status = Object.fromEntries(units.map((u) => [u.id, u.status]));
const price = Object.fromEntries(units.map((u) => [u.id, u.priceCOP]));

// ---------------------------------------------------------------- tipos
const interiorsOf = (cat) => {
  const u = hotel.units.find((x) => x.categoryId === cat && x.spaces);
  // la primera foto de cada espacio en hotel.json es la que mejor lo cuenta (en la Superior y los baños, la de detalle)
  return u.spaces.map((s) => ({ label: s.name, src: s.media.find((x) => x.kind === 'photo').src }));
};
const tipos = {
  deluxe: { name: 'Suite Deluxe', group: 'Suite Deluxe', alcobas: 1, banos: 1, interiors: interiorsOf('deluxe') },
  superior: { name: 'Habitación Superior', group: 'Habitación Superior', alcobas: 1, banos: 1, interiors: interiorsOf('superior') },
};

// variantes de planta: el mismo plano, la misma maqueta y los mismos 360° que el hotel (regla 9)
const variants = {};
for (const raw of hotel.units) {
  const u = resolved(raw);
  const key = u.plan.split('/').pop().replace('.svg', '');
  if (variants[key]) continue;
  variants[key] = {
    plan: u.plan,
    model: u.realista,
    spaces: u.spaces.map((s) => {
      const pano = s.media.find((x) => x.kind === 'pano360');
      return {
        id: s.id,
        name: s.name,
        type: s.type,
        photos: s.media.filter((x) => x.kind === 'photo').map((x) => x.src),
        ...(pano ? { pano: { src: pano.src, yaw: pano.yaw ?? 0 } } : {}),
      };
    }),
  };
}

// núcleo y pasillo, del plano del piso tipo
const floor3 = polys(readFileSync(`${DIR}/plans/piso-3.svg`, 'utf8'));
const rectOf = (id) => {
  const [a, b, c, d] = bbox(floor3.find((p) => p.id === id).points);
  return [m(a), m(b), m(c - a), m(d - b)];
};

const proyecto = {
  slug: 'cenit',
  name: 'Cénit',
  tagline: 'Habitaciones para invertir',
  city: 'Bogotá',
  area: 'Parque de la 93 (ubicación aproximada)',
  notice: 'Proyecto ficticio · imágenes ilustrativas · precios de ejemplo',
  whatsapp: old.whatsapp,
  delivery: 'Entrega estimada: segundo semestre de 2028 · operada por el hotel',
  unit: { one: 'unidad', many: 'unidades' },
  building: { width: 16.2, depth: 13.5, floors: 15, floorHeightM: 3.2 },
  floors: [
    { n: 1, name: 'Lobby, restaurante y recepción', common: true },
    { n: 2, name: 'Spa, gimnasio y salón de eventos', common: true },
    ...Array.from({ length: 13 }, (_, i) => ({ n: i + 3, name: `Piso ${i + 3}`, common: false })),
  ],
  plan: { core: rectOf('nucleo'), corridors: { std: [rectOf('pasillo')], ph: [rectOf('pasillo')] } },
  tipos,
  variants,
  units,
};
writeFileSync(`${DIR}/proyecto.json`, JSON.stringify(proyecto, null, 2) + '\n');

// ---------------------------------------------------------------- el mismo Cénit en el visor (/h/cenit), a la venta
hotel.offer = 'venta';
hotel.name = 'Cénit';
hotel.unitNoun = { one: 'unidad', many: 'unidades' };
// un solo Cénit (D-111): /h/cenit lleva a la preventa; el guiado sigue en /h/cenit/guiada
hotel.home = '/p/cenit';
hotel.demoNote = 'Proyecto ficticio · imágenes ilustrativas · precios de ejemplo';
hotel.intro =
  'Una torre de quince pisos junto al Parque de la 93, para invertir en una habitación de hotel. Cincuenta y dos unidades en esquina, operadas por el hotel: usted compra, el hotel la renta por noches y usted recibe su parte. Spa en el segundo piso y bar en la terraza.';
const CAT = {
  deluxe: { name: 'Suite Deluxe', tagline: 'En la esquina de la torre, 44 m², con cinco ventanas de piso a techo.', idealFor: 'Inversión de mayor renta por noche.' },
  superior: { name: 'Habitación Superior', tagline: 'Esquina silenciosa, 29 m², con ventanas a dos lados.', idealFor: 'La entrada más baja al proyecto.' },
};
for (const c of hotel.categories) {
  Object.assign(c, CAT[c.id]);
  c.highlights = ['Operada por el hotel', 'Renta por noches, sin administrarla usted', ...c.highlights.slice(0, 1)];
}
for (const u of hotel.units) {
  const cat = u.categoryId ?? byId[u.sameAs].categoryId;
  const base = BASE[cat];
  u.name = `${CAT[cat].name} ${u.id}`;
  if (u.sameAs) {
    delete u.basePriceCOP;
    u.viewPremiumCOP = price[u.id] - base;
  } else {
    u.basePriceCOP = base;
    u.viewPremiumCOP = price[u.id] - base;
  }
  if (status[u.id] === 'vendido') u.occupied = true;
  else delete u.occupied;
}
hotel.info = {
  address: hotel.info.address,
  nearby: hotel.info.nearby,
  amenities: hotel.info.amenities,
  faq: [
    { q: '¿Cómo funciona la inversión?', a: 'Usted compra una habitación; el hotel la opera y la renta por noches. Cada mes recibe su parte de lo que produce, según el contrato de operación.' },
    { q: '¿Puedo escoger el piso?', a: 'Sí. En el recorrido escoge la unidad exacta. Desde el piso diez hay vista a los cerros y a la ciudad, con un valor mayor.' },
    { q: '¿Cómo separo una unidad?', a: 'Por WhatsApp, con la sala de ventas. Le enviamos el plan de pagos y el contrato de separación.' },
    { q: '¿Cuándo se entrega?', a: 'Entrega estimada en el segundo semestre de 2028.' },
  ],
  direct: ['Escoge el piso y la vista', 'Operada por el hotel', 'Separa por WhatsApp'],
};
writeFileSync(`${DIR}/hotel.json`, JSON.stringify(hotel, null, 2) + '\n');

const sold = units.filter((u) => u.status === 'vendido').length;
console.log(`${units.length} unidades · vendidas ${sold} · disponibles ${units.length - sold} · desde $${Math.min(...units.filter((u) => u.status !== 'vendido').map((u) => u.priceCOP)).toLocaleString('es-CO')}`);
