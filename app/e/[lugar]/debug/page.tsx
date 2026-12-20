import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { espacioPorSlug, espacios } from '@/lib/espacios';

/** El plano.json de un lugar de /e dibujado encima de su plano.png, con las zonas que se tocan (docs/COLEGIO.md, paso 2). */
export const dynamicParams = false;
export const metadata: Metadata = {
  title: 'Plano · debug',
  robots: { index: false, follow: false },
};

export async function generateStaticParams() {
  return (await espacios()).map((e) => ({ lugar: e.slug }));
}

const COLORES = ['#C9A96E', '#E3A77B', '#8FB3C9', '#5E7FA8', '#9B86B8', '#B98D5A', '#7FA06A', '#C77E6B', '#6FA3A0', '#A0A06F'];

export default async function Debug({ params }: PageProps<'/e/[lugar]/debug'>) {
  const e = await espacioPorSlug((await params).lugar);
  if (!e) notFound();
  const { imagen: I, paredes, ventanas, ambientes } = e.plano;
  const zonaDe = new Map(e.zonas.flatMap((z, i) => z.ambientes.map((a) => [a, i] as const)));
  return (
    <main style={{ background: '#fff', minHeight: '100svh', padding: 16, fontFamily: 'var(--font-jost), sans-serif' }}>
      <h1 style={{ margin: '0 0 8px', fontSize: 16 }}>{e.nombre} · plano.json encima de plano.png</h1>
      <p style={{ margin: '0 0 12px', fontSize: 12, color: '#555' }}>
        Azul: muros · verde: reja (baja) · rojo: columnas · celeste: ventanas (más ancha: de piso a techo) · color: zona que se toca · texto: tipo
      </p>
      <svg viewBox={`0 0 ${I.ancho} ${I.alto}`} style={{ width: '100%', maxWidth: 1400, display: 'block' }}>
        <image href={I.src} width={I.ancho} height={I.alto} />
        <g transform={`translate(${I.x0} ${I.y0}) scale(${I.pxPorMetroX / 100} ${I.pxPorMetroY / 100})`}>
          {ambientes.map((a) => {
            const z = zonaDe.get(a.id);
            return (
              <polygon
                key={a.id}
                points={a.puntos.map((p) => p.join(',')).join(' ')}
                fill={z === undefined ? 'none' : `${COLORES[z % COLORES.length]}55`}
                stroke="#9a6a1c"
                strokeWidth={6}
                strokeDasharray={a.cubierta ? '40 30' : undefined}
              />
            );
          })}
          {paredes.map((w, i) => (
            <rect
              key={i}
              x={w.x}
              y={w.y}
              width={w.w}
              height={w.h}
              fill={w.alto && w.alto > 260 ? 'rgb(200 30 30 / 0.8)' : w.alto ? 'rgb(0 170 90 / 0.7)' : 'rgb(30 60 200 / 0.55)'}
            />
          ))}
          {ventanas.map((v, i) => (
            <line key={i} x1={v.a[0]} y1={v.a[1]} x2={v.b[0]} y2={v.b[1]} stroke="#00b4ff" strokeWidth={v.piso ? 40 : 22} />
          ))}
          {ambientes.map((a) => {
            const xs = a.puntos.map((p) => p[0]);
            const ys = a.puntos.map((p) => p[1]);
            const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
            const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
            return (
              <text key={a.id} x={cx} y={cy + 170} textAnchor="middle" fontSize={70} fill="#7a1b00">
                {a.tipo}
                {a.cubierta ? ' · cubierta' : ''}
              </text>
            );
          })}
        </g>
      </svg>
    </main>
  );
}
