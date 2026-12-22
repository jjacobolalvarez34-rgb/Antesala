'use client';

import { ArrowLeft, ArrowRight, HeartHandshake, Home, MapPin, MessageCircle, MousePointerClick, Pointer } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { AntesalaSymbol } from '@/components/brand/AntesalaLogo';
import { useT } from '@/components/i18n/Lang';
import { LangSwitch } from '@/components/i18n/LangSwitch';
import { PanelAmbiente } from '@/components/reforma/PanelAmbiente';
import r from '@/components/reforma/reforma.module.css';
import type { Espacio, EtapaEspacio, MediosZona as MediosZonaTipo, ZonaEspacio } from '@/lib/espacios';

import { Agendar, enlaceWhatsApp, mensaje } from './Agendar';
import c from './espacio.module.css';
import { MediosZona } from './MediosZona';
import { PlanoDibujo } from './PlanoDibujo';

const Maqueta3D = dynamic(() => import('@/components/reforma/Maqueta3D'), {
  ssr: false,
  loading: () => <Cargando />,
});

function Cargando() {
  const tr = useT();
  return <div className={r.cargando}>{tr('Levantando el colegio…')}</div>;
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
 * que el colegio le manda por WhatsApp a cada familia que pregunta. En orden: portada con la planta,
 * «Escoja la etapa», el recorrido en 3D por zonas, un día en el colegio, voces (de ejemplo), admisión en
 * tres pasos, agendar la visita y preguntas. Todo el texto sale de lugar.json (regla 1).
 */
export function EspacioView({ espacio }: { espacio: Espacio }) {
  const { plano, zonas, etapas } = espacio;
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
    cerca.observe(el);
    visible.observe(el);
    ag.observe(agendar);
    po.observe(portada);
    return () => [cerca, visible, ag, po].forEach((o) => o.disconnect());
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
  const deEtapa = useMemo(() => new Set(etapaSel?.zonas ?? []), [etapaSel]);
  // la cámara solo puede acercarse cuando la maqueta ya se levantó
  const enfocado = listo ? zonaId : null;
  const whatsappDirecto = enlaceWhatsApp(espacio.whatsapp, mensaje(espacio.mensajes.visita, { colegio: espacio.nombre, etapa: etapaSel?.nombre }));

  const pasar = (d: number) => {
    const i = zonas.findIndex((z) => z.id === zonaId);
    const z = zonas[(i + d + zonas.length) % zonas.length];
    if (z) abrirZona(z.id);
  };

  return (
    <div className={c.root}>
      {/* div y no p: el selector de idioma es un div y no puede ir dentro de un párrafo */}
      <div className={c.aviso}>
        <span>{espacio.aviso}</span>
        <Link href="/">{tr('Conozca Antesala')}</Link>
        <LangSwitch />
      </div>

      <header className={c.barra}>
        <a href="#portada" className={c.marca}>
          {espacio.nombre}
        </a>
        <nav className={c.barraNav} aria-label={tr('Secciones')}>
          <a href="#recorrido" className={c.barraEnlace}>
            {tr('Ver el recorrido')}
          </a>
          <a href="#agendar" className={c.barraBoton}>
            {tr('Agendar visita')}
          </a>
        </nav>
      </header>

      <main>
        {/* portada: el título y la planta dibujada; tocar un nombre lleva a esa zona en 3D */}
        <section id="portada" className={c.portada}>
          <div className={c.portadaTexto}>
            <p className={c.portadaLugar}>
              {espacio.nombre} · {espacio.ciudad}
            </p>
            <h1 className={c.portadaTitulo}>{espacio.titulo}</h1>
            <p className={c.portadaSub}>{espacio.subtitulo}</p>
            <div className={c.portadaAcciones}>
              <a href="#recorrido" className={c.botonOscuro}>
                {tr('Ver el recorrido')}
              </a>
              <a href="#agendar" className={c.enlaceOscuro}>
                {tr('Agendar visita')}
              </a>
            </div>
          </div>
          <figure className={c.portadaPlano}>
            <PlanoDibujo plano={plano} zonas={zonas} onZona={(id) => abrirZona(id, true)} />
            <figcaption>{tr('Planta del colegio. Toque un espacio para verlo en 3D.')}</figcaption>
          </figure>
        </section>

        {/* la etapa del hijo: sus espacios y su salón */}
        <section className={c.seccion} aria-labelledby="t-etapa">
          <h2 id="t-etapa" className={c.titulo}>
            {tr('Escoja la etapa de su hijo')}
          </h2>
          <p className={c.entrada}>{tr('Le mostramos los espacios donde pasará el día.')}</p>
          <div className={c.etapas} role="group" aria-label={tr('Etapas')}>
            {etapas.map((e) => (
              <button key={e.id} type="button" className={c.etapa} aria-pressed={etapa === e.id} onClick={() => setEtapa(e.id)}>
                <span className={c.etapaNombre}>{e.nombre}</span>
                <span className={c.etapaLema}>{e.lema}</span>
              </button>
            ))}
          </div>
          {etapaSel ? <FichaEtapa etapa={etapaSel} zonas={zonas} onZona={(id) => abrirZona(id, true)} /> : <p className={c.etapaVacia}>{tr('Toque una etapa para ver sus espacios.')}</p>}
        </section>

        {/* el recorrido: la maqueta que se levanta, con las zonas tocables */}
        <section
          id="recorrido"
          ref={escena}
          className={`${r.escena} ${c.escena}`}
          data-panel={(zona && !movil) || undefined}
          data-hoja={(zona && movil) || undefined}
          data-invita={!tocado || undefined}
          aria-label={tr('Recorrido por el colegio')}
        >
          <header className={r.cabecera}>
            <h2 className={c.escenaTitulo}>{tr('Recorra el colegio')}</h2>
            <p>
              <span>{etapaSel ? tr('Los espacios de {x} tienen un punto', { x: etapaSel.nombre }) : tr('Toque una zona para verla por dentro')}</span>
            </p>
          </header>

          {webgl === null && <div className={r.cargando}>{tr('Levantando el colegio…')}</div>}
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
            <div className={r.plano2dCaja}>
              <PlanoDibujo plano={plano} zonas={zonas} tono="noche" activa={zonaId} onZona={(id) => abrirZona(id)} />
            </div>
          )}

          <p className={r.pista} data-ver={(listo || webgl === false) && !tocado ? '' : undefined}>
            {movil || tactil ? <Pointer className={r.pistaIcono} strokeWidth={1.6} aria-hidden /> : <MousePointerClick className={r.pistaIcono} strokeWidth={1.6} aria-hidden />}
            {tr(movil || tactil ? 'Toque una zona para verla por dentro' : 'Haga clic en una zona para verla por dentro')}
          </p>

          {/* las zonas también en fila, abajo: se alcanzan aunque un nombre quede tapado en la maqueta */}
          <div className={c.zonas} data-listo={listo || webgl === false || undefined}>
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
            {zonas.map((z) => (
              <button key={z.id} type="button" className={c.zona} aria-pressed={zonaId === z.id} data-etapa={deEtapa.has(z.id) || undefined} onClick={() => abrirZona(z.id)}>
                {z.nombre}
              </button>
            ))}
          </div>

          <PanelAmbiente ambiente={zona ? { id: zona.id, nombre: zona.nombre, puntos: [] } : null} fotos={[]} pares={[]} onCerrar={cerrar} movil={movil}>
            {zona && <FichaZona key={zona.id} zona={zona} medios={espacio.medios[zona.id]} etapa={etapaSel} onPasar={pasar} />}
          </PanelAmbiente>
        </section>

        <Dia espacio={espacio} etapa={etapaSel} onZona={(id) => abrirZona(id, true)} />

        {espacio.voces.length > 0 && (
          <section className={c.seccion} aria-labelledby="t-voces">
            <h2 id="t-voces" className={c.titulo}>
              {tr('Lo que cuentan las familias')}
            </h2>
            <p className={c.entrada}>{tr('Voces de ejemplo: en la página de cada colegio van las de sus propias familias.')}</p>
            <div className={c.voces}>
              {espacio.voces.map((v) => (
                <figure key={v.quien} className={c.voz}>
                  <blockquote>{v.texto}</blockquote>
                  <figcaption>
                    {v.quien} <span>({tr('ejemplo')})</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className={c.seccion} aria-labelledby="t-admision">
          <h2 id="t-admision" className={c.titulo}>
            {tr('La admisión, en tres pasos')}
          </h2>
          <ol className={c.pasos}>
            {espacio.admision.map((p) => (
              <li key={p.titulo}>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="agendar" className={c.agendarSeccion} aria-labelledby="t-agendar">
          <div className={c.agendarCaja}>
            <div>
              <h2 id="t-agendar" className={c.titulo}>
                {tr('Agende su visita')}
              </h2>
              <p className={c.entrada}>{tr('Escoja la etapa, el día y la franja. Le confirmamos por WhatsApp.')}</p>
            </div>
            <Agendar espacio={espacio} etapa={etapa} onEtapa={setEtapa} />
          </div>
        </section>

        {espacio.preguntas.length > 0 && (
          <section className={c.seccion} aria-labelledby="t-preguntas">
            <h2 id="t-preguntas" className={c.titulo}>
              {tr('Preguntas de las familias')}
            </h2>
            <div className={c.preguntas}>
              {espacio.preguntas.map((q) => (
                <details key={q.p}>
                  <summary>{q.p}</summary>
                  <p>{q.r}</p>
                </details>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className={c.pie}>
        <p className={c.marca}>{espacio.nombre}</p>
        <p>{espacio.ciudad}</p>
        <p className={c.pieAviso}>
          {espacio.aviso}. {tr('Los espacios, textos y voces son ilustrativos.')}
        </p>
        <Link href="/" className={c.pieAntesala}>
          <AntesalaSymbol tone="tinta" className="size-5" />
          {tr('Página hecha con Antesala')}
        </Link>
      </footer>

      {/* celular: agendar siempre a mano (fuera de la portada, del recorrido y de agendar) */}
      <div className={c.fija} data-ver={(barra && !enEscena) || undefined}>
        <a href="#agendar" className={c.botonOscuro}>
          {tr('Agendar visita')}
        </a>
        <a href={whatsappDirecto} className={c.fijaWa} target="_blank" rel="noopener noreferrer" aria-label={tr('Escribir por WhatsApp')}>
          <MessageCircle className="size-5" strokeWidth={1.6} aria-hidden />
        </a>
      </div>
    </div>
  );
}

/** Lo de una etapa: su lema, qué tiene y sus espacios (cada uno lleva a la maqueta). */
function FichaEtapa({ etapa, zonas, onZona }: { etapa: EtapaEspacio; zonas: ZonaEspacio[]; onZona: (id: string) => void }) {
  const tr = useT();
  const suyas = etapa.zonas.flatMap((id) => zonas.filter((z) => z.id === id));
  return (
    <div className={c.ficha} key={etapa.id}>
      <p className={c.fichaTexto}>{etapa.texto}</p>
      <p className={c.fichaSub}>{tr('Sus espacios')}</p>
      <ul className={c.fichaZonas}>
        {suyas.map((z) => (
          <li key={z.id}>
            <button type="button" onClick={() => onZona(z.id)}>
              <span>{z.nombre}</span>
              <small>{z.resumen}</small>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className={c.botonOscuro} onClick={() => onZona(etapa.id)}>
        {tr('Ver su salón en 3D')}
      </button>
    </div>
  );
}

/** El panel de una zona: qué se hace ahí y cómo cuidan a los niños, con agendar al final. */
function FichaZona({
  zona,
  medios,
  etapa,
  onPasar,
}: {
  zona: ZonaEspacio;
  medios: MediosZonaTipo | undefined;
  etapa: EtapaEspacio | null;
  onPasar: (d: number) => void;
}) {
  const tr = useT();
  return (
    <div className={c.zonaFicha}>
      <p className={c.zonaResumen}>{zona.resumen}</p>
      <MediosZona medios={medios} nombre={zona.nombre} />
      <p>{zona.texto}</p>
      <div className={c.cuidado}>
        <HeartHandshake className="size-5 flex-none" strokeWidth={1.4} aria-hidden />
        <p>{zona.cuidado}</p>
      </div>
      {etapa?.zonas.includes(zona.id) && <p className={c.zonaEtapa}>{tr('Hace parte del día en {x}.', { x: etapa.nombre })}</p>}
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

/** «Un día en el colegio»: los momentos del día uno a uno; cada uno lleva a su zona en la maqueta. */
function Dia({ espacio, etapa, onZona }: { espacio: Espacio; etapa: EtapaEspacio | null; onZona: (id: string) => void }) {
  const tr = useT();
  const [i, setI] = useState(0);
  const pasos = espacio.dia;
  const paso = pasos[i];
  if (!paso) return null;
  const zonaId = paso.zona === 'etapa' ? (etapa?.id ?? espacio.etapas[0]?.id) : paso.zona;
  const zona = espacio.zonas.find((z) => z.id === zonaId);
  const foto = zona ? espacio.medios[zona.id]?.foto : undefined;
  return (
    <section className={c.diaSeccion} aria-labelledby="t-dia">
      <div className={c.diaCaja}>
        <h2 id="t-dia" className={c.titulo}>
          {tr('Un día en el colegio')}
        </h2>
        <p className={c.entrada}>{etapa ? tr('Así es un día en {x}.', { x: etapa.nombre }) : tr('De la llegada a la salida.')}</p>
        <ol className={c.diaLinea}>
          {pasos.map((p, k) => (
            <li key={p.titulo}>
              <button type="button" aria-current={k === i ? 'step' : undefined} data-hecho={k < i || undefined} onClick={() => setI(k)}>
                <span className={c.diaPunto} aria-hidden />
                <span className={c.diaMomento}>{p.momento}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className={c.diaPaso} key={i} aria-live="polite" data-foto={foto ? '' : undefined}>
          {foto && zona && (
            // eslint-disable-next-line @next/next/no-img-element -- webp de public/<lugar>, ya del tamaño justo
            <img
              className={c.diaFoto}
              src={foto.chica}
              srcSet={`${foto.chica} 800w, ${foto.src} 1600w`}
              sizes="(max-width: 760px) 100vw, 560px"
              alt={tr('{x} (imagen ilustrativa)', { x: zona.nombre })}
            />
          )}
          <div className={c.diaTexto}>
          <p className={c.diaContador}>
            {tr('{i} de {n}', { i: i + 1, n: pasos.length })} · {paso.momento}
          </p>
          <h3>{paso.titulo}</h3>
          <p>{paso.texto}</p>
          {zona && (
            <button type="button" className={c.diaVer} onClick={() => onZona(zona.id)}>
              <MapPin className="size-4" strokeWidth={1.5} aria-hidden />
              {tr('Ver {x} en 3D', { x: zona.nombre })}
            </button>
          )}
          </div>
        </div>
        <div className={c.diaBotones}>
          <button type="button" className={c.enlaceOscuro} disabled={i === 0} onClick={() => setI(i - 1)}>
            {tr('Anterior')}
          </button>
          {i < pasos.length - 1 ? (
            <button type="button" className={c.botonOscuro} onClick={() => setI(i + 1)}>
              {tr('Siguiente')}
            </button>
          ) : (
            <a href="#agendar" className={c.botonOscuro}>
              {tr('Agendar visita')}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
