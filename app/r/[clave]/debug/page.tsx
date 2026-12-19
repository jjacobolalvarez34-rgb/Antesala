import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { reformaPorClave, reformas } from "@/lib/reformas";

/** El JSON del plano dibujado encima de la imagen original, para comprobar que coinciden (paso 1). */
export const dynamicParams = false;
export const metadata: Metadata = {
  title: "Plano · debug",
  robots: { index: false, follow: false },
};

export async function generateStaticParams() {
  return (await reformas()).map((r) => ({ clave: r.clave }));
}

export default async function Debug({
  params,
}: {
  params: Promise<{ clave: string }>;
}) {
  const r = await reformaPorClave((await params).clave);
  if (!r) notFound();
  const { imagen: I, paredes, ventanas, mamparas, ambientes } = r.plano;
  const sx = I.pxPorMetroX / 100;
  const sy = I.pxPorMetroY / 100;
  return (
    <main
      style={{
        background: "#fff",
        minHeight: "100svh",
        padding: 16,
        fontFamily: "var(--font-jost), sans-serif",
      }}
    >
      <h1 style={{ margin: "0 0 8px", fontSize: 16 }}>
        {r.titulo} · plano.json encima de plano.png
      </h1>
      <p style={{ margin: "0 0 12px", fontSize: 12, color: "#555" }}>
        Azul: paredes · verde: baranda · celeste: ventanas · negro: mamparas
        (largo estimado) · dorado: ambientes
      </p>
      <svg
        viewBox={`0 0 ${I.ancho} ${I.alto}`}
        style={{ width: "100%", maxWidth: 1400, display: "block" }}
      >
        <image href={I.src} width={I.ancho} height={I.alto} />
        <g transform={`translate(${I.x0} ${I.y0}) scale(${sx} ${sy})`}>
          {ambientes.map((a) => (
            <polygon
              key={a.id}
              points={a.puntos.map((p) => p.join(",")).join(" ")}
              fill="rgb(210 184 140 / 0.3)"
              stroke="#9a6a1c"
              strokeWidth={4}
            />
          ))}
          {paredes.map((w, i) => (
            <rect
              key={i}
              x={w.x}
              y={w.y}
              width={w.w}
              height={w.h}
              fill={w.alto ? "rgb(0 170 90 / 0.6)" : "rgb(30 60 200 / 0.5)"}
            />
          ))}
          {ventanas.map((v, i) => (
            <line
              key={i}
              x1={v.a[0]}
              y1={v.a[1]}
              x2={v.b[0]}
              y2={v.b[1]}
              stroke="#00b4ff"
              strokeWidth={14}
            />
          ))}
          {mamparas.map((m, i) => (
            <line
              key={i}
              x1={m.a[0]}
              y1={m.a[1]}
              x2={m.b[0]}
              y2={m.b[1]}
              stroke="#000"
              strokeWidth={16}
            />
          ))}
          {ambientes.map((a) => {
            if (!a.nombre) return null;
            const cx = a.puntos.reduce((s, p) => s + p[0], 0) / a.puntos.length;
            const cy = a.puntos.reduce((s, p) => s + p[1], 0) / a.puntos.length;
            return (
              <text
                key={a.id}
                x={cx}
                y={cy + 60}
                textAnchor="middle"
                fontSize={34}
                fill="#7a4b00"
                transform={`scale(1 ${sx / sy})`}
                style={{ transformOrigin: `${cx}px ${cy}px` }}
              >
                {a.nombre} {a.medidas}
              </text>
            );
          })}
        </g>
      </svg>
    </main>
  );
}
