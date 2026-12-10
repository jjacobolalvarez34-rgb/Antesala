import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { PanelInventario } from '@/components/proyecto/PanelInventario';
import { getProyecto } from '@/lib/proyecto';

export const metadata: Metadata = { title: 'Panel de inventario', robots: { index: false, follow: false } };

/** panel privado de la sala de ventas: /p/<proyecto>/panel?k=<enlace secreto> (docs/INVENTARIO.md) */
export default async function Page({ params, searchParams }: PageProps<'/p/[proyecto]/panel'>) {
  const { proyecto } = await params;
  const k = (await searchParams).k;
  const p = await getProyecto(proyecto);
  if (!p) notFound();
  const unidades = p.units.map((u) => ({ id: u.id, floor: u.floor, tipo: p.tipos[u.tipo]?.name ?? u.tipo, priceCOP: u.priceCOP, status: u.status }));
  return <PanelInventario lugar={p.slug} nombre={p.name} token={typeof k === 'string' ? k : ''} unidades={unidades} />;
}
