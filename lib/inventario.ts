/**
 * Inventario en vivo (docs/INVENTARIO.md, 2026-12-10): la sala de ventas marca cada unidad disponible,
 * separada o vendida y cambia su precio desde su panel (`/p/<slug>/panel?k=…`). Se guarda en la tabla
 * `inventario` de Supabase (lectura pública); escribir solo funciona con el enlace secreto del lugar
 * (función `inventario_guardar`, que lo compara con la tabla `paneles`). La página pública sale de
 * proyecto.json y, al cargar, aplica encima lo guardado. Sin llaves o sin tabla, queda proyecto.json (regla 2).
 */
export type Estado = 'disponible' | 'separado' | 'vendido';
export type Cambio = { unidad: string; estado: Estado; precio: number | null };

function cfg() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

export async function leerInventario(lugar: string): Promise<Cambio[]> {
  const c = cfg();
  if (!c) return [];
  try {
    const res = await fetch(`${c.url}/rest/v1/inventario?lugar=eq.${encodeURIComponent(lugar)}&select=unidad,estado,precio`, {
      headers: { apikey: c.key },
      cache: 'no-store',
    });
    return res.ok ? ((await res.json()) as Cambio[]) : [];
  } catch {
    return [];
  }
}

async function rpc<T>(fn: string, body: object): Promise<T | null> {
  const c = cfg();
  if (!c) return null;
  try {
    const res = await fetch(`${c.url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: c.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** ¿el enlace secreto es el del lugar? */
export const validarEnlace = (lugar: string, token: string) =>
  rpc<boolean>('inventario_valida', { p_lugar: lugar, p_token: token }).then((r) => r === true);

export const guardarCambio = (lugar: string, token: string, c: Cambio) =>
  rpc<boolean>('inventario_guardar', { p_lugar: lugar, p_token: token, p_unidad: c.unidad, p_estado: c.estado, p_precio: c.precio }).then(
    (r) => r === true,
  );

/** las unidades con lo guardado encima (estado y, si se cambió, precio) */
export function aplicarCambios<U extends { id: string; status: Estado; priceCOP: number }>(units: U[], cambios: Cambio[]): U[] {
  if (!cambios.length) return units;
  const m = new Map(cambios.map((c) => [c.unidad, c]));
  return units.map((u) => {
    const c = m.get(u.id);
    return c ? { ...u, status: c.estado, priceCOP: c.precio ?? u.priceCOP } : u;
  });
}
