import * as THREE from 'three';

/** Cúpula geodésica (domo de glamping, D-101): icosaedro subdividido, solo la mitad de arriba, facetada. */
export function domeGeometry(r: number) {
  const ico = new THREE.IcosahedronGeometry(r, 2).toNonIndexed();
  const p = ico.getAttribute('position');
  const keep: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    if (cy < -0.02 * r) continue;
    for (let k = 0; k < 3; k++) keep.push(p.getX(i + k), Math.max(0, p.getY(i + k)), p.getZ(i + k));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3));
  g.computeVertexNormals();
  ico.dispose();
  return g;
}

/** Centro y radio de la cúpula en metros del plano centrado: el círculo de los espacios de adentro. */
export function domeCircle(
  plan: { width: number; height: number; spaces: { id: string; points: [number, number][] }[] },
  inner: Set<string>,
): { cx: number; cz: number; r: number } | null {
  const pts = plan.spaces.filter((s) => inner.has(s.id)).flatMap((s) => s.points);
  if (!pts.length) return null;
  const xs = pts.map((p) => p[0] * 0.01 - (plan.width * 0.01) / 2);
  const zs = pts.map((p) => p[1] * 0.01 - (plan.height * 0.01) / 2);
  return {
    cx: (Math.min(...xs) + Math.max(...xs)) / 2,
    cz: (Math.min(...zs) + Math.max(...zs)) / 2,
    r: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2,
  };
}

/** El ventanal redondo, a media altura de la cúpula y mirando al deck (+z). */
export function domeWindow(c: { cx: number; cz: number; r: number }) {
  const a = Math.PI / 5;
  const place = (g: THREE.BufferGeometry) => g.rotateX(-a).translate(c.cx, c.r * Math.sin(a), c.cz + c.r * Math.cos(a));
  const radius = c.r * 0.42;
  return { ring: place(new THREE.TorusGeometry(radius, 0.045, 8, 40)), pane: place(new THREE.CircleGeometry(radius, 40)) };
}
