import type { AmbienteReforma, PlanoReforma } from "@/lib/reforma-types";

/** Límites del plano en cm (todas las paredes). */
export function limites(p: PlanoReforma) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const w of p.paredes) {
    x0 = Math.min(x0, w.x);
    y0 = Math.min(y0, w.y);
    x1 = Math.max(x1, w.x + w.w);
    y1 = Math.max(y1, w.y + w.h);
  }
  return {
    x0,
    y0,
    x1,
    y1,
    w: x1 - x0,
    h: y1 - y0,
    cx: (x0 + x1) / 2,
    cy: (y0 + y1) / 2,
  };
}

/** Área en m² (fórmula del cordón). Solo para decidir qué nombres caben, no se muestra. */
export function areaM2(a: AmbienteReforma) {
  let s = 0;
  const p = a.puntos;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i]!;
    const [x2, y2] = p[(i + 1) % p.length]!;
    s += x1 * y2 - x2 * y1;
  }
  return Math.abs(s) / 2 / 10000;
}

/** Punto para el nombre: el centro del rectángulo más grande que cabe (aprox.: centro de la caja si cae dentro). */
export function centro(a: AmbienteReforma): [number, number] {
  const xs = a.puntos.map((p) => p[0]);
  const ys = a.puntos.map((p) => p[1]);
  const c: [number, number] = [
    (Math.min(...xs) + Math.max(...xs)) / 2,
    (Math.min(...ys) + Math.max(...ys)) / 2,
  ];
  if (dentro(c, a.puntos)) return c;
  const m: [number, number] = [
    xs.reduce((s, v) => s + v, 0) / xs.length,
    ys.reduce((s, v) => s + v, 0) / ys.length,
  ];
  return m;
}

export function dentro([x, y]: [number, number], pts: [number, number][]) {
  let ok = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!;
    const [xj, yj] = pts[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      ok = !ok;
  }
  return ok;
}

/** Tamaño de la caja del ambiente en m (para acercar la cámara). */
export function tamano(a: AmbienteReforma) {
  const xs = a.puntos.map((p) => p[0]);
  const ys = a.puntos.map((p) => p[1]);
  return {
    w: (Math.max(...xs) - Math.min(...xs)) / 100,
    h: (Math.max(...ys) - Math.min(...ys)) / 100,
  };
}
