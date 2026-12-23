/**
 * Saca una foto normal de un 360° (proyección equirectangular), para mostrar un espacio sin renderizarlo otra vez.
 *
 * Uso: node pipeline/foto_de_360.mjs <360.jpg> <salida.jpg> [giro°] [inclinación°] [ángulo horizontal°] [ancho] [alto] [luz]
 *   giro: 0 es el centro del panorama y positivo a la derecha. luz: 1 la deja igual, 1.2 la aclara.
 * Un 360° de 2048 px da unos 570 px reales en 100°: alcanza para una tarjeta, no para una portada.
 */
import sharp from 'sharp';

const [entrada, salida, ...n] = process.argv.slice(2);
if (!entrada || !salida) throw new Error('Uso: node pipeline/foto_de_360.mjs <360.jpg> <salida.jpg> [giro] [inclinación] [ángulo] [ancho] [alto] [luz]');
const v = (i, d) => (n[i] === undefined ? d : Number(n[i]));
const [giro, inclina, angulo, W, H, luz] = [v(0, 0), v(1, 0), v(2, 95), v(3, 1200), v(4, 800), v(5, 1)];
const { data: s, info } = await sharp(entrada).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const rad = Math.PI / 180;
const f = W / 2 / Math.tan((angulo * rad) / 2);
const [sp, cp] = [Math.sin(inclina * rad), Math.cos(inclina * rad)];
const out = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const [dx, dy, dz] = [x + 0.5 - W / 2, H / 2 - y - 0.5, f];
    const [yy, zz] = [dy * cp + dz * sp, dz * cp - dy * sp];
    const u = ((Math.atan2(dx, zz) + giro * rad) / (2 * Math.PI) + 0.5) * w - 0.5;
    const t = (0.5 - Math.atan2(yy, Math.hypot(dx, zz)) / Math.PI) * h - 0.5;
    const [x0, y0] = [Math.floor(u), Math.floor(t)];
    const [ax, ay] = [u - x0, t - y0];
    const px = (i, j, c) => s[(Math.min(h - 1, Math.max(0, j)) * w + (((i % w) + w) % w)) * 3 + c];
    for (let c = 0; c < 3; c++) {
      const a = px(x0, y0, c) * (1 - ax) + px(x0 + 1, y0, c) * ax;
      const b = px(x0, y0 + 1, c) * (1 - ax) + px(x0 + 1, y0 + 1, c) * ax;
      out[(y * W + x) * 3 + c] = Math.min(255, 255 * ((a * (1 - ay) + b * ay) / 255) ** (1 / luz));
    }
  }
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).sharpen({ sigma: 1 }).jpeg({ quality: 84, mozjpeg: true }).toFile(salida);
console.log(salida, `${W}×${H}`);
