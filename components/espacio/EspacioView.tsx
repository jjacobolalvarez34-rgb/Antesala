'use client';

import { ArrowLeft, ArrowRight, HeartHandshake, Home, MessageCircle } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { AntesalaSymbol } from '@/components/brand/AntesalaLogo';
import { VolverAntesala } from '@/components/brand/VolverAntesala';
import { useT } from '@/components/i18n/Lang';
import { LangSwitch } from '@/components/i18n/LangSwitch';
import { PanelAmbiente } from '@/components/reforma/PanelAmbiente';
import r from '@/components/reforma/reforma.module.css';
import { primeraVez, track } from '@/lib/analytics';
import type { Espacio, EtapaEspacio, MediosZona as MediosZonaTipo, ZonaEspacio } from '@/lib/espacios';
import { routes } from '@/lib/routes';

import { Agendar, enlaceWhatsApp, mensaje } from './Agendar';
import c from './espacio.module.css';
import { DiaInmersivo } from './DiaInmersivo';
import { EtapasPuerta } from './EtapasPuerta';
import { MediosZona } from './MediosZona';
import { nivel } from './niveles';
import { PlanoDibujo } from './PlanoDibujo';
import { Simbolo } from './Simbolo';
import v from './visita.module.css';

const Maqueta3D = dynamic(() => import('@/components/reforma/Maqueta3D'), {
  ssr: false,
  loading: () => <Cargando />,
});

function Cargando() {
  const tr = useT();
  return <div className={r.cargando}>{tr('Cargando la maqueta…')}</div>;
}

const hayWebGL = () => {
  try {
    const cv = document.createElement('canvas');
    return Boolean(cv.getContext('webgl2') ?? cv.getContext('webgl'));
  } catch {
    return false;
  }
};

const ir = (id: string, suave = true) => document.getElementById(id)?.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });

/**
 * La página de un lugar de /e (2026-12-20, docs/COLEGIO.md y docs/INVESTIGACION-COLEGIOS.md): la página
 * que el colegio le manda por WhatsApp a cada familia que pregunta. Tiene dos partes (2026-12-24): de noche se
 * recorre (la puerta que se abre, un día adentro, la maqueta y las etapas) y al final se sale a la luz (agendar
 * con los pasos de la admisión, voces de ejemplo y preguntas). Todo el texto sale de lugar.json (regla 1).
 */
export function EspacioView({ espacio }: { espacio: Espacio }) {
  const { plano, zonas, etapas, textos } = espacio;
  const tr = useT();
  const tocables = useMemo(() => new Set(zonas.map((z) => z.id)), [zonas]);
  const escena = useRef<HTMLElement>(null);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [movil, setMovil] = useState(false);
  const [tactil, setTactil] = useState(false);
  const [etapa, setEtapa] = useState<string | null>(null);
  const [zonaId, setZonaId] = useState<string | null>(null);
  const [vista, setVista] = useState(0);
  // la maqueta se monta cuando el recorrido se acerca y se levanta cuando se ve
  const [montar, setMontar] = useState(false);
  const [arrancar, setArrancar] = useState(false);
  const [listo, setListo] = useState(false);
  const [tocado, setTocado] = useState(false);
  const [enEscena, setEnEscena] = useState(false);
  const [barra, setBarra] = useState(false);
  // sobre la portada la barra de arriba es transparente; al bajar se vuelve sólida
  const [solida, setSolida] = useState(false);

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
    // enlace directo a una zona: /e/colegio-demo?zona=biblioteca
    const z = new URLSearchParams(window.location.search).get('zona');
    if (z && zonas.some((x) => x.id === z))
      requestAnimationFrame(() => {
        setZonaId(z);
        setTocado(true);
        setMontar(true);
        ir('recorrido', false);
      });
    return () => mq.removeEventListener('change', f);
  }, [zonas]);

  // montar cerca, levantar a la vista; la barra de abajo (celular) se esconde en el recorrido y en agendar
  useEffect(() => {
    const el = escena.current;
    const agendar = document.getElementById('agendar');
    const portada = document.getElementById('portada');
    if (!el || !agendar || !portada) return;
    const cerca = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setMontar(true), { rootMargin: '120% 0px' });
    const visible = new IntersectionObserver(
      (es) => {
        const si = es.some((e) => e.isIntersecting);
        setEnEscena(si);
        if (si) setArrancar(true);
      },
      { threshold: 0.35 },
    );
    let enAgendar = false;
    let enPortada = true;
    const pintar = () => setBarra(!enAgendar && !enPortada);
    const ag = new IntersectionObserver((es) => {
      enAgendar = es.some((e) => e.isIntersecting);
      pintar();
    });
    const po = new IntersectionObserver((es) => {
      enPortada = es.some((e) => e.isIntersecting);
      pintar();
    });
    const alBajar = () => setSolida(window.scrollY > 80);
    alBajar();
    window.addEventListener('scroll', alBajar, { passive: true });
    cerca.observe(el);
    visible.observe(el);
    ag.observe(agendar);
    po.observe(portada);
    return () => {
      window.removeEventListener('scroll', alBajar);
      [cerca, visible, ag, po].forEach((o) => o.disconnect());
    };
  }, []);

  // la zona abierta queda en el enlace, para compartirla
  const primera = useRef(true);
  useEffect(() => {
    if (primera.current) {
      primera.current = false;
      return;
    }
    const u = new URL(window.location.href);
    if (zonaId) u.searchParams.set('zona', zonaId);
    else u.searchParams.delete('zona');
    window.history.replaceState(null, '', u);
  }, [zonaId]);

  // lo que cuenta el panel del rector (docs/ANALITICA.md): la visita y cada zona que se abre
  useEffect(() => {
    if (primeraVez(espacio.slug, 'visita')) track('visita');
  }, [espacio.slug]);
  useEffect(() => {
    if (zonaId) track('unidad', { unidad: zonaId });
  }, [zonaId]);

  // el botón de la zona abierta queda a la vista en la fila; se mueve solo la fila, no la página
  const fila = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = fila.current;
    if (!el) return;
    // el observador avisa al empezar y cada vez que la fila cambia de ancho (el panel que se abre)
    const ro = new ResizeObserver(() => {
      const b = el.querySelector<HTMLElement>(zonaId ? '[aria-pressed="true"]' : '[data-todo]');
      if (!b) return;
      const [ce, cb] = [el.getBoundingClientRect(), b.getBoundingClientRect()];
      el.scrollBy({ left: cb.left + cb.width / 2 - ce.left - ce.width / 2, behavior: 'smooth' });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [zonaId]);

  const abrirZona = useCallback((id: string, bajar = false) => {
    setTocado(true);
    setZonaId(id);
    setMontar(true);
    if (bajar) ir('recorrido');
  }, []);
  const cerrar = useCallback(() => setZonaId(null), []);
  const onToque = useCallback((id: string) => abrirZona(id), [abrirZona]);

  const zona = zonaId ? (zonas.find((z) => z.id === zonaId) ?? null) : null;
  const etapaSel = etapas.find((e) => e.id === etapa) ?? null;
  // las de la etapa y, si están dentro de un edificio, también el edificio
  const deEtapa = useMemo(() => new Set(zonas.flatMap((z) => (etapaSel?.zonas.includes(z.id) ? [z.id, z.padre ?? z.id] : []))), [etapaSel, zonas]);
  const { visibles } = nivel(zonas, zonaId);
  // la cámara solo puede acercarse cuando la maqueta ya se levantó
  const enfocado = listo ? zonaId : null;
  const whatsappDirecto = enlaceWhatsApp(espacio.whatsapp, mensaje(espacio.mensajes.visita, { colegio: espacio.nombre, etapa: etapaSel?.nombre }));

  const pasar = (d: number) => {
    const i = visibles.findIndex((z) => z.id === zonaId);
    const z = visibles[(i + d + visibles.length) % visibles.length];
    if (z) abrirZona(z.id);
  };

  return (
    <div className={c.root}>
      {/* div y no p: el selector de idioma es un div y no puede ir dentro de un párrafo */}
      <div className={c.aviso}>
        <VolverAntesala className={c.avisoVolver} srLabel={tr(': volver a la página de Antesala')} />
        <span className={c.avisoTexto}>{espacio.aviso}</span>
        <LangSwitch className={c.avisoIdioma} />
      </div>

      <header className={v.barra} data-solida={solida || undefined}>
        <a href="#portada" className={c.marca}>
          <Simbolo logo={espacio.logo} />
          {espacio.nombre}
        </a>
        <nav className={v.barraNav} aria-label={tr('Secciones')}>
          <a href="#recorrido" className={v.barraEnlace}>
            {tr('Ver el recorrido')}
          </a>
          <a href="#agendar" className={v.barraBoton}>
            {tr('Agendar visita')}
          </a>
        </nav>
      </header>

      <main>
        {/* la página empieza adentro: el día del hijo a pantalla completa (regla 10) */}
        <DiaInmersivo espacio={espacio} etapa={etapa} onEtapa={setEtapa} onUbicar={(id) => abrirZona(id, true)} webgl={webgl} />

        {/* el recorrido: la maqueta que se levanta, con las zonas tocables */}
        <section
          id="recorrido"
          ref={escena}
          className={`${r.escena} ${c.escena}`}
          data-panel={(zona && !movil) || undefined}
          data-escenario={zona && !movil && espacio.medios[zona.id] ? '' : undefined}
          data-hoja={(zona && movil) || undefined}
          data-invita={!tocado || undefined}
          aria-label={textos.recorrido}
        >
          <header className={`${r.cabecera} ${v.escenaCab}`} data-oculta={Boolean(zona) || undefined}>
            <h2 className={v.titulo}>{textos.ubiquese}</h2>
            <p>
              <span>{etapaSel ? tr('Los espacios de {x} tienen un punto', { x: etapaSel.nombre }) : tr(movil || tactil ? 'Toque una zona para verla por dentro' : 'Haga clic en una zona para verla por dentro')}</span>
            </p>
          </header>

          {webgl === null && <div className={r.cargando}>{textos.cargando}</div>}
          {webgl === true && montar && (
            <Maqueta3D
              plano={plano}
              zonas={zonas}
              conFotos={tocables}
              activo={enfocado}
              enfocado={enfocado}
              modo="3d"
              vista={vista}
              movil={movil}
              arrancar={arrancar}
              icono={false}
              onToque={onToque}
              onListo={() => setListo(true)}
            />
          )}
          {webgl === false && (
            <div className={`${r.plano2dCaja} ${v.planoCaja}`}>
              <PlanoDibujo plano={plano} zonas={zonas} titulo={textos.planta} tono="noche" activa={zonaId} onZona={(id) => abrirZona(id)} />
            </div>
          )}

          {/* las zonas también en fila, abajo: se alcanzan aunque un nombre quede tapado en la maqueta */}
          <div ref={fila} className={c.zonas} data-listo={listo || webgl === false || undefined}>
            <button
              type="button"
              className={c.zona}
              data-todo
              onClick={() => {
                cerrar();
                setVista((v) => v + 1);
              }}
            >
              <Home className="size-4" strokeWidth={1.5} aria-hidden />
              {tr('Todo')}
            </button>
            {visibles.map((z) => (
              <button key={z.id} type="button" className={c.zona} aria-pressed={zonaId === z.id} data-etapa={deEtapa.has(z.id) || undefined} onClick={() => abrirZona(z.id)}>
                {z.nombre}
              </button>
            ))}
          </div>

          {/* computador: con una zona abierta, su 360° ocupa el escenario y la planta chica dice dónde queda */}
          {zona && !movil && espacio.medios[zona.id] && (
            <div className={c.escenario} key={zona.id}>
              <MediosZona medios={espacio.medios[zona.id]} nombre={zona.nombre} grande />
              <div className={c.ubicacion}>
                <PlanoDibujo plano={plano} zonas={zonas} titulo={textos.planta} tono="noche" activa={zona.id} onZona={(id) => abrirZona(id)} />
              </div>
            </div>
          )}

          <PanelAmbiente ambiente={zona ? { id: zona.id, nombre: zona.nombre, puntos: [] } : null} fotos={[]} pares={[]} onCerrar={cerrar} movil={movil}>
            {zona && <FichaZona key={zona.id} zona={zona} medios={movil ? espacio.medios[zona.id] : undefined} etapa={etapaSel} haceParte={textos.etapaHaceParte} onPasar={pasar} />}
          </PanelAmbiente>
        </section>

        <EtapasPuerta espacio={espacio} etapa={etapa} onEtapa={setEtapa} onZona={(id) => abrirZona(id, true)} />

        {/* la salida a la luz: desde aquí la página es clara */}
        <div className={v.luz}>
          <section id="agendar" className={v.agendar} aria-labelledby="t-agendar">
            <div>
              <h2 id="t-agendar" className={v.titulo}>
                {tr('Agende su visita')}
              </h2>
              <p className={v.entrada}>{textos.agendarEntrada}</p>
              <ol className={v.pasos} aria-label={textos.admisionTitulo}>
                {espacio.admision.map((p) => (
                  <li key={p.titulo}>
                    <h3>{p.titulo}</h3>
                    <p>{p.texto}</p>
                  </li>
                ))}
              </ol>
            </div>
            <Agendar espacio={espacio} etapa={etapa} onEtapa={setEtapa} />
          </section>

          {espacio.voces.length > 0 && (
            <section className={v.bloque} aria-labelledby="t-voces">
              <header>
                <h2 id="t-voces" className={v.tituloChico}>
                  {textos.vocesTitulo}
                </h2>
                <p className={v.entrada}>{textos.vocesEntrada}</p>
              </header>
              <div className={v.voces}>
                {espacio.voces.map((x) => (
                  <figure key={x.quien}>
                    <blockquote>{x.texto}</blockquote>
                    <figcaption>
                      {x.quien} ({tr('ejemplo')})
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}

          {espacio.preguntas.length > 0 && (
            <section className={v.bloque} aria-labelledby="t-preguntas">
              <h2 id="t-preguntas" className={v.tituloChico}>
                {textos.preguntasTitulo}
              </h2>
              <div className={v.preguntas}>
                {espacio.preguntas.map((q) => (
                  <details key={q.p}>
                    <summary>{q.p}</summary>
                    <p>{q.r}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <footer className={v.pie}>
        <div>
          <p className={c.marca}>
            <Simbolo logo={espacio.logo} />
            {espacio.nombre}
          </p>
          <p>
            {espacio.ciudad}. {espacio.aviso}. {espacio.voces.length > 0 ? tr('Los espacios, textos y voces son ilustrativos.') : tr('Los espacios y los textos son ilustrativos.')}
          </p>
        </div>
        <div className={v.pieEnlaces}>
          {espacio.panelEjemplo && <Link href={routes.panelLugar(espacio.slug)}>{textos.panel}</Link>}
          <Link href="/">
            <AntesalaSymbol tone="tinta" className="size-5" />
            {tr('Página hecha con Antesala')}
          </Link>
        </div>
      </footer>

      {/* celular: agendar siempre a mano (fuera de la portada, del recorrido y de agendar) */}
      <div className={c.fija} data-ver={(barra && !enEscena) || undefined}>
        <a href="#agendar" className={c.botonOscuro}>
          {tr('Agendar visita')}
        </a>
        <a href={whatsappDirecto} className={c.fijaWa} target="_blank" rel="noopener noreferrer" onClick={() => track('whatsapp')} aria-label={tr('Escribir por WhatsApp')}>
          <MessageCircle className="size-5" strokeWidth={1.6} aria-hidden />
        </a>
      </div>
    </div>
  );
}

/** El panel de una zona: qué se hace ahí y cómo cuidan a los niños, con agendar al final. */
function FichaZona({
  zona,
  medios,
  etapa,
  haceParte,
  onPasar,
}: {
  zona: ZonaEspacio;
  medios: MediosZonaTipo | undefined;
  etapa: EtapaEspacio | null;
  /** con {x}: el nombre de la etapa */
  haceParte: string;
  onPasar: (d: number) => void;
}) {
  const tr = useT();
  return (
    <div className={c.zonaFicha}>
      <p className={c.zonaResumen}>{zona.resumen}</p>
      <MediosZona medios={medios} nombre={zona.nombre} />
      <p>{zona.texto}</p>
      {zona.cuidado && (
        <div className={c.cuidado}>
          <HeartHandshake className="size-5 flex-none" strokeWidth={1.4} aria-hidden />
          <p>{zona.cuidado}</p>
        </div>
      )}
      {etapa?.zonas.includes(zona.id) && <p className={c.zonaEtapa}>{haceParte.replace('{x}', etapa.nombre)}</p>}
      <a href="#agendar" className={c.botonClaro}>
        {tr('Agendar visita')}
      </a>
      <div className={c.zonaPasar}>
        <button type="button" onClick={() => onPasar(-1)}>
          <ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden />
          {tr('Anterior')}
        </button>
        <button type="button" onClick={() => onPasar(1)}>
          {tr('Siguiente')}
          <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden />
        </button>
      </div>
    </div>
  );
}
