// Exporta la maqueta levantada de un lugar de /e a GLB, para las fotos y los 360° en Blender (2026-12-20,
// docs/COLEGIO.md). Corre contra producción (no hace falta el build local):
//   node pipeline/realista/exportar-lugar.mjs colegio-demo   →  .tmp/realista/colegio-demo.glb
// Con BASE=http://localhost:3000 usa el servidor local.
import { mkdirSync, writeFileSync } from 'node:fs';

import { chromium } from '@playwright/test';

const LUGAR = process.argv[2] ?? 'colegio-demo';
const BASE = process.env.BASE ?? 'https://antesala-mauve.vercel.app';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
p.setDefaultTimeout(180_000);
await p.goto(`${BASE}/e/${LUGAR}?export=1`, { waitUntil: 'networkidle' });
// la maqueta se monta y se levanta al llegar al recorrido
await p.evaluate(() => document.getElementById('recorrido')?.scrollIntoView({ behavior: 'instant' }));
await p.waitForFunction(() => typeof window.__antesalaExport === 'function');
await p.waitForTimeout(14_000);
const b64 = await p.evaluate(() => window.__antesalaExport('*'));
mkdirSync('.tmp/realista', { recursive: true });
const out = `.tmp/realista/${LUGAR}.glb`;
writeFileSync(out, Buffer.from(b64, 'base64'));
console.log('GLB', out, Math.round((b64.length * 0.75) / 1024), 'KB');
await b.close();
