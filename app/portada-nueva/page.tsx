import type { Metadata, Viewport } from 'next';

import { Portada } from '@/components/portada/Portada';

/**
 * Prototipo de la portada nueva (D-122, docs/PORTADA-NUEVA.md): la página es una antesala, un pasillo
 * de puertas. Sin enlaces desde ninguna parte y fuera de los buscadores mientras no supere a la actual.
 */
export const metadata: Metadata = {
  title: 'Antesala · Su lugar, antes de llegar',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#0b1224' };

export default function PortadaNuevaPage() {
  return <Portada />;
}
