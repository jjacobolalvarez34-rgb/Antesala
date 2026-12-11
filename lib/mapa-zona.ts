import type { Loteo } from './lotes';

export type ZonaLoteo = NonNullable<Loteo['zone']>;
export type VistaZona = 'pais' | 'cerca' | 'region' | number;

/**
 * La imagen satelital de "la zona" (Mapbox Static Images, 2026-12-10). Se usa la imagen estática y no
 * el mapa interactivo: la cuenta gratis sin tarjeta no sirve las teselas satelitales de GL JS (429), la
 * imagen pesa mucho menos que la librería y ya trae el logo y la atribución que pide Mapbox.
 * El círculo es una zona aproximada (el proyecto es ficticio) y cada lugar es un pin con su número
 * de la lista. `vista`: 'pais' (el país entero, con un solo pin: el círculo no se alcanza a ver), 'cerca'
 * (la zona y el pueblo), 'region' (todos los lugares) o el índice de un lugar (la zona y ese lugar).
 */
export function urlZona({
  token,
  zone,
  vista,
  ancho,
  alto,
  lang,
  relleno,
  pin,
}: {
  token: string;
  zone: ZonaLoteo;
  vista: VistaZona;
  ancho: number;
  alto: number;
  lang: string;
  /** color del círculo, hex con # */
  relleno: string;
  /** color de los pines, hex con # */
  pin: string;
}) {
  const [lng, lat] = zone.center;
  const f = (n: number) => Math.round(n * 1e5) / 1e5;
  const dLat = zone.radiusM / 111_320;
  const dLng = zone.radiusM / (111_320 * Math.cos((lat * Math.PI) / 180));
  const anillo = Array.from({ length: 41 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    return [f(lng + dLng * Math.cos(a)), f(lat + dLat * Math.sin(a))];
  });
  const circulo = {
    type: 'Feature',
    properties: { stroke: '#ffffff', 'stroke-width': 3, fill: relleno, 'fill-opacity': 0.38 },
    geometry: { type: 'Polygon', coordinates: [anillo] },
  };
  const color = pin.replace('#', '');
  const pines = zone.places
    .map((l, i) => ({ l, i }))
    .filter(({ i }) => typeof vista !== 'number' || i === vista)
    .map(({ l, i }) => `pin-s-${i + 1}+${color}(${l.at[0]},${l.at[1]})`);
  const pais = vista === 'pais';
  const capas = pais ? `pin-l+${color}(${f(lng)},${f(lat)})` : [`geojson(${encodeURIComponent(JSON.stringify(circulo))})`, ...pines].join(',');
  const cerca = vista === 'cerca';
  // el país: zoom 4,6 en el computador deja ver Colombia entera; en el celular (vertical) un poco menos
  const posicion = pais ? `${lng},${lat},${ancho >= alto ? 4.6 : 4.2}` : cerca ? `${lng},${lat},${zone.zoom}` : 'auto';
  const extra = cerca || pais ? '' : `padding=${Math.round(Math.min(ancho, alto) * 0.08)}&`;
  return `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/static/${capas}/${posicion}/${ancho}x${alto}@2x?${extra}language=${lang}&access_token=${token}`;
}
