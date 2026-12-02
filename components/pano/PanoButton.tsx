'use client';

import dynamic from 'next/dynamic';
import { Orbit } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { cn } from '@/lib/utils';
import { useT } from '@/components/i18n/Lang';

const loadViewer = () => import('./PanoViewer');
const PanoViewer = dynamic(loadViewer, { ssr: false });

/** precarga en segundo plano: el visor (three.js) y la imagen; al tocar ya está (antes, ~6 s en un celular lento) */
function warm(url: string) {
  void loadViewer().catch(() => {});
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
}
import type { PanoSpace } from './PanoViewer';

/** Abre el 360° del espacio a pantalla completa; el visor se baja solo al tocar (D-084). */
export function PanoButton({
  url,
  title,
  yaw,
  className,
  spaces,
}: {
  url: string;
  title: string;
  yaw?: number;
  className?: string;
  /** los otros 360° de la unidad, para pasar de uno a otro sin cerrar */
  spaces?: PanoSpace[];
}) {
  const tr = useT();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    const idle = 'requestIdleCallback' in window;
    const id = idle ? window.requestIdleCallback(() => warm(url), { timeout: 3000 }) : window.setTimeout(() => warm(url), 1500);
    return () => (idle ? window.cancelIdleCallback(id as number) : window.clearTimeout(id as number));
  }, [url]);
  return (
    <>
      <button
        type="button"
        onPointerEnter={() => warm(url)}
        onTouchStart={() => warm(url)}
        onClick={() => setOpen(true)}
        className={cn(
          'inline-flex min-h-11 items-center gap-2 rounded-[var(--hotel-r-btn,3px)] bg-ink px-5 text-[0.75rem] font-medium tracking-[0.14em] text-bone uppercase transition-colors hover:bg-accent',
          className,
        )}
      >
        <Orbit aria-hidden className="size-4" strokeWidth={1.5} />
        {tr('Mirar en 360°')}
      </button>
      {open ? (
        <>
          {/* al instante, la versión liviana (la misma foto difuminada) mientras llega el visor nítido */}
          {createPortal(<PanoPreview url={url} />, document.body)}
          <PanoViewer url={url} title={title} yaw={yaw} spaces={spaces} onClose={() => setOpen(false)} />
        </>
      ) : null}
    </>
  );
}

/** La foto del 360° aplanada y difuminada: se ve en el primer cuadro, antes que el visor. */
export function PanoPreview({ url }: { url: string }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[99] overflow-hidden bg-ink">
      {/* eslint-disable-next-line @next/next/no-img-element -- la misma imagen del 360° */}
      <img src={url} alt="" className="absolute inset-0 size-full scale-110 object-cover opacity-70 blur-xl" />
    </div>
  );
}
