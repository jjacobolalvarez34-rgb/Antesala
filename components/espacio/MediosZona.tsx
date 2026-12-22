'use client';

/* eslint-disable @next/next/no-img-element -- webp de public/<lugar>, ya del tamaño justo */
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

import { useLang, useT } from '@/components/i18n/Lang';
import type { MediosZona as Medios } from '@/lib/espacios';

import c from './espacio.module.css';

const Visor360 = dynamic(() => import('@/components/salon/MontajeViewer').then((m) => m.MontajeViewer), { ssr: false });

const hayWebGL = () => {
  try {
    const cv = document.createElement('canvas');
    return Boolean(cv.getContext('webgl2') ?? cv.getContext('webgl'));
  } catch {
    return false;
  }
};

/**
 * Lo que se ve de una zona en su panel (2026-12-21, renders de Colab): primero el 360° para mirar alrededor,
 * y la foto a un toque. `grande`: llena el escenario del recorrido en el computador. Sin WebGL, o sin 360°, queda la foto; sin nada, no se dibuja (regla 2).
 */
export function MediosZona({ medios, nombre, grande = false }: { medios: Medios | undefined; nombre: string; grande?: boolean }) {
  const tr = useT();
  const lang = useLang();
  const [gl, setGl] = useState<boolean | null>(null);
  const [ver, setVer] = useState<'360' | 'foto'>('360');
  // eslint-disable-next-line react-hooks/set-state-in-effect -- una sola vez, al montar
  useEffect(() => setGl(hayWebGL()), []);
  if (!medios) return null;
  const { foto, pano } = medios;
  const con360 = Boolean(pano) && gl === true;
  const modo = con360 && (ver === '360' || !foto) ? '360' : 'foto';
  const alt = tr('{x} (imagen ilustrativa)', { x: nombre });
  return (
    <figure className={c.medios} data-grande={grande || undefined}>
      <div className={c.mediosCaja}>
        {modo === '360' && pano ? (
          <Visor360 key={pano} url={pano} alt={alt} file={pano} lang={lang} />
        ) : foto ? (
          <img src={foto.chica} srcSet={`${foto.chica} 800w, ${foto.src} 1600w`} sizes={grande ? '70vw' : '(max-width: 760px) 100vw, 420px'} alt={alt} />
        ) : pano ? (
          <img src={pano} alt={alt} className={c.mediosCentro} />
        ) : null}
      </div>
      {con360 && foto && (
        <div className={c.mediosModo} role="group" aria-label={tr('Cómo verlo')}>
          <button type="button" aria-pressed={modo === '360'} onClick={() => setVer('360')}>
            {tr('Mirar alrededor')}
          </button>
          <button type="button" aria-pressed={modo === 'foto'} onClick={() => setVer('foto')}>
            {tr('Foto')}
          </button>
        </div>
      )}
    </figure>
  );
}
