/**
 * Lectura del panel de analítica (docs/ANALITICA.md). La función `panel_resumen` de Supabase
 * solo responde si el enlace secreto (`?k=`) coincide con el del hotel en la tabla `paneles`,
 * así que basta la llave pública. Sin llaves o con un enlace inválido devuelve null.
 */

export interface PanelData {
  dias: { dia: string; visitas: number }[];
  visitas: number;
  recorridos: number;
  guiado: number;
  libre: number;
  reservar: number;
  whatsapp: number;
  pano: number;
  celular: number;
  unidades: { unidad: string; vistas: number }[];
  /** lugares de /e: a qué horas entran y qué visitas pidieron (docs/ANALITICA.md, paso 1b); sin ese SQL no vienen */
  horas?: { hora: number; visitas: number }[];
  citas?: { dia: string; franja: string; etapa: string; n: number }[];
}

export async function loadPanel(hotel: string, token: string, dias: number): Promise<PanelData | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !token) return null;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/panel_resumen`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_hotel: hotel, p_token: token, p_dias: dias }),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as PanelData | null;
    return data ?? null;
  } catch {
    return null;
  }
}

/** los días sin visitas también van (en cero), del más viejo al de hoy, en hora de Bogotá */
export function fillDays(points: PanelData['dias'], dias: number): { date: string; value: number }[] {
  const byDay = new Map(points.map((p) => [p.dia, p.visitas]));
  const today = new Date(Date.now() - 5 * 3_600_000); // Bogotá, UTC−5
  return Array.from({ length: dias }, (_, i) => {
    const d = new Date(today.getTime() - (dias - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return { date: d, value: byDay.get(d) ?? 0 };
  });
}
