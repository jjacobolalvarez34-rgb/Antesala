'use client';

/* eslint-disable @next/next/no-img-element -- fotos webp livianas de public/demo, ya del tamaño justo */
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { useT } from '@/components/i18n/Lang';
import type { AmbienteReforma, FotoReforma, ParReforma } from '@/lib/reforma-types';

import { AntesDespues } from './AntesDespues';
import s from './reforma.module.css';

/**
 * El panel de un ambiente con fotos: si tiene pareja, primero el deslizador antes/después y luego
 * las demás fotos del después (se deslizan; al tocar, pantalla completa). Sin fotos no se abre.
 */
export function PanelAmbiente({
  ambiente,
  fotos,
  pares,
  onCerrar,
  movil,
  children,
}: {
  ambiente: AmbienteReforma | null;
  fotos: FotoReforma[];
  pares: ParReforma[];
  onCerrar: () => void;
  /** en el celular el panel es una hoja que se cierra deslizándola; en el computador no se arrastra */
  movil: boolean;
  /** contenido propio del lugar, antes de las fotos (las zonas de un colegio en /e) */
  children?: React.ReactNode;
}) {
  const tr = useT();
  const [grande, setGrande] = useState<number | null>(null);
  // en el celular el panel es una hoja que sube: se cierra también deslizándola hacia abajo desde el encabezado
  const arrastre = useDragControls();
  const abierto = ambiente !== null;

  // Escape cierra (primero la pantalla completa)
  useEffect(() => {
    if (!abierto) return;
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (grande !== null) setGrande(null);
      else onCerrar();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [abierto, grande, onCerrar]);

  const usadas = new Set(pares.map((p) => p.despuesId));
  const resto = fotos.filter((f) => !usadas.has(f.id));
  // la pantalla completa recorre todas las fotos del ambiente (también las del después de cada pareja)
  const todas = [...fotos.filter((f) => usadas.has(f.id)), ...resto];

  return (
    <>
      <AnimatePresence>
        {ambiente && (
          <motion.aside
            key={ambiente.id}
            className={s.panel}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            drag={movil ? 'y' : false}
            dragListener={false}
            dragControls={arrastre}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 600) onCerrar();
            }}
            aria-label={ambiente.nombre}
          >
            <header
              className={s.panelCab}
              onPointerDown={(e) => {
                if (movil && !(e.target as HTMLElement).closest('button')) arrastre.start(e);
              }}
            >
              <div>
                <h2>{ambiente.nombre}</h2>
                {ambiente.medidas && <p>{ambiente.medidas.replace(' x ', ' × ')} m</p>}
              </div>
              <button type="button" className={s.cerrar} onClick={onCerrar} aria-label={tr('Cerrar')}>
                <X className="size-5" strokeWidth={1.5} aria-hidden />
              </button>
            </header>
            <div className={s.panelCuerpo}>
              {children}
              {pares.map((p, i) => (
                <AntesDespues key={p.id} antes={p.antes} despues={p.despues} titulo={p.titulo} prioridad={i === 0} />
              ))}
              {resto.length > 0 && (
                <>
                  {pares.length > 0 && <p className={s.panelSub}>Más del después</p>}
                  <div className={s.tira}>
                    {resto.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={s.tiraFoto}
                        onClick={() => setGrande(todas.indexOf(f))}
                        aria-label={`Ver en grande: ${f.alt}`}
                      >
                        <img src={f.thumb} alt={f.alt} loading="lazy" decoding="async" />
                      </button>
                    ))}
                  </div>
                </>
              )}
              {pares.length > 0 && (
                <button type="button" className={s.verFotos} onClick={() => setGrande(0)}>
                  Ver las fotos en pantalla completa
                </button>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
      {grande !== null && <Pantalla fotos={todas} inicio={grande} onCerrar={() => setGrande(null)} />}
    </>
  );
}

/** Pantalla completa: las fotos en fila, se deslizan con el dedo (scroll-snap), con las flechas del teclado o con los botones. */
function Pantalla({ fotos, inicio, onCerrar }: { fotos: FotoReforma[]; inicio: number; onCerrar: () => void }) {
  const fila = useRef<HTMLDivElement>(null);
  const cerrar = useRef<HTMLButtonElement>(null);
  const [actual, setActual] = useState(inicio);
  const pasar = (d: number) => {
    const f = fila.current;
    if (f) f.scrollBy({ left: d * f.clientWidth, behavior: 'smooth' });
  };
  useEffect(() => {
    const f = fila.current;
    if (f) f.scrollLeft = inicio * f.clientWidth;
    // el foco entra al diálogo y vuelve a donde estaba al cerrar
    const antes = document.activeElement as HTMLElement | null;
    cerrar.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') pasar(1);
      if (e.key === 'ArrowLeft') pasar(-1);
    };
    window.addEventListener('keydown', k);
    return () => {
      window.removeEventListener('keydown', k);
      antes?.focus?.();
    };
  }, [inicio]);
  return (
    <div className={s.pantalla} role="dialog" aria-modal="true" aria-label="Fotos en pantalla completa">
      {/* la fila se desplaza: también se alcanza con el teclado (axe: scrollable-region-focusable) */}
      <div
        ref={fila}
        className={s.pantallaFila}
        tabIndex={0}
        aria-label="Fotos del ambiente"
        onScroll={(e) => setActual(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
      >
        {fotos.map((f) => (
          <figure key={f.id} className={s.pantallaFoto}>
            <img src={f.src} alt={f.alt} loading="lazy" decoding="async" />
            <figcaption>{f.alt}</figcaption>
          </figure>
        ))}
      </div>
      {fotos.length > 1 && (
        <>
          <p className={s.pantallaCuenta} aria-live="polite">
            {actual + 1} / {fotos.length}
          </p>
          <button type="button" className={s.pantallaFlecha} data-lado="izq" onClick={() => pasar(-1)} disabled={actual === 0} aria-label="Foto anterior">
            <ChevronLeft className="size-6" strokeWidth={1.5} aria-hidden />
          </button>
          <button
            type="button"
            className={s.pantallaFlecha}
            data-lado="der"
            onClick={() => pasar(1)}
            disabled={actual === fotos.length - 1}
            aria-label="Foto siguiente"
          >
            <ChevronRight className="size-6" strokeWidth={1.5} aria-hidden />
          </button>
        </>
      )}
      <button ref={cerrar} type="button" className={s.pantallaCerrar} onClick={onCerrar} aria-label="Cerrar">
        <X className="size-6" strokeWidth={1.5} aria-hidden />
      </button>
    </div>
  );
}
