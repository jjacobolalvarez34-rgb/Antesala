'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';

import s from './antesala360.module.css';

// el mismo visor 360° de la portada y los salones: dentro de la página, con pantalla completa y giroscopio
const Visor360 = dynamic(() => import('@/components/salon/MontajeViewer').then((m) => m.MontajeViewer), {
  ssr: false,
  loading: () => <span aria-hidden className={s.cargando} />,
});

export interface Espacio360Ejemplo {
  id: string;
  name: string;
  url: string;
}

/**
 * El ejemplo de Antesala 360°: varios espacios de las demos, uno a la vez, y se cambia con los botones
 * de abajo (el visor funde una imagen con la otra desde la misma mirada).
 */
export function Ejemplo360({ espacios }: { espacios: Espacio360Ejemplo[] }) {
  const [cur, setCur] = useState(espacios[0]!);
  return (
    <div className={s.ejemplo}>
      <div className={s.visor}>
        <Visor360 url={cur.url} file={cur.url} alt={`${cur.name} en 360° (imagen ilustrativa)`} />
      </div>
      <div role="group" aria-label="Espacios del ejemplo" className={s.chips}>
        {espacios.map((e) => (
          <button key={e.id} type="button" aria-pressed={e.id === cur.id} onClick={() => setCur(e)} className={s.chip}>
            {e.name}
          </button>
        ))}
      </div>
    </div>
  );
}
