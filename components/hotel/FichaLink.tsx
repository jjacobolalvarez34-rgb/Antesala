'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';

import { useTour } from '@/lib/store';

/**
 * Enlace a la ficha de una habitación desde la portada (tipos de habitación): abre la ficha sin
 * el 3D del edificio (plano, fotos y 360°). Quien quiera, la ve en 3D desde la ficha.
 */
export function FichaLink({ href, onClick, ...props }: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  return (
    <Link
      {...props}
      href={`${href}?ficha=1` as ComponentProps<typeof Link>['href']}
      onClick={(e) => {
        useTour.getState().setFicha(true);
        onClick?.(e);
      }}
    />
  );
}
