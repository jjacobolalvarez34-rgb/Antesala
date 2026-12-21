'use client';

/* eslint-disable @next/next/no-img-element -- foto webp de public/demo, ya del tamaño justo */
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

import s from './landing.module.css';

const hayWebGL = () => {
  try {
    const cv = document.createElement('canvas');
    return Boolean(cv.getContext('webgl2') ?? cv.getContext('webgl'));
  } catch {
    return false;
  }
};

const Visor360 = dynamic(() => import('@/components/salon/MontajeViewer').then((m) => m.MontajeViewer), { ssr: false });

/**
 * «Lo que una galería no alcanza a explicar» (Jacobo, 2026-12-21): el mismo espacio en una foto y en 360°,
 * lado a lado, como el mosaico de la portada de siempre; el que tiene el mouse encima se abre. El 360° se
 * monta solo cuando la sección se acerca.
 */
export function GaleriaY360({ foto, pano, espacio }: { foto: string; pano: string; espacio: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const [cerca, setCerca] = useState(false);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    // sin WebGL el 360° no se monta (el visor no tendría dónde dibujar): queda la imagen
    if (!hayWebGL()) return;
    const o = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setCerca(true), { rootMargin: '400px 0px' });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return (
    <div ref={caja} className={s.galeria}>
      <figure className={s.galTile}>
        <div className={s.galMedia}>
          <img src={foto} alt={`${espacio} en una foto (imagen ilustrativa)`} width={1600} height={1200} loading="lazy" />
        </div>
        <figcaption>
          <b>En una galería</b>
          <span>Una foto, un ángulo.</span>
        </figcaption>
      </figure>
      <figure className={s.galTile} data-pano>
        <div className={s.galMedia}>
          {/* mientras carga (o sin WebGL) se ve el centro de la imagen 360° */}
          <img src={pano} alt="" aria-hidden="true" className={s.galPoster} width={2048} height={1024} loading="lazy" />
          {cerca ? (
            <div className={s.tilePano}>
              <Visor360 url={pano} alt={`${espacio} en 360° (imagen ilustrativa)`} file={pano} compacto />
            </div>
          ) : null}
        </div>
        {/* debajo de la imagen (Jacobo, 2026-12-21) */}
        <figcaption>
          <b>En Antesala</b>
          <span>Se mira todo el espacio.</span>
        </figcaption>
      </figure>
    </div>
  );
}
