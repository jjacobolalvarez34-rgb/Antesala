import type { Metadata, Viewport } from 'next';

import { Portada, type PortadaPiso } from '@/components/portada/Portada';
import { loadGuided } from '@/lib/guided';

/**
 * Prototipo de la portada nueva (D-122, docs/PORTADA-NUEVA.md): la página es una antesala.
 * Sin enlaces desde ninguna parte y fuera de los buscadores mientras no supere a la actual.
 */
export const metadata: Metadata = {
  title: 'Antesala · Su lugar, antes de llegar',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#0b1224' };

export default async function PortadaNuevaPage() {
  const manifest = await loadGuided('niebla-alta');
  const floors = manifest?.orients.h?.floors ?? {};
  // de arriba hacia abajo: el dron baja piso por piso hasta la puerta
  const pisos: PortadaPiso[] = Object.entries(floors)
    .map(([id, pts]) => ({ id, pts: pts as [number, number][] }))
    .sort((a, b) => Number(b.id) - Number(a.id));
  return <Portada pisos={pisos} />;
}
