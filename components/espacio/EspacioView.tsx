'use client';

import { Home, MousePointerClick, Pointer } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { PanelAmbiente } from '@/components/reforma/PanelAmbiente';
import s from '@/components/reforma/reforma.module.css';
import type { Espacio } from '@/lib/espacios';

const Maqueta3D = dynamic(() => import('@/components/reforma/Maqueta3D'), {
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
 * Un lugar de /e (2026-12-20, docs/COLEGIO.md, paso 3): la maqueta de Zavalía con las zonas del lugar.
 * Tocar una zona la deja sola en 3D y abre su panel. La portada, los paneles con fotos y «Un día en
 * el colegio» llegan en los pasos 5 a 7.
 */
export function EspacioView({ espacio }: { espacio: Espacio }) {
  const { plano, zonas } = espacio;
  const tocables = useMemo(() => new Set(zonas.map((z) => z.id)), [zonas]);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [movil, setMovil] = useState(false);
  const [tactil, setTactil] = useState(false);
  const [enfocado, setEnfocado] = useState<string | null>(null);
  const [vista, setVista] = useState(0);
  const [listo, setListo] = useState(false);
  const [tocado, setTocado] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const f = () => {
      setMovil(mq.matches);
      setTactil(window.matchMedia('(hover: none)').matches);
    };
    f();
    mq.addEventListener('change', f);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- una sola vez, al montar
    setWebgl(hayWebGL());
    return () => mq.removeEventListener('change', f);
  }, []);

  const onToque = useCallback((id: string) => {
    setTocado(true);
    setEnfocado(id);
  }, []);
  const cerrar = useCallback(() => setEnfocado(null), []);
  const zona = enfocado ? (zonas.find((z) => z.id === enfocado) ?? null) : null;

  return (
    <main className={s.root}>
      <section className={s.escena} data-panel={(zona && !movil) || undefined} data-hoja={(zona && movil) || undefined} data-invita={!tocado || undefined} aria-label={espacio.nombre}>
        <header className={s.cabecera}>
          <h1>{espacio.nombre}</h1>
          <p>
            <span>{espacio.aviso}</span>
          </p>
        </header>

        {webgl === null && <div className={s.cargando}>Levantando el plano…</div>}
        {webgl === true && (
          <Maqueta3D
            plano={plano}
            zonas={zonas}
            conFotos={tocables}
            activo={enfocado}
            enfocado={enfocado}
            modo="3d"
            vista={vista}
            movil={movil}
            onToque={onToque}
            onListo={() => setListo(true)}
          />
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
            Ver todo el colegio
          </button>
        </div>

        <p className={s.pista} data-ver={listo && !tocado ? '' : undefined}>
          {movil || tactil ? <Pointer className={s.pistaIcono} strokeWidth={1.6} aria-hidden /> : <MousePointerClick className={s.pistaIcono} strokeWidth={1.6} aria-hidden />}
          {movil || tactil ? 'Toque una zona para verla por dentro' : 'Haga clic en una zona para verla por dentro'}
        </p>

        <PanelAmbiente ambiente={zona ? { id: zona.id, nombre: zona.nombre, puntos: [] } : null} fotos={[]} pares={[]} onCerrar={cerrar} movil={movil}>
          {zona && (
            <div style={{ aspectRatio: '4 / 3', display: 'grid', placeItems: 'center', background: '#1b2848', color: '#F1EEE7', borderRadius: 4, fontStyle: 'italic' }}>
              {zona.nombre}
            </div>
          )}
        </PanelAmbiente>
      </section>
    </main>
  );
}
