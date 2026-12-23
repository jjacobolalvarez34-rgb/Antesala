import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { PanelLugar } from '@/components/espacio/PanelLugar';
import { fillDays, loadPanel } from '@/lib/analytics-server';
import { espacioPorSlug } from '@/lib/espacios';
import { type DatosPanel, panelEjemplo } from '@/lib/panel-espacio';

export const metadata: Metadata = { title: 'Panel del colegio', robots: { index: false } };

/** El panel del rector. Con ?k= (docs/ANALITICA.md) trae lo real; sin él, el ejemplo de la demo. */
export default async function Page({ params, searchParams }: PageProps<'/e/[lugar]/panel'>) {
  const espacio = await espacioPorSlug((await params).lugar);
  if (!espacio) notFound();
  const sp = await searchParams;
  const k = typeof sp.k === 'string' ? sp.k : '';
  if (!k && !espacio.panelEjemplo) notFound();
  if (!k) return <PanelLugar espacio={espacio} datos={panelEjemplo(espacio)} dias={30} />;

  const dias = sp.dias === '7' ? 7 : 30;
  const real = await loadPanel(espacio.slug, k, dias);
  if (!real) notFound();
  const zonas = new Set(espacio.zonas.map((z) => z.id));
  const horas = Array.from({ length: 24 }, () => 0);
  for (const h of real.horas ?? []) horas[h.hora] = h.visitas;
  const datos: DatosPanel = {
    dias: fillDays(real.dias, dias),
    visitas: real.visitas,
    celular: real.celular,
    whatsapp: real.whatsapp,
    zonas: real.unidades.filter((u) => zonas.has(u.unidad)).map((u) => ({ id: u.unidad, vistas: u.vistas })),
    horas,
    citas: real.citas ?? [],
  };
  return <PanelLugar espacio={espacio} datos={datos} dias={dias} k={k} />;
}
