'use client';

import dynamic from 'next/dynamic';

import type { GuidedData } from '@/lib/guided-types';
import type { Offer } from '@/lib/types';

/**
 * La vista guiada se baja aparte (con Motion y la galería): el armazón de la página llega primero y
 * el JS inicial queda dentro del presupuesto (ARQUITECTURA.md §8). Mientras carga, el color del cielo.
 */
const GuidedView = dynamic(() => import('./GuidedView').then((m) => m.GuidedView), {
  ssr: false,
  loading: () => null,
});

export function GuidedViewLazy({ data, offer }: { data: GuidedData; offer?: Offer }) {
  return (
    <>
      <div className="fixed inset-0 -z-[1]" style={{ background: data.sky }} />
      <GuidedView data={data} offer={offer} />
    </>
  );
}
