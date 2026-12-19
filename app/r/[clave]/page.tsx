import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";

import { ReformaView } from "@/components/reforma/ReformaView";
import { reformaPorClave, reformas } from "@/lib/reformas";

/**
 * Demo de una reforma (2026-12-19, docs/ZAVALIA.md). La ruta lleva una clave difícil de adivinar:
 * no tiene enlaces desde Antesala, no entra al sitemap y los buscadores no la indexan.
 */
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await reformas()).map((r) => ({ clave: r.clave }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ clave: string }>;
}): Promise<Metadata> {
  const r = await reformaPorClave((await params).clave);
  if (!r) return {};
  const title = `${r.titulo} · ${r.subtitulo}`;
  return {
    title,
    description:
      "Recorra la reforma por dentro: el plano que se levanta, cada ambiente y el antes y después.",
    robots: { index: false, follow: false, nocache: true },
    openGraph: {
      title,
      siteName: "Antesala",
      type: "website",
      images: [
        {
          url: `/demo/${r.slug}/par-${r.pares[0]?.id}-despues.webp`,
          width: 960,
          height: 720,
        },
      ],
    },
  };
}

export const viewport: Viewport = { themeColor: "#0E1730" };

export default async function Page({
  params,
}: {
  params: Promise<{ clave: string }>;
}) {
  const r = await reformaPorClave((await params).clave);
  if (!r) notFound();
  return <ReformaView reforma={r} />;
}
