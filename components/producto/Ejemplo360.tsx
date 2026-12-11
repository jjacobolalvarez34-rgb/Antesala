'use client';

import dynamic from 'next/dynamic';
import { Maximize2, X } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

import s from './antesala360.module.css';

// el mismo visor 360° de la portada y los salones: con pantalla completa y giroscopio
const Visor360 = dynamic(() => import('@/components/salon/MontajeViewer').then((m) => m.MontajeViewer), {
  ssr: false,
  loading: () => <span aria-hidden className={s.cargando} />,
});

export interface Espacio360Ejemplo {
  id: string;
  name: string;
  url: string;
}

// computador: el 360° en la página. Celular: una imagen quieta y el 360° se amplía aparte, así la página
// baja normal (el visor dentro de la página se adueña del dedo; lo mismo que se arregló en la unidad, D-117)
const QUERY = '(min-width: 900px)';
const suscribir = (cb: () => void) => {
  const m = window.matchMedia(QUERY);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

/**
 * El ejemplo de Antesala 360°: varios espacios de las demos, uno a la vez; se cambia con los botones
 * (el visor funde una imagen con la otra desde la misma mirada).
 */
export function Ejemplo360({ espacios }: { espacios: Espacio360Ejemplo[] }) {
  const [cur, setCur] = useState(espacios[0]!);
  const [abierto, setAbierto] = useState(false);
  const grande = useSyncExternalStore(
    suscribir,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );

  const chips = (
    <div role="group" aria-label="Espacios del ejemplo" className={s.chips}>
      {espacios.map((e) => (
        <button key={e.id} type="button" aria-pressed={e.id === cur.id} onClick={() => setCur(e)} className={s.chip}>
          {e.name}
        </button>
      ))}
    </div>
  );

  if (grande)
    return (
      <div className={s.ejemplo}>
        <div className={s.visor}>
          <Visor360 url={cur.url} file={cur.url} alt={`${cur.name} en 360° (imagen ilustrativa)`} />
        </div>
        {chips}
      </div>
    );

  return (
    <div className={s.ejemplo}>
      <button type="button" className={s.portada} onClick={() => setAbierto(true)} aria-label={`Ampliar el 360° de ${cur.name}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- el centro del panorama, quieto */}
        <img src={cur.url} alt="" aria-hidden loading="lazy" />
        <span className={s.ampliar}>
          <Maximize2 aria-hidden />
          Ampliar el 360°
        </span>
        <span className={s.portadaNombre}>{cur.name}</span>
      </button>
      {chips}
      {abierto
        ? createPortal(
            <div role="dialog" aria-modal="true" aria-label={`${cur.name} en 360°`} className={s.modal}>
              <div className={s.modalVisor}>
                <Visor360 url={cur.url} file={cur.url} alt={`${cur.name} en 360° (imagen ilustrativa)`} />
              </div>
              <div className={s.modalPie}>{chips}</div>
              <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar el 360°" className={s.cerrar}>
                <X aria-hidden />
              </button>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
