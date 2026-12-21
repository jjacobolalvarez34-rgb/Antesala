import type { Metadata, Viewport } from 'next';

import { Landing } from '@/components/producto/Landing';

/**
 * La portada de antes (hasta el 2026-12-21): abre con el recorrido del apartamento. Se guarda aquí, fuera
 * de los buscadores, desde que la del pasillo de puertas pasó a ser la principal (D-131).
 */
export const metadata: Metadata = {
  title: 'Antesala · Portada anterior',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#111B33' };

export default function PortadaAnteriorPage() {
  return <Landing />;
}
