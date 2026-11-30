/**
 * pnpm carga [ruta...]  (con `pnpm build` y `pnpm exec next start -p 3100` corriendo)
 *
 * Mide la carga de una página como la vería un cliente en un celular de gama media con 4G
 * (Pixel 7, CPU 4 veces más lenta, ~13 Mb/s, 80 ms): primer contenido (FCP), la imagen o texto
 * principal (LCP), cuándo la página queda quieta, MB bajados en total y los 8 archivos más
 * pesados. Sin rutas, mide las páginas que se muestran al vender. Ver docs/CARGA.md.
 */
import { chromium, devices } from '@playwright/test';

const paths = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ['/', '/?modo=ligero', '/h/niebla-alta', '/h/niebla-alta/guiada', '/h/niebla-alta/explorar', '/h/niebla-alta/lista'];

const browser = await chromium.launch({ channel: 'chrome' });
for (const path of paths) {
  const ctx = await browser.newContext({ ...devices['Pixel 7'], locale: 'es-CO' });
  await ctx.addInitScript(() => {
    try {
      sessionStorage.setItem('antesala:intro', '1');
      for (const k of ['explorar', 'piso', 'unidad', 'espacio', 'mirar']) sessionStorage.setItem('antesala:guia:' + k, '1');
    } catch {}
    window.__lcp = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__lcp = e.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 80, downloadThroughput: 1.6e6, uploadThroughput: 0.75e6 });
  const bytes = {};
  const urls = {};
  let last = 0;
  const t0 = Date.now();
  cdp.on('Network.responseReceived', (e) => {
    urls[e.requestId] = e.response.url;
  });
  cdp.on('Network.loadingFinished', (e) => {
    bytes[e.requestId] = e.encodedDataLength;
    last = Date.now() - t0;
  });
  await page.goto('http://localhost:3100' + path, { waitUntil: 'load', timeout: 180000 }).catch(() => {});
  const tLoad = Date.now() - t0;
  // quieta: 3 s sin descargas nuevas (o 60 s como mucho)
  for (let i = 0; i < 60; i++) {
    const before = last;
    await page.waitForTimeout(1000);
    if (Date.now() - t0 - last > 3000 && last === before) break;
  }
  const paint = await page.evaluate(() => ({
    fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0,
    lcp: window.__lcp,
  }));
  const total = Object.values(bytes).reduce((a, b) => a + b, 0);
  const big = Object.entries(bytes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([id, b]) => `${(b / 1024).toFixed(0)}KB ${String(urls[id] || '').replace('http://localhost:3100', '').split('?')[0].slice(0, 80)}`);
  console.log(
    `${path}: FCP ${(paint.fcp / 1000).toFixed(1)} s · LCP ${(paint.lcp / 1000).toFixed(1)} s · load ${(tLoad / 1000).toFixed(1)} s · quieta ${(last / 1000).toFixed(1)} s · ${(total / 1048576).toFixed(1)} MB`,
  );
  for (const b of big) console.log('   ', b);
  await ctx.close();
}
await browser.close();
