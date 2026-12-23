import type { Espacio } from './espacios';

/**
 * Panel de un lugar de /e (docs/COLEGIO.md): lo que ve el rector. Con el enlace secreto trae lo real
 * (lib/analytics-server.ts); sin él, un ejemplo que siempre sale igual y la página marca como ejemplo.
 */

export interface Cita {
  /** 2026-12-28 */
  dia: string;
  franja: string;
  etapa: string;
  n: number;
}

export interface DatosPanel {
  dias: { date: string; value: number }[];
  visitas: number;
  celular: number;
  whatsapp: number;
  /** por id de zona, de la más vista a la menos vista */
  zonas: { id: string; vistas: number }[];
  /** 24 valores, de medianoche a medianoche; vacío si no se tiene */
  horas: number[];
  citas: Cita[];
}

/** los días de fiesta de fin de año no se ofrecen para visitas */
export const FIESTAS = ['12-24', '12-25', '12-31', '01-01'];

const DIA = 86_400_000;
/** hoy en Bogotá (UTC−5), como instante cuya fecha UTC es la fecha de allá */
const hoyBogota = () => new Date(Date.now() - 5 * 3_600_000);
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** los próximos días de visita, los mismos que ofrece «Agende su visita» */
export function diasDeVisita(cuantos: number): string[] {
  const out: string[] = [];
  let d = hoyBogota();
  while (out.length < cuantos) {
    d = new Date(d.getTime() + DIA);
    if (d.getUTCDay() === 0 || d.getUTCDay() === 6 || FIESTAS.includes(iso(d).slice(5))) continue;
    out.push(iso(d));
  }
  return out;
}

/** azar con semilla: el ejemplo no cambia cada vez que se abre */
export function azar(semilla: number) {
  return () => {
    semilla |= 0;
    semilla = (semilla + 0x6d2b79f5) | 0;
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** cuándo entra la gente: poco en la mañana, un alto al almuerzo y el mayor en la noche */
const CURVA = [3, 1, 0, 0, 0, 2, 6, 9, 10, 11, 12, 14, 22, 20, 13, 12, 14, 19, 27, 38, 46, 41, 24, 10];

export function panelEjemplo(e: Espacio): DatosPanel {
  const r = azar(e.slug.length * 977);
  const hoy = hoyBogota().getTime();
  const dias = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(hoy - (29 - i) * DIA);
    // el domingo en la tarde la familia se sienta a escoger colegio
    const semana = [1.45, 1.1, 1, 1, 0.95, 0.75, 1.1][d.getUTCDay()] ?? 1;
    return { date: iso(d), value: Math.round((15 + r() * 8) * semana) };
  });
  const visitas = dias.reduce((s, d) => s + d.value, 0);
  const total = CURVA.reduce((s, x) => s + x, 0);
  const horas = CURVA.map((x) => Math.round((x / total) * visitas));
  // una zona que interesa a más etapas se mira más
  const zonas = e.zonas
    .map((z) => ({ id: z.id, vistas: Math.round(visitas * (0.1 + 0.11 * e.etapas.filter((t) => t.zonas.includes(z.id)).length + r() * 0.16)) }))
    .sort((a, b) => b.vistas - a.vistas);
  const fechas = diasDeVisita(5);
  const citas: Cita[] = [
    [0, 'mañana', 0, 1],
    [0, 'tarde', 1, 1],
    [1, 'mañana', 0, 2],
    [1, 'mañana', 2, 1],
    [2, 'tarde', 1, 1],
    [3, 'mañana', 1, 2],
    [3, 'tarde', 0, 1],
    [4, 'mañana', 2, 1],
  ].flatMap(([d, franja, et, n]) => {
    const dia = fechas[d as number];
    const etapa = e.etapas[(et as number) % e.etapas.length]?.id;
    return dia && etapa ? [{ dia, franja: String(franja), etapa, n: n as number }] : [];
  });
  return { dias, visitas, celular: Math.round(visitas * 0.78), whatsapp: Math.round(visitas * 0.062), zonas, horas, citas };
}
