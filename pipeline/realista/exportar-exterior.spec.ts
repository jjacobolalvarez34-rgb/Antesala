import { mkdirSync, writeFileSync } from 'node:fs';

import { test } from '@playwright/test';

/**
 * Exterior realista (D-118, Jacobo 2026-12-10: "que se vea muchísimo más realista, con iluminación"):
 * exporta la escena entera del visor (edificio, calles, árboles, vecinos) en coordenadas del mundo y
 * las cámaras del guiado (llegada y torre por pisos, h y v), con la misma cuenta de pipeline/guiada.spec.ts.
 * Blender (exterior.py) renderiza esas mismas tomas con luz real; los contornos de los pisos del
 * manifest siguen sirviendo porque la cámara es la misma (regla 9).
 * Uso: HOTEL=niebla-alta npx playwright test -c pipeline/renders.config.ts exportar-exterior.spec
 */
const HOTEL = process.env.HOTEL ?? 'niebla-alta';
const FRAMES = Number(process.env.CUADROS ?? 72);
const DEG = Math.PI / 180;
type V3 = [number, number, number];
const ORIENTS = [
  { name: 'h', w: 1600, h: 1000, bw: 2800 },
  { name: 'v', w: 900, h: 1600, bw: 900 },
] as const;

test.use({ channel: 'chrome' });
test(`exportar exterior ${HOTEL}`, async ({ page }) => {
  test.setTimeout(600_000);
  const salida: Record<string, unknown> = { hotel: HOTEL, frames: FRAMES, orients: {} };
  for (const o of ORIENTS) {
    await page.setViewportSize({ width: o.bw, height: o.h });
    await page.addInitScript(() => {
      sessionStorage.setItem('antesala:intro', '1');
      for (const s of ['explorar', 'piso', 'unidad', 'espacio', 'mirar']) sessionStorage.setItem(`antesala:guia:${s}`, '1');
    });
    await page.goto(`/h/${HOTEL}/explorar?nivel=inmersivo&calidad=alto&hora=10&captura=1&export=1`);
    await page.waitForSelector('html[data-camera="idle"]', { state: 'attached', timeout: 240_000 });
    await page.waitForFunction(() => !!window.__antesalaCaptura && typeof window.__antesalaExport === 'function', null, { timeout: 120_000 });
    await page.waitForTimeout(15_000);
    const cam = await page.evaluate(() => window.__antesalaCaptura!.getCamera());
    const floors = await page.evaluate(() => window.__antesalaCaptura!.floors());
    // la misma cuenta de guiada.spec.ts (llegada y vista de los pisos)
    const all = floors.flatMap((f) => f.points);
    const xs = all.map((p) => p[0]);
    const zs = all.map((p) => p[2]);
    const height = Math.max(...all.map((p) => p[1]));
    const center: V3 = [(Math.min(...xs) + Math.max(...xs)) / 2, 0, (Math.min(...zs) + Math.max(...zs)) / 2];
    const width = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    const azCam = Math.atan2(cam.position[0] - cam.target[0], cam.position[2] - cam.target[2]);
    const facade = azCam - 32 * DEG;
    const portrait = o.h > o.w;
    const aspect = o.w / o.h;
    const endFov = portrait ? 30 : 22;
    const tall = height + 5;
    const fitV = (tall * (portrait ? 1.34 : 1.22)) / 2 / Math.tan((endFov / 2) * DEG);
    const fitH = (width * 1.5) / 2 / (Math.tan((endFov / 2) * DEG) * aspect);
    const endR = Math.max(fitV, fitH);
    const end = { az: facade + 16 * DEG, polar: 86 * DEG, r: endR, ty: tall * 0.5, fov: endFov };
    const start = { az: facade + 40 * DEG, polar: 93 * DEG, r: Math.max(48, height * 1.05), ty: height * 0.38, fov: portrait ? 66 : 54 };
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const pose = (t: number) => {
      const k = ease(t);
      const lerp = (a: number, b: number) => a + (b - a) * k;
      const az = lerp(start.az, end.az);
      const polar = lerp(start.polar, end.polar);
      const r = lerp(start.r, end.r);
      const ty = lerp(start.ty, end.ty);
      const target: V3 = [center[0], ty, center[2]];
      const position: V3 = [target[0] + r * Math.sin(polar) * Math.sin(az), Math.max(1.7, ty + r * Math.cos(polar)), target[2] + r * Math.sin(polar) * Math.cos(az)];
      return { position, target, fov: lerp(start.fov, end.fov) };
    };
    (salida.orients as Record<string, unknown>)[o.name] = {
      w: o.bw,
      h: o.h,
      frames: Array.from({ length: FRAMES }, (_, i) => pose(i / (FRAMES - 1))),
    };
    salida.center = center;
    salida.height = height;
    salida.facade = facade;
    if (o.name === 'h') {
      const b64 = await page.evaluate(() => window.__antesalaExport!('*'));
      mkdirSync('.tmp/realista', { recursive: true });
      writeFileSync(`.tmp/realista/${HOTEL}-exterior.glb`, Buffer.from(b64, 'base64'));
      console.log('GLB exterior', Math.round((b64.length * 0.75) / 1024), 'KB');
    }
  }
  writeFileSync(`.tmp/realista/${HOTEL}-camaras.json`, JSON.stringify(salida));
});
