/**
 * Analítica por hotel (docs/ANALITICA.md). Cada evento va directo a Supabase (tabla `eventos`)
 * con la llave pública: solo puede insertar, no leer. Sin datos personales: el hotel, el tipo,
 * dónde estaba (piso, unidad, espacio, modo), celular o computador y una sesión al azar.
 *
 * Sin NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (o la anon de antes) no hace nada.
 */

export type EventType = 'visita' | 'recorrido' | 'piso' | 'unidad' | 'espacio' | 'pano' | 'reservar' | 'whatsapp' | 'motor';

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
// la llave publicable (sb_publishable_…) o, en proyectos viejos, la anon
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** dónde está el visitante, leído de la dirección (/h/<hotel>/…, /en/h/<hotel>/…, guiado con ?piso=&u=) */
export function whereAmI(): { hotel: string; modo?: 'guiado' | 'libre'; piso?: string; unidad?: string; espacio?: string } | null {
  if (typeof window === 'undefined') return null;
  const parts = window.location.pathname.replace(/^\/en(?=\/)/, '').split('/').filter(Boolean);
  // un lugar de /e es una sola página: las zonas las avisa EspacioView, no la dirección
  if (parts[0] === 'e' && parts[1] && !parts[2]) return { hotel: parts[1] };
  if (parts[0] !== 'h' || !parts[1]) return null;
  const [, hotel, stage, a, b] = parts;
  // el panel lo abre el gerente: no es una visita del huésped
  if (stage === 'panel') return null;
  const q = new URLSearchParams(window.location.search);
  if (stage === 'guiada') {
    return { hotel, modo: 'guiado', piso: q.get('piso') ?? undefined, unidad: q.get('u') ?? undefined };
  }
  if (stage === 'explorar') return { hotel, modo: 'libre' };
  if (stage === 'piso') return { hotel, modo: 'libre', piso: a };
  if (stage === 'unidad') return { hotel, unidad: a, espacio: b };
  return { hotel };
}

function session(): string | undefined {
  try {
    let s = sessionStorage.getItem('antesala:sesion');
    if (!s) {
      s = crypto.randomUUID();
      sessionStorage.setItem('antesala:sesion', s);
    }
    return s;
  } catch {
    return undefined;
  }
}

/** true la primera vez en la sesión (la visita y la entrada al recorrido se cuentan una vez) */
export function primeraVez(hotel: string, key: string) {
  try {
    const k = `antesala:visto:${hotel}:${key}`;
    if (sessionStorage.getItem(k)) return false;
    sessionStorage.setItem(k, '1');
  } catch {
    /* sin almacenamiento: se cuenta igual */
  }
  return true;
}

export function track(tipo: EventType, extra: { modo?: 'guiado' | 'libre'; piso?: string; unidad?: string; espacio?: string } = {}) {
  if (!URL_ || !KEY || typeof window === 'undefined') return;
  const here = whereAmI();
  if (!here) return;
  const body = {
    hotel: here.hotel,
    tipo,
    modo: extra.modo ?? here.modo ?? null,
    piso: extra.piso ?? here.piso ?? null,
    unidad: extra.unidad ?? here.unidad ?? null,
    espacio: extra.espacio ?? here.espacio ?? null,
    dispositivo: window.matchMedia('(pointer: coarse)').matches ? 'celular' : 'computador',
    sesion: session() ?? null,
  };
  // keepalive: sale aunque el clic abra WhatsApp o cambie de página
  fetch(`${URL_}/rest/v1/eventos`, {
    method: 'POST',
    keepalive: true,
    // solo `apikey`: las llaves nuevas (sb_publishable_) no son JWT y no van en Authorization
    headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(body),
  }).catch(() => {});
}
