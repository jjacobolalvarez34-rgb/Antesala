'use client';

import { MapPin } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import { useT } from '@/components/i18n/Lang';
import type { Espacio } from '@/lib/espacios';

import c from './espacio.module.css';
import { PlanoDibujo } from './PlanoDibujo';
import { ABRIR, CERRADA_ANGOSTA, ABIERTA } from './puerta';
import v from './visita.module.css';

/**
 * Las etapas (Preescolar…, o los momentos de una carrera): a un lado se escoge la etapa y uno de sus espacios,
 * y al otro la puerta de ese espacio se abre. Siempre hay una abierta: nunca se ve un bloque vacío esperando un
 * toque. Sin fotos, detrás de la puerta queda la planta con el espacio marcado (regla 2).
 */
export function EtapasPuerta({ espacio, etapa, onEtapa, onZona }: { espacio: Espacio; etapa: string | null; onEtapa: (id: string) => void; onZona: (id: string) => void }) {
  const tr = useT();
  const { etapas, zonas, textos, medios, plano } = espacio;
  const actual = etapas.find((e) => e.id === etapa) ?? etapas[0]!;
  // el espacio escogido vale mientras sea de la etapa abierta; si no, el propio de la etapa
  const [escogida, setEscogida] = useState<string | null>(null);
  const zonaId = escogida && actual.zonas.includes(escogida) ? escogida : (actual.zona ?? actual.id);
  const zona = zonas.find((z) => z.id === zonaId);
  const m = medios[zonaId];
  const suyas = [...new Set([actual.zona ?? actual.id, ...actual.zonas])].flatMap((id) => zonas.filter((z) => z.id === id));

  return (
    <section className={v.etapas} aria-labelledby="t-etapa">
      <header className={v.etapasCab}>
        <h2 id="t-etapa" className={v.titulo}>
          {textos.etapasTitulo}
        </h2>
        <p className={v.entrada}>{textos.etapasEntrada}</p>
      </header>

      <figure className={v.puerta}>
        <div className={v.puertaVano}>
          <AnimatePresence initial={false}>
            <motion.div key={zonaId} className={v.puertaCuarto} initial={{ clipPath: CERRADA_ANGOSTA }} animate={{ clipPath: ABIERTA }} exit={{ scale: 1.2 }} transition={{ duration: 0.85, ease: ABRIR }}>
              {m?.vertical || m?.foto ? (
                <picture>
                  {m.vertical && <source srcSet={m.vertical} />}
                  <img src={m.foto?.src ?? m.vertical} alt={tr('{x} (imagen ilustrativa)', { x: zona?.nombre ?? '' })} loading="lazy" />
                </picture>
              ) : (
                <div className={v.puertaPlano}>
                  <PlanoDibujo plano={plano} zonas={zonas} titulo={textos.planta} tono="noche" activa={zonaId} onZona={onZona} />
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <figcaption>
          <span>
            <strong>{zona?.nombre}</strong>
            {zona?.resumen}
          </span>
          <button type="button" className={c.inmUbicar} onClick={() => onZona(zonaId)}>
            <MapPin className="size-4" strokeWidth={1.5} aria-hidden />
            {tr('Ver dónde queda')}
          </button>
        </figcaption>
      </figure>

      <div className={v.etapasLista} role="group" aria-label={textos.etapas}>
        {etapas.map((e) => {
          const abierta = e.id === actual.id;
          return (
            <div key={e.id} className={v.etapa} data-abierta={abierta || undefined}>
              <button
                type="button"
                className={v.etapaBoton}
                aria-expanded={abierta}
                onClick={() => {
                  setEscogida(null);
                  onEtapa(e.id);
                }}
              >
                <span className={v.etapaNombre}>{e.nombre}</span>
                <span className={v.etapaLema}>{e.lema}</span>
              </button>
              {abierta && (
                <div className={v.etapaDentro}>
                  <p>{e.texto}</p>
                  <ul aria-label={tr('Sus espacios')}>
                    {suyas.map((z) => (
                      <li key={z.id}>
                        <button type="button" aria-pressed={z.id === zonaId} onClick={() => setEscogida(z.id)}>
                          {z.nombre}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
