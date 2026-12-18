import type { Metadata, Viewport } from 'next';

import { Landing } from '@/components/producto/Landing';
import { shareMeta } from '@/lib/og';

const TITLE = 'Antesala · Su lugar, antes de llegar';
const DESCRIPTION =
  'La visita antes de llegar: una página donde sus clientes conocen su lugar por dentro, escogen su espacio y reservan o separan directo. Hoteles, glampings, proyectos en preventa y salones en Colombia.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMeta('antesala-logo', TITLE, 'Sus clientes conocen su lugar por dentro, escogen su espacio y reservan o separan directo. Mire las demos: hotel, glamping, preventa y salón.'),
};

export const viewport: Viewport = { themeColor: '#111B33' };

export default function Home() {
  return <Landing />;
}
