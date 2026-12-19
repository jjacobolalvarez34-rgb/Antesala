'use client';

import { ArrowDown, Box, Home, Map as MapIcon, MousePointerClick, Pointer } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';

import type { Reforma } from '@/lib/reforma-types';

import { AntesDespues } from './AntesDespues';
import { IntroReforma } from './IntroReforma';
import { PanelAmbiente } from './PanelAmbiente';
import { Plano2D } from './Plano2D';
import s from './reforma.module.css';

const Maqueta3D = dynamic(() => import('./Maqueta3D'), {
  ssr: false,
  loading: () => <div className={s.cargando}>Levantando el plano…</div>,
});

const hayWebGL = () => {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
};

/**
 * La demo de una reforma (2026-12-19, docs/ZAVALIA.md): arriba el nombre; en el centro la maqueta
 * que se levanta del plano (o el plano 2D si no hay WebGL); cada ambiente con fotos abre su panel con
 * el antes y después primero; abajo la sección "Antes y después" y el botón de WhatsApp.
 */
export function ReformaView({ reforma }: { reforma: Reforma }) {
  const { plano, fotos, pares } = reforma;
  const conFotos = useMemo(() => new Set([...fotos.map((f) => f.ambiente), ...pares.map((p) => p.ambiente)]), [fotos, pares]);

  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [movil, setMovil] = useState(false);
  const [tactil, setTactil] = useState(false);
  const [modo, setModo] = useState<'3d' | 'plano'>('3d');
  const [activo, setActivo] = useState<string | null>(null);
  const [enfocado, setEnfocado] = useState<string | null>(null);
  const [vista, setVista] = useState(0);
  const [listo, setListo] = useState(false);
  const [tocado, setTocado] = useState(false);
  // la introducción se va cuando pasó su tiempo y la maqueta ya dibuja (o no hay 3D); saltarla la quita ya
  const [introTiempo, setIntroTiempo] = useState(true);
  const [saltada, setSaltada] = useState(false);
  const [preparada, setPreparada] = useState(false);
  const intro = !saltada && (introTiempo || (webgl !== false && !preparada));
  const finTiempo = useCallback(() => setIntroTiempo(false), []);
  const saltar = useCallback(() => setSaltada(true), []);

  useEffect(() => {
    // se decide en el cliente: el servidor no sabe si hay WebGL ni el ancho de la pantalla
    const mq = window.matchMedia('(max-width: 760px)');
    const f = () => {
      setMovil(mq.matches);
      // la ayuda depende del dedo o el mouse, no del ancho (una tablet ancha también se toca)
      setTactil(window.matchMedia('(hover: none)').matches);
    };
    f();
    mq.addEventListener('change', f);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- una sola vez, al montar
    setWebgl(hayWebGL());
    return () => mq.removeEventListener('change', f);
  }, []);

  const onToque = useCallback(
    (id: string) => {
      setTocado(true);
      if (conFotos.has(id)) {
        setActivo(id);
        setEnfocado(id);
      } else {
        setEnfocado(null);
        setActivo((a) => (a === id ? null : id));
      }
    },
    [conFotos],
  );
  const cerrar = useCallback(() => {
    setEnfocado(null);
    setActivo(null);
  }, []);

  const amb = enfocado ? (plano.ambientes.find((a) => a.id === enfocado) ?? null) : null;
  const fotosAmb = amb ? fotos.filter((f) => f.ambiente === amb.id) : [];
  const paresAmb = amb ? pares.filter((p) => p.ambiente === amb.id) : [];

  return (
    <main className={s.root}>
      <section
        className={s.escena}
        data-panel={(amb && !movil) || undefined}
        data-hoja={(amb && movil) || undefined}
        // hasta el primer toque, los ambientes con fotos laten para decir que se pueden abrir
        data-invita={!tocado || undefined}
        aria-label="La casa"
      >
        <header className={s.cabecera}>
          <h1>{reforma.titulo}</h1>
          <p>
            {reforma.subtitulo.split(' · ').map((t, i) => (
              <span key={t}>
                {i > 0 && <i> · </i>}
                {t}
              </span>
            ))}
          </p>
        </header>

        {/* desde el servidor: mientras baja el JavaScript, el mismo aviso que muestra la carga de la maqueta */}
        {webgl === null && <div className={s.cargando}>Levantando el plano…</div>}
        {webgl === true && (
          <Maqueta3D
            plano={plano}
            conFotos={conFotos}
            activo={activo}
            enfocado={enfocado}
            modo={modo}
            vista={vista}
            movil={movil}
            onToque={onToque}
            onListo={() => setListo(true)}
            arrancar={!intro}
            onPreparada={() => setPreparada(true)}
          />
        )}
        {webgl === false && (
          <div className={s.plano2dCaja}>
            <Plano2D plano={plano} conFotos={conFotos} activo={activo} onToque={onToque} vertical={movil} />
          </div>
        )}

        <div className={s.controles} data-listo={listo || webgl === false || undefined}>
          <button
            type="button"
            className={s.boton}
            onClick={() => {
              cerrar();
              setVista((v) => v + 1);
            }}
          >
            <Home className="size-4" strokeWidth={1.5} aria-hidden />
            Ver toda la casa
          </button>
          {webgl && (
            <div className={s.segmento} role="group" aria-label="Vista">
              <button type="button" aria-pressed={modo === 'plano'} onClick={() => setModo('plano')}>
                <MapIcon className="size-4" strokeWidth={1.5} aria-hidden />
                Plano
              </button>
              <button type="button" aria-pressed={modo === '3d'} onClick={() => setModo('3d')}>
                <Box className="size-4" strokeWidth={1.5} aria-hidden />
                3D
              </button>
            </div>
          )}
        </div>

        <p className={s.pista} data-ver={(listo || webgl === false) && !tocado ? '' : undefined}>
          {movil || tactil ? (
            <Pointer className={s.pistaIcono} strokeWidth={1.6} aria-hidden />
          ) : (
            <MousePointerClick className={s.pistaIcono} strokeWidth={1.6} aria-hidden />
          )}
          {movil || tactil ? 'Toque un ambiente para verlo por dentro' : 'Haga clic en un ambiente para verlo por dentro'}
        </p>

        <a href="#antes-y-despues" className={s.bajar}>
          Antes y después
          <ArrowDown className="size-3.5" strokeWidth={1.5} aria-hidden />
        </a>

        <IntroReforma titulo={reforma.titulo} subtitulo={reforma.subtitulo} fuera={!intro} onTiempo={finTiempo} onSaltar={saltar} />

        <PanelAmbiente ambiente={amb} fotos={fotosAmb} pares={paresAmb} onCerrar={cerrar} movil={movil} />
      </section>

      <section id="antes-y-despues" className={s.seccion} aria-labelledby="ad-titulo">
        <h2 id="ad-titulo">Antes y después</h2>
        <p className={s.seccionSub}>Deslice la línea para comparar.</p>
        <div className={s.rejilla}>
          {pares.map((p) => (
            <AntesDespues key={p.id} antes={p.antes} despues={p.despues} titulo={p.titulo} />
          ))}
        </div>
      </section>

      <footer className={s.pie}>
        <p>Fotos reales de la obra · Medidas aproximadas, según el plano</p>
        <p className={s.firma}>
          Visita hecha con <Link href="/">Antesala</Link>
        </p>
      </footer>

      <a className={s.whatsapp} href={reforma.whatsappUrl} target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3Z" />
        </svg>
        Quiero reformar mi casa
      </a>
    </main>
  );
}
