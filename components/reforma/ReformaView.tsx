'use client';
/* eslint-disable @next/next/no-img-element -- fotos webp de public/demo, ya del tamaño justo */

import { ArrowDown, Box, Home, Map as MapIcon, MessageCircle, MousePointerClick, Pointer } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { AntesalaSymbol } from '@/components/brand/AntesalaLogo';
import c from '@/components/espacio/espacio.module.css';
import type { Reforma } from '@/lib/reforma-types';

import { AntesDespues } from './AntesDespues';
import { PanelAmbiente } from './PanelAmbiente';
import p from './pagina.module.css';
import { Plano2D } from './Plano2D';
import s from './reforma.module.css';

const Maqueta3D = dynamic(() => import('./Maqueta3D'), {
  ssr: false,
  loading: () => <div className={s.cargando}>Levantando el plano…</div>,
});

const hayWebGL = () => {
  try {
    const cv = document.createElement('canvas');
    return Boolean(cv.getContext('webgl2') ?? cv.getContext('webgl'));
  } catch {
    return false;
  }
};

/** Lo que el visitante puede querer reformar: se suma al mensaje de WhatsApp. */
const QUE = ['Cocina', 'Baños', 'Sala y comedor', 'Habitaciones', 'Toda la casa'];

/**
 * La página de una reforma (2026-12-19, docs/ZAVALIA.md; página completa el 2026-12-20): portada con la
 * mejor foto del después, la maqueta que se levanta del plano (cada ambiente con fotos abre su panel con
 * el antes y después primero), los antes y después, las fotos ambiente por ambiente y «Quiero reformar»
 * con el mensaje armado. Nada inventado: nombres y medidas salen del plano, las fotos son de la obra.
 */
export function ReformaView({ reforma }: { reforma: Reforma }) {
  const { plano, fotos, pares } = reforma;
  const conFotos = useMemo(() => new Set([...fotos.map((f) => f.ambiente), ...pares.map((q) => q.ambiente)]), [fotos, pares]);
  const [tipo, empresa] = reforma.subtitulo.split(' · ');
  const portada = fotos.find((f) => !f.noPortada);
  // los ambientes con fotos, en el orden del plano
  const ambientes = plano.ambientes.filter((a) => a.nombre && conFotos.has(a.id));
  const nombrados = plano.ambientes.filter((a) => a.nombre).length;

  const escena = useRef<HTMLElement>(null);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [movil, setMovil] = useState(false);
  const [tactil, setTactil] = useState(false);
  const [modo, setModo] = useState<'3d' | 'plano'>('3d');
  const [activo, setActivo] = useState<string | null>(null);
  const [enfocado, setEnfocado] = useState<string | null>(null);
  const [vista, setVista] = useState(0);
  const [listo, setListo] = useState(false);
  const [tocado, setTocado] = useState(false);
  // la maqueta se monta cuando la casa se acerca y se levanta cuando se ve
  const [montar, setMontar] = useState(false);
  const [arrancar, setArrancar] = useState(false);
  const [enEscena, setEnEscena] = useState(false);
  const [barra, setBarra] = useState(false);
  const [que, setQue] = useState<string[]>([]);
  const [nombre, setNombre] = useState('');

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

  useEffect(() => {
    const el = escena.current;
    const inicio = document.getElementById('inicio');
    const cierre = document.getElementById('reformar');
    if (!el || !inicio || !cierre) return;
    const cerca = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setMontar(true), { rootMargin: '120% 0px' });
    const visible = new IntersectionObserver(
      (es) => {
        const si = es.some((e) => e.isIntersecting);
        setEnEscena(si);
        if (si) setArrancar(true);
      },
      { threshold: 0.35 },
    );
    let enInicio = true;
    let enCierre = false;
    const pintar = () => setBarra(!enInicio && !enCierre);
    const a = new IntersectionObserver((es) => {
      enInicio = es.some((e) => e.isIntersecting);
      pintar();
    });
    const b = new IntersectionObserver((es) => {
      enCierre = es.some((e) => e.isIntersecting);
      pintar();
    });
    cerca.observe(el);
    visible.observe(el);
    a.observe(inicio);
    b.observe(cierre);
    return () => [cerca, visible, a, b].forEach((o) => o.disconnect());
  }, []);

  const onToque = useCallback(
    (id: string) => {
      setTocado(true);
      if (conFotos.has(id)) {
        setActivo(id);
        setEnfocado(id);
      } else {
        setEnfocado(null);
        setActivo((x) => (x === id ? null : id));
      }
    },
    [conFotos],
  );
  const cerrar = useCallback(() => {
    setEnfocado(null);
    setActivo(null);
  }, []);
  const verEnCasa = (id: string) => {
    setMontar(true);
    onToque(id);
    document.getElementById('casa')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // la cámara solo se acerca cuando la casa ya se levantó
  const foco = listo ? enfocado : null;
  const amb = foco ? (plano.ambientes.find((x) => x.id === foco) ?? null) : null;
  const fotosAmb = amb ? fotos.filter((f) => f.ambiente === amb.id) : [];
  const paresAmb = amb ? pares.filter((q) => q.ambiente === amb.id) : [];

  const texto = [reforma.whatsapp.texto, que.length ? `Me interesa reformar: ${que.join(', ').toLowerCase()}.` : '', nombre.trim() ? `Mi nombre es ${nombre.trim()}.` : '']
    .filter(Boolean)
    .join(' ');
  const whatsapp = `https://wa.me/${reforma.whatsapp.numero}?text=${encodeURIComponent(texto)}`;

  return (
    <div className={`${c.root} ${p.root}`}>
      <header className={c.barra}>
        <a href="#inicio" className={c.marca}>
          {empresa ?? reforma.titulo}
        </a>
        <nav className={c.barraNav} aria-label="Secciones">
          <a href="#casa" className={c.barraEnlace}>
            Recorrer la casa
          </a>
          <a href="#reformar" className={c.barraBoton}>
            Quiero reformar
          </a>
        </nav>
      </header>

      <main>
        {/* portada: la mejor foto del después a todo lo ancho */}
        <section id="inicio" className={p.portada}>
          {portada && <img className={p.portadaFoto} src={portada.src} alt={portada.alt} fetchPriority="high" decoding="async" />}
          <div className={p.portadaTexto}>
            {empresa && <p className={p.portadaEmpresa}>{empresa}</p>}
            <h1 className={p.portadaTitulo}>{reforma.titulo}</h1>
            <p className={p.portadaTipo}>{tipo}</p>
            <div className={p.portadaAcciones}>
              <a href="#casa" className={c.botonClaro}>
                Recorrer la casa
              </a>
              <a href="#antes-y-despues" className={c.enlaceClaro}>
                Ver el antes y después
              </a>
            </div>
            <p className={p.portadaDatos}>
              {nombrados} ambientes en el plano · {pares.length} antes y después · {fotos.length} fotos de la obra
            </p>
          </div>
        </section>

        {/* la casa por dentro: la maqueta que se levanta del plano */}
        <section
          id="casa"
          ref={escena}
          className={s.escena}
          data-panel={(amb && !movil) || undefined}
          data-hoja={(amb && movil) || undefined}
          // hasta el primer toque, los ambientes con fotos laten para decir que se pueden abrir
          data-invita={!tocado || undefined}
          aria-label="La casa por dentro"
        >
          <header className={s.cabecera}>
            <h2 className={c.escenaTitulo}>La casa por dentro</h2>
            <p>
              <span>Los ambientes con cámara tienen fotos</span>
            </p>
          </header>

          {webgl === null && <div className={s.cargando}>Levantando el plano…</div>}
          {webgl === true && montar && (
            <Maqueta3D
              plano={plano}
              conFotos={conFotos}
              activo={listo ? activo : null}
              enfocado={foco}
              modo={modo}
              vista={vista}
              movil={movil}
              onToque={onToque}
              onListo={() => setListo(true)}
              arrancar={arrancar}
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
              Toda la casa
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
            {movil || tactil ? <Pointer className={s.pistaIcono} strokeWidth={1.6} aria-hidden /> : <MousePointerClick className={s.pistaIcono} strokeWidth={1.6} aria-hidden />}
            {movil || tactil ? 'Toque un ambiente para verlo por dentro' : 'Haga clic en un ambiente para verlo por dentro'}
          </p>

          <a href="#antes-y-despues" className={s.bajar}>
            Antes y después
            <ArrowDown className="size-3.5" strokeWidth={1.5} aria-hidden />
          </a>

          <PanelAmbiente ambiente={amb} fotos={fotosAmb} pares={paresAmb} onCerrar={cerrar} movil={movil} />
        </section>

        <section id="antes-y-despues" className={s.seccion} aria-labelledby="ad-titulo">
          <h2 id="ad-titulo">Antes y después</h2>
          <p className={s.seccionSub}>Deslice la línea para comparar. Mismo lugar, antes de la obra y al entregarla.</p>
          <div className={s.rejilla}>
            {pares.map((q) => (
              <AntesDespues key={q.id} antes={q.antes} despues={q.despues} titulo={q.titulo} />
            ))}
          </div>
        </section>

        {/* ambiente por ambiente: las fotos de la obra con la medida del plano */}
        <section className={p.ambientes} aria-labelledby="t-ambientes">
          <h2 id="t-ambientes" className={c.titulo}>
            Ambiente por ambiente
          </h2>
          <p className={c.entrada}>Las fotos de la obra terminada, con la medida de cada ambiente según el plano.</p>
          {ambientes.map((a) => {
            const suyas = fotos.filter((f) => f.ambiente === a.id);
            return (
              <article key={a.id} className={p.ambiente}>
                <header className={p.ambienteCab}>
                  <h3>{a.nombre}</h3>
                  {a.medidas && <p>{a.medidas.replace(' x ', ' × ')} m</p>}
                  <button type="button" className={p.ambienteVer} onClick={() => verEnCasa(a.id)}>
                    Verlo en la casa
                  </button>
                </header>
                <div className={p.ambienteFotos} data-n={Math.min(suyas.length, 3)}>
                  {suyas.map((f) => (
                    <img key={f.id} src={f.src} alt={f.alt} loading="lazy" decoding="async" />
                  ))}
                </div>
              </article>
            );
          })}
        </section>

        {/* el cierre: quiero reformar, con el mensaje armado */}
        <section id="reformar" className={c.agendarSeccion} aria-labelledby="t-reformar">
          <div className={c.agendarCaja}>
            <div>
              <h2 id="t-reformar" className={c.titulo}>
                ¿Quiere reformar su casa?
              </h2>
              <p className={c.entrada}>Cuéntenos qué le gustaría cambiar y le escribimos por WhatsApp.</p>
            </div>
            <form className={c.agendar} onSubmit={(e) => e.preventDefault()}>
              <fieldset className={c.campo}>
                <legend>¿Qué quiere reformar?</legend>
                <div className={c.opciones}>
                  {QUE.map((q) => (
                    <button key={q} type="button" aria-pressed={que.includes(q)} onClick={() => setQue((x) => (x.includes(q) ? x.filter((y) => y !== q) : [...x, q]))}>
                      {q}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className={c.campo}>
                <span className={c.campoNombre}>Su nombre</span>
                <input type="text" name="nombre" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Opcional" />
              </label>
              <div className={c.agendarAcciones}>
                <a className={c.botonClaro} href={whatsapp} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="size-[18px]" strokeWidth={1.6} aria-hidden />
                  Escribir por WhatsApp
                </a>
              </div>
              <p className={c.agendarNota}>El mensaje sale escrito con lo que escogió. Usted lo revisa y lo envía desde su WhatsApp.</p>
            </form>
          </div>
        </section>
      </main>

      <footer className={c.pie}>
        {empresa && <p className={c.marca}>{empresa}</p>}
        <p>
          {reforma.titulo} · {tipo}
        </p>
        <p className={c.pieAviso}>Fotos reales de la obra. Medidas aproximadas, según el plano.</p>
        <Link href="/" className={c.pieAntesala}>
          <AntesalaSymbol tone="tinta" className="size-5" />
          Visita hecha con Antesala
        </Link>
      </footer>

      {/* celular: quiero reformar siempre a mano (fuera de la portada, de la casa y del cierre) */}
      <div className={c.fija} data-ver={(barra && !enEscena) || undefined}>
        <a href="#reformar" className={c.botonOscuro}>
          Quiero reformar mi casa
        </a>
        <a href={reforma.whatsappUrl} className={c.fijaWa} target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp">
          <MessageCircle className="size-5" strokeWidth={1.6} aria-hidden />
        </a>
      </div>
    </div>
  );
}
