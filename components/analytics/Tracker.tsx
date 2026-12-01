'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { track, whereAmI } from '@/lib/analytics';

/**
 * Registra lo que se ve, según la dirección (docs/ANALITICA.md): la visita y la entrada al
 * recorrido una vez por sesión, y cada piso, unidad o espacio que se abre. Sin llaves, no hace nada.
 */
export function Tracker() {
  const pathname = usePathname();
  const search = useSearchParams();
  const last = useRef<{ piso?: string; unidad?: string; espacio?: string }>({});

  useEffect(() => {
    const here = whereAmI();
    if (!here) return;
    const once = (key: string) => {
      try {
        const k = `antesala:visto:${here.hotel}:${key}`;
        if (sessionStorage.getItem(k)) return false;
        sessionStorage.setItem(k, '1');
      } catch {
        /* sin almacenamiento: se cuenta igual */
      }
      return true;
    };
    if (once('visita')) track('visita');
    if (here.modo && once(`recorrido-${here.modo}`)) track('recorrido');
    const prev = last.current;
    if (here.unidad && here.unidad !== prev.unidad) track('unidad');
    else if (here.piso && !here.unidad && here.piso !== prev.piso) track('piso');
    if (here.espacio && here.espacio !== prev.espacio) track('espacio');
    last.current = { piso: here.piso, unidad: here.unidad, espacio: here.espacio };
  }, [pathname, search]);

  return null;
}
