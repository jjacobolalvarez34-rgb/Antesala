'use client';

import { ArrowLeft, ArrowRight, MapPin, RotateCcw, Rotate3d, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

import { useLang, useT } from '@/components/i18n/Lang';
import { primeraVez, track } from '@/lib/analytics';
import type { Espacio } from '@/lib/espacios';

import c from './espacio.module.css';
import { ABIERTA, ABRIR, CERRADA } from './puerta';
import { Simbolo } from './Simbolo';
import v from './visita.module.css';

const Visor360 = dynamic(() => import('@/components/salon/MontajeViewer').then((m) => m.MontajeViewer), { ssr: false });

const suave = [0.22, 1, 0.36, 1] as const;

// hacia adelante, el espacio que sigue se abre en medio del actual, que se acerca; hacia atrás, la puerta se cierra
const cuarto = {
  entra: (d: number) => (d > 0 ? { clipPath: CERRADA, scale: 1 } : { clipPath: ABIERTA, scale: 1.3 }),
  esta: { clipPath: ABIERTA, scale: 1 },
  sale: (d: number) => (d > 0 ? { clipPath: ABIERTA, scale: 1.3 } : { clipPath: CERRADA, scale: 1 }),
};

/**
 * La página empieza adentro (Jacobo, 2026-12-21: «presentamos el colegio, mas no lo siento como experiencia»;
 * regla 10). Dos hojas con el símbolo del lugar se abren y dejan ver la portada; de ahí en adelante cada espacio
 * se abre como una puerta en medio del anterior (2026-12-24). A pantalla completa: la portada sobre una foto del colegio, el día del hijo paso a paso (cada
 * paso es la foto de su zona, y «Mirar alrededor» abre su 360°) y al final, agendar. Se pasa con los botones,
 * tocando a los lados de la foto, deslizando o con las flechas del teclado. La maqueta queda abajo, para ubicarse.
 */
export function DiaInmersivo({
  espacio,
  etapa,
  onEtapa,
  onUbicar,
  webgl,
}: {
  espacio: Espacio;
  etapa: string | null;
  onEtapa: (id: string) => void;
  onUbicar: (zona: string) => void;
  webgl: boolean | null;
}) {
  const tr = useT();
  const lang = useLang();
  const { textos, dia: pasos } = espacio;
  const n = pasos.length;
  // -1 es la portada; n es el cierre
  const [i, setI] = useState(-1);
  const [sentido, setSentido] = useState(1);
  const [pano, setPano] = useState<{ url: string; nombre: string } | null>(null);
  const inicioToque = useRef<{ x: number; y: number } | null>(null);
  // un deslizamiento que termina sobre un lado de la foto no cuenta también como toque
  const deslizo = useRef(false);

  const etapaId = etapa ?? espacio.etapas[0]?.id ?? null;
  const zonaDe = (k: number) => {
    const p = pasos[k];
    if (!p) return undefined;
    const id = p.zona === 'etapa' ? (espacio.etapas.find((e) => e.id === etapaId)?.zona ?? etapaId) : p.zona;
    return espacio.zonas.find((z) => z.id === id);
  };
  const portadaId = espacio.portada ?? zonaDe(0)?.id;
  const zona = i >= 0 && i < n ? zonaDe(i) : undefined;
  const fondoId = zona?.id ?? portadaId;
  const fondo = fondoId ? espacio.medios[fondoId] : undefined;
  const medios = zona ? espacio.medios[zona.id] : undefined;
  const paso = i >= 0 ? pasos[i] : undefined;

  const ir = (k: number) => {
    const a = Math.max(-1, Math.min(n, k));
    if (a === i) return;
    setSentido(a > i ? 1 : -1);
    setI(a);
  };
  const lado = (d: number) => {
    if (deslizo.current) deslizo.current = false;
    else ir(i + d);
  };

  // la foto que sigue (y la anterior) ya cargada, para que el cambio sea inmediato
  useEffect(() => {
    for (const k of [i - 1, i + 1]) {
      const m = k >= 0 && k < n ? espacio.medios[zonaDe(k)?.id ?? ''] : undefined;
      const f = m?.foto;
      if (m?.vertical && window.innerWidth <= 760) new Image().src = m.vertical;
      else if (f) {
        const img = new Image();
        img.sizes = '100vw';
        img.srcset = `${f.chica} 800w, ${f.src} 1600w`;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo cuando cambia el paso o la etapa
  }, [i, etapaId]);

  // Escape cierra el 360°
  useEffect(() => {
    if (!pano) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setPano(null);
    window.addEventListener('keydown', k);
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', k);
      document.body.style.overflow = antes;
    };
  }, [pano]);

  const etiqueta = (k: number) => tr('Paso {i}: {x}', { i: k + 1, x: pasos[k]?.momento ?? '' });

  return (
    <section
      id="portada"
      className={c.inm}
      aria-roledescription={tr('recorrido')}
      aria-label={textos.dia}
      data-portada={i === -1 || undefined}
      onKeyDown={(e) => {
        if (pano) return;
        if (e.key === 'ArrowRight') ir(i + 1);
        if (e.key === 'ArrowLeft') ir(i - 1);
      }}
      onPointerDown={(e) => {
        if (pano) return;
        inicioToque.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const a = inicioToque.current;
        inicioToque.current = null;
        if (!a) return;
        const dx = e.clientX - a.x;
        if (pano || Math.abs(dx) <= 60 || Math.abs(dx) <= Math.abs(e.clientY - a.y) * 1.5) return;
        deslizo.current = true;
        ir(i + (dx < 0 ? 1 : -1));
      }}
    >
      {/* la foto de cada espacio; más adelante en el recorrido, más arriba en la pila */}
      <AnimatePresence initial={false} custom={sentido}>
        <motion.div
          key={`${i}-${fondoId ?? 'nada'}`}
          className={c.inmFondo}
          style={{ zIndex: i + 1 }}
          data-vertical={fondo?.vertical ? '' : undefined}
          custom={sentido}
          variants={cuarto}
          initial="entra"
          animate="esta"
          exit="sale"
          transition={{ duration: 0.95, ease: ABRIR }}
        >
          {fondo?.foto ? (
            <picture>
              {fondo.vertical && <source media="(max-width: 760px)" srcSet={fondo.vertical} />}
              <img
                src={fondo.foto.chica}
                srcSet={`${fondo.foto.chica} 800w, ${fondo.foto.src} 1600w`}
                sizes="(max-width: 760px) 170vw, 100vw"
                alt={i === -1 || i === n ? '' : tr('{x} (imagen ilustrativa)', { x: zona?.nombre ?? '' })}
                fetchPriority={i === -1 ? 'high' : undefined}
              />
            </picture>
          ) : (
            <div className={c.inmSinFoto} aria-hidden>
              {zona?.nombre}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      {/* el marco de la puerta que se abre */}
      {i >= 0 && sentido > 0 && (
        <motion.div
          key={`marco-${i}`}
          className={v.marco}
          initial={{ top: '30%', left: '46%', right: '46%', bottom: '12%', opacity: 1 }}
          animate={{ top: '0%', left: '0%', right: '0%', bottom: '0%', opacity: 0 }}
          transition={{ duration: 0.95, ease: ABRIR, opacity: { duration: 0.3, delay: 0.65 } }}
          aria-hidden
        />
      )}
      <div className={c.inmVelo} aria-hidden />

      {/* tocar a la izquierda o a la derecha de la foto pasa de paso, como en las historias */}
      {i >= 0 && i < n && (
        <>
          <button type="button" className={c.inmLado} data-lado="izq" tabIndex={-1} aria-hidden onClick={() => lado(-1)} />
          <button type="button" className={c.inmLado} data-lado="der" tabIndex={-1} aria-hidden onClick={() => lado(1)} />
        </>
      )}

      {/* los momentos en orden: rayas arriba en el celular; en el computador, una línea abajo con sus nombres */}
      {i >= 0 && (
        <ol className={v.linea}>
          {pasos.map((p, k) => (
            <li key={p.titulo}>
              <button type="button" aria-label={etiqueta(k)} aria-current={k === i ? 'step' : undefined} data-hecho={k < i || i === n || undefined} onClick={() => ir(k)}>
                <span>{p.momento}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <p className={v.ilustrativa}>{tr('Imágenes ilustrativas')}</p>

      <div className={v.texto}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            // en la hoja misma y no en su caja: la que sale conserva su lugar mientras se va
            data-portada={i === -1 || undefined}
            key={i === -1 ? 'portada' : i === n ? 'fin' : `${i}-${zona?.id ?? ''}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease: suave }}
            aria-live="polite"
          >
            {i === -1 && (
              <>
                <h1 className={v.tituloGrande}>{espacio.titulo}</h1>
                <div className={v.portadaLado}>
                  <p className={c.inmLead}>{textos.lema}</p>
                  <div className={c.inmAcciones}>
                    <button
                      type="button"
                      className={c.botonClaro}
                      onClick={() => {
                        if (primeraVez(espacio.slug, 'recorrido')) track('recorrido');
                        ir(0);
                      }}
                    >
                      {textos.empezar}
                      <ArrowRight className="size-4" strokeWidth={1.6} aria-hidden />
                    </button>
                    <a href="#agendar" className={c.enlaceClaro}>
                      {tr('Agendar visita')}
                    </a>
                  </div>
                </div>
              </>
            )}

            {paso && (
              <>
                <p className={v.momento}>{paso.momento}</p>
                <h2 className={c.inmTitulo}>{paso.titulo}</h2>
                <p className={c.inmLead}>{paso.texto}</p>
                {paso.zona === 'etapa' && espacio.etapas.length > 1 && (
                  <div className={c.inmEtapas} role="group" aria-label={textos.etapaPregunta}>
                    <span>{textos.etapaPregunta}</span>
                    {espacio.etapas.map((e) => (
                      <button key={e.id} type="button" aria-pressed={etapaId === e.id} onClick={() => onEtapa(e.id)}>
                        {e.nombre}
                      </button>
                    ))}
                  </div>
                )}
                <div className={v.acciones}>
                  <button type="button" className={c.inmFlecha} onClick={() => ir(i - 1)} aria-label={tr('Anterior')}>
                    <ArrowLeft className="size-5" strokeWidth={1.5} aria-hidden />
                  </button>
                  <button type="button" className={c.botonClaro} onClick={() => ir(i + 1)}>
                    {i === n - 1 ? textos.terminar : tr('Siguiente')}
                    <ArrowRight className="size-4" strokeWidth={1.6} aria-hidden />
                  </button>
                  {medios?.pano && webgl && zona && (
                    <button type="button" className={c.inmUbicar} onClick={() => setPano({ url: medios.pano!, nombre: zona.nombre })}>
                      <Rotate3d className="size-4" strokeWidth={1.6} aria-hidden />
                      {tr('Mirar alrededor')}
                    </button>
                  )}
                  {zona && (
                    <button type="button" className={c.inmUbicar} onClick={() => onUbicar(zona.id)}>
                      <MapPin className="size-4" strokeWidth={1.5} aria-hidden />
                      {tr('Ver dónde queda')}
                    </button>
                  )}
                </div>
              </>
            )}

            {i === n && (
              <>
                <h2 className={c.inmTitulo}>{tr('Ahora, véalo en persona.')}</h2>
                <p className={c.inmLead}>{textos.cierre}</p>
                <div className={c.inmAcciones}>
                  <a href="#agendar" className={c.botonClaro}>
                    {tr('Agendar visita')}
                  </a>
                  <a href="#recorrido" className={c.enlaceClaro}>
                    {textos.verTodo}
                  </a>
                  <button type="button" className={c.inmUbicar} onClick={() => ir(0)}>
                    <RotateCcw className="size-4" strokeWidth={1.5} aria-hidden />
                    {tr('Volver a empezar')}
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* la entrada: dos hojas con el símbolo del lugar, que se abren solas una vez al cargar */}
      <div className={v.entradaPuerta} aria-hidden>
        <div className={v.hoja} data-lado="izq">
          <Simbolo logo={espacio.logo} />
        </div>
        <div className={v.hoja} data-lado="der">
          <Simbolo logo={espacio.logo} />
        </div>
        <span className={v.rendija} />
      </div>

      {/* el 360° a pantalla completa */}
      {pano && (
        <div className={c.inm360} role="dialog" aria-modal="true" aria-label={pano.nombre}>
          <Visor360 url={pano.url} alt={tr('{x} (imagen ilustrativa)', { x: pano.nombre })} file={pano.url} lang={lang} />
          <div className={c.inm360Cab}>
            <p>{pano.nombre}</p>
            <button type="button" onClick={() => setPano(null)} aria-label={tr('Cerrar')}>
              <X className="size-5" strokeWidth={1.5} aria-hidden />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
