import type { Metadata, Viewport } from 'next';

import { Portada } from '@/components/portada/Portada';
import { Landing } from '@/components/producto/Landing';
import { shareMeta } from '@/lib/og';

/**
 * Prototipo de la portada nueva (D-122, docs/PORTADA-NUEVA.md): abre con la pregunta y el pasillo de
 * puertas y sigue con la página de siempre. Sin enlaces y fuera de los buscadores mientras no reemplace a `/`.
 */
export const metadata: Metadata = {
  title: 'Antesala · Su lugar, antes de llegar',
  robots: { index: false, follow: false },
  // al compartir el enlace sale el logo de Antesala
  ...shareMeta('antesala-logo', 'Antesala · Su lugar, antes de llegar', 'Sus clientes conocen su lugar por dentro, escogen su espacio y reservan o separan directo.'),
};

export const viewport: Viewport = { themeColor: '#111B33' };

export default function PortadaNuevaPage() {
  return <Landing pasillo={<Portada />} />;
}
