'use client';

/* eslint-disable @next/next/no-img-element -- fotos estáticas livianas en public/demo */
import type { Route } from 'next';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';

import { PlanSvg, type PlanSpaceMeta } from '@/components/plan/PlanSvg';
import type { PlanGeometry } from '@/lib/types';

import s from './landing.module.css';
import { useModo } from './modo';
import { PlanoLigero } from './PlanoLigero';
import type { StageApi } from './stage3d';

// el 360° de la escena "Cada espacio" se baja solo al llegar a ella (three.js no va en la carga inicial)
const Visor360 = dynamic(() => import('@/components/salon/MontajeViewer').then((m) => m.MontajeViewer), { ssr: false });

/** Un ejemplo de reserva por tipo de lugar (escena 6): hotel, preventa o salón. */
export interface ReservaEjemplo {
  id: string;
  tab: string;
  kicker: string;
  title: string;
  sub: string;
  rows: [string, string][];
  totalLabel: string;
  total: string;
  cta: string;
  href: string;
  note: string;
}

export interface RecorridoData {
  hotelName: string;
  floors: number;
  hlFloor: number;
  hlUnit: number;
  /** ancho y alto del edificio en metros (cotas del modo ligero) */
  widthM: number;
  heightM: number;
  unitName: string;
  unitHref: Route;
  levelName: string;
  view: string;
  area: string;
  basePrice: string;
  premium: string;
  total: string;
  plan: PlanGeometry;
  planSpaces: PlanSpaceMeta[];
  photos: { key: string; label: string; src: string }[];
  /** un espacio en 360°, al lado de las fotos (Jacobo, 2026-12-09: "demuestra el 360") */
  pano?: { src: string; label: string };
  /** la reserva en cada tipo de lugar (Jacobo, 2026-12-09: "más general, por todos los nichos") */
  reservas: ReservaEjemplo[];
}

const STEPS = [
  {
    t: 'EL LUGAR',
    lead: 'Todo el lugar, de un vistazo.',
    sees: 'El lugar entero, en 3D, con sus zonas comunes.',
    solves: 'Que se entienda el lugar antes de la primera foto.',
  },
  {
    t: 'LA ZONA',
    lead: (d: RecorridoData) => `El ${d.levelName.toLowerCase()} se separa del resto.`,
    sees: 'En qué piso o zona queda y qué hay alrededor.',
    solves: 'La vista y la mejor ubicación se ven, y se pueden vender.',
  },
  {
    t: 'SU ESPACIO EXACTO',
    lead: (d: RecorridoData) => `La ${d.unitName.replace(/^\D+/, '')}, no "una cualquiera".`,
    sees: 'Cuál es el suyo (habitación, domo, apartamento o salón), dónde queda y hacia dónde mira.',
    solves: 'Escoger el espacio exacto puede llevar un valor extra.',
  },
  {
    t: 'EL PLANO',
    lead: 'Metros reales, espacios que se tocan.',
    sees: 'Cómo se conectan los espacios y cuánto mide cada uno.',
    solves: 'Responde "¿el baño está dentro?" antes de que se lo pregunten.',
  },
  {
    t: 'CADA ESPACIO',
    lead: 'Foto o 360°, espacio por espacio.',
    sees: 'El baño, la sala y el balcón, tal como son.',
    solves: 'Menos sorpresas al llegar y menos reclamos.',
  },
  {
    t: 'LA RESERVA',
    lead: 'Reserva, separación o consulta, directo a su canal.',
    sees: 'Lo que eligió, con su precio claro.',
    solves: 'La reserva o la separación entra por su canal, sin comisión de intermediarios.',
  },
];
const RAIL = ['Lugar', 'Zona', 'Elección', 'Plano', 'Espacio', 'Reserva'];

declare global {
  interface Window {
    __antesalaIntroPlaying?: boolean;
  }
}

export function Recorrido({ data, onReserve, onPlanPick }: { data: RecorridoData; onReserve: () => void; onPlanPick: () => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepsRef = useRef<HTMLDivElement>(null);
  const api = useRef<StageApi | null>(null);
  const [step, setStep] = useState(0);
  // en celular la tarjeta del paso activo va fija abajo: solo mientras el recorrido está en pantalla
  const [inView, setInView] = useState(true);
  const [no3d, setNo3d] = useState(false);
  const modo = useModo();
  const ligero = modo === 'ligero' || no3d;

  // el 3D se carga aparte (three.js no entra en el JS inicial) y solo en modo cine
  useEffect(() => {
    if (modo !== 'cine') return;
    let alive = true;
    const reduced = false; // D-067
    const begin = (fromIntro: boolean) => api.current?.start(fromIntro);
    const onIntro = () => begin(true);
    // three.js se pide cuando la página terminó de cargar y el equipo está libre
    const whenFree = new Promise<void>((res) => {
      const idle = () => {
        if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(() => res(), { timeout: 2500 });
        else setTimeout(res, 800);
      };
      if (document.readyState === 'complete') idle();
      else window.addEventListener('load', idle, { once: true });
    });
    whenFree
      .then(() => import('./stage3d'))
      .then(({ initStage }) => {
        if (!alive || !canvasRef.current || !stageRef.current) return;
        const a = initStage(canvasRef.current, stageRef.current, {
          floors: data.floors,
          hlFloor: data.hlFloor,
          hlUnit: data.hlUnit,
          reduced,
        });
        if (!a) {
          setNo3d(true);
          return;
        }
        api.current = a;
        if (window.__antesalaIntroPlaying) window.addEventListener('antesala-intro', onIntro, { once: true });
        else begin(false);
      })
      .catch(() => alive && setNo3d(true));
    return () => {
      alive = false;
      window.removeEventListener('antesala-intro', onIntro);
      api.current?.dispose();
      api.current = null;
    };
  }, [modo, data.floors, data.hlFloor, data.hlUnit]);

  // paso activo = el último cuyo borde superior ya pasó el centro de la pantalla.
  // Antes, en los huecos entre pasos y en el espacio final no había ninguno y se
  // volvía al paso 0: el edificio se reiniciaba (reporte de Jacobo, 2026-11-12).
  useEffect(() => {
    let raf = 0;
    const pick = () => {
      raf = 0;
      const steps = stepsRef.current?.querySelectorAll<HTMLElement>('[data-step]');
      if (!steps) return;
      const mid = window.innerHeight * 0.5;
      let best = 0;
      steps.forEach((el) => {
        if (el.getBoundingClientRect().top <= mid) best = Number(el.dataset.step);
      });
      setStep((p) => (p === best ? p : best));
      const sec = stepsRef.current?.parentElement?.getBoundingClientRect();
      if (sec) {
        const on = sec.top < window.innerHeight * 0.5 && sec.bottom > window.innerHeight * 0.75;
        setInView((v) => (v === on ? v : on));
      }
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(pick);
    };
    pick();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    api.current?.setStep(step);
  }, [step]);

  const goTo = useCallback((n: number) => {
    const el = stepsRef.current?.querySelector<HTMLElement>(`[data-step="${n}"]`);
    if (!el) return;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'smooth' });
  }, []);

  return (
    <section id="recorrido" aria-label="Así recorren sus clientes su lugar" className={s.recorrido}>
      <div ref={stageRef} className={s.stage} data-step={step} data-modo={ligero ? 'ligero' : 'cine'}>
        {modo === null ? null : ligero ? (
          <PlanoLigero
            floors={data.floors}
            hlFloor={data.hlFloor}
            hlUnit={data.hlUnit}
            step={step}
            name={data.hotelName}
            unitLabel={data.unitName}
            widthM={data.widthM}
            heightM={data.heightM}
          />
        ) : (
          <canvas key="c" ref={canvasRef} className={s.canvas} aria-hidden />
        )}

        <div className={s.layers}>
          <div className={`${s.layer} ${step === 4 ? s.layerOn : ''}`} aria-hidden={step !== 4}>
            {/* el ancho sale del alto disponible: un plano alto ya no se corta abajo */}
            <div className={s.paper} style={{ ['--r' as string]: (data.plan.width / data.plan.height).toFixed(3) }}>
              <div className={s.paperHead}>
                <b>{data.unitName.toUpperCase()}</b>
                <span>{data.area} · plano</span>
              </div>
              <PlanSvg geometry={data.plan} spaces={data.planSpaces} title={`Plano de ${data.unitName}`} onPick={setPicked} />
              {picked ? (
                <div className={s.planAsk} role="dialog" aria-label="Ver las demos">
                  <p>
                    <b>{data.planSpaces.find((x) => x.id === picked)?.name ?? 'Este espacio'}</b>: así se ve por dentro en las demos. ¿Quiere entrar a una?
                  </p>
                  <div>
                    <button
                      type="button"
                      className={`${s.btn} ${s.solid}`}
                      onClick={() => {
                        setPicked(null);
                        onPlanPick();
                      }}
                    >
                      Ver las demos <span className={s.arr}>↓</span>
                    </button>
                    <button type="button" className={`${s.btn} ${s.planAskNo}`} onClick={() => setPicked(null)}>
                      Seguir aquí
                    </button>
                  </div>
                </div>
              ) : (
                <p className={s.planNote}>
                  Toque un espacio para verlo en las demos. <b>¿El baño está dentro?</b> Sí, junto al dormitorio.
                </p>
              )}
            </div>
          </div>

          <div className={`${s.layer} ${step === 5 ? s.layerOn : ''}`} aria-hidden={step !== 5}>
            {/* mosaico: todos los espacios de la unidad a la vez, entran uno tras otro */}
            <ul className={s.mosaic} aria-label={`Espacios de la ${data.unitName}`}>
              {data.pano ? (
                <li className={s.tile} style={{ ['--i' as string]: 0 }}>
                  {/* se monta desde la escena anterior, para que ya esté listo al llegar */}
                  {step >= 4 ? <PanoTile pano={data.pano} /> : null}
                  <span>{data.pano.label} · 360°</span>
                </li>
              ) : null}
              {data.photos.map((p, k) => (
                <li key={p.key} className={s.tile} style={{ ['--i' as string]: k + (data.pano ? 1 : 0) }}>
                  <img src={p.src} alt={`${p.label} (imagen ilustrativa)`} width={960} height={720} loading="lazy" />
                  <span>{p.label}</span>
                </li>
              ))}
            </ul>
            <p className={s.mosaicNote}>Imágenes ilustrativas</p>
          </div>

          <div className={`${s.layer} ${step === 6 ? s.layerOn : ''}`} aria-hidden={step !== 6}>
            <Reserva items={data.reservas} active={step === 6} onReserve={onReserve} />
          </div>
        </div>

        <nav className={s.rail} aria-label="Pasos del recorrido">
          {RAIL.map((r, i) => (
            <button key={r} type="button" aria-current={step === i + 1 ? 'step' : undefined} onClick={() => goTo(i + 1)}>
              <span>{r}</span>
            </button>
          ))}
        </nav>
        <div className={s.scrollhint} aria-hidden>
          Baje
          <i />
        </div>
      </div>

      <div ref={stepsRef} className={s.steps} data-modo={ligero ? 'ligero' : 'cine'}>
        <div className={`${s.step} ${s.heroStep}`} data-step={0} id="hero">
          <div className={s.heroCard}>
            <div className={`${s.kicker} ${s.heroFade}`}>La visita antes de llegar</div>
            <h1 className={s.heroFade} style={{ marginTop: 26 }}>
              Su lugar,
              <br />
              antes de llegar.
            </h1>
            <p className={`${s.lead} ${s.heroFade}`}>Sus clientes lo conocen por dentro, escogen su espacio y reservan directo con usted.</p>
            <div className={`${s.ctas} ${s.heroFade}`}>
              <a className={`${s.btn} ${s.solid}`} href="#paso-1">
                Ver cómo funciona <span className={s.arr}>↓</span>
              </a>
              <a className={s.btn} href="#demos">
                Probar la demo
              </a>
            </div>
          </div>
        </div>
        {STEPS.map((st, i) => (
          <div key={st.t} className={s.step} data-step={i + 1} id={`paso-${i + 1}`}>
            <div className={s.card} data-on={inView && step === i + 1}>
              <div className={s.num}>0{i + 1} / 06</div>
              <h2>{st.t}</h2>
              <p className={s.lead}>{typeof st.lead === 'function' ? st.lead(data) : st.lead}</p>
              <dl>
                <div>
                  <dt>Sus clientes ven</dt>
                  <dd>{st.sees}</dd>
                </div>
                <div>
                  <dt>Usted resuelve</dt>
                  <dd>{st.solves}</dd>
                </div>
              </dl>
              {i === 5 ? (
                <a className={s.btn} href="#demos" style={{ marginTop: 24 }}>
                  Ver las demos <span className={s.arr}>↓</span>
                </a>
              ) : null}
            </div>
          </div>
        ))}
        <div style={{ height: '30vh' }} />
      </div>
    </section>
  );
}

/** El 360° de un espacio dentro del mosaico: se arrastra ahí mismo y tiene pantalla completa. */
function PanoTile({ pano }: { pano: { src: string; label: string } }) {
  return (
    <div className={s.tilePano}>
      <Visor360 url={pano.src} alt={`${pano.label} en 360° (imagen ilustrativa)`} file={pano.src} compacto />
    </div>
  );
}

/**
 * La reserva en cada tipo de lugar: hotel (por noche), preventa (separar) y salón (consultar la fecha).
 * Cambia sola cada pocos segundos mientras la escena está abierta; tocar una pestaña la deja fija.
 */
function Reserva({ items, active, onReserve }: { items: ReservaEjemplo[]; active: boolean; onReserve: () => void }) {
  const [i, setI] = useState(0);
  const [fixed, setFixed] = useState(false);
  useEffect(() => {
    if (!active || fixed || items.length < 2) return;
    const t = window.setInterval(() => setI((k) => (k + 1) % items.length), 4200);
    return () => window.clearInterval(t);
  }, [active, fixed, items.length]);
  const r = items[i];
  if (!r) return null;
  return (
    <div className={s.book}>
      <div className={s.bookTabs} role="tablist" aria-label="Tipo de lugar">
        {items.map((x, k) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={k === i}
            onClick={() => {
              setI(k);
              setFixed(true);
            }}
          >
            {x.tab}
          </button>
        ))}
      </div>
      <div key={r.id} className={s.bookBody}>
        <div className={s.kicker}>{r.kicker}</div>
        <h3 style={{ marginTop: 16 }}>{r.title.toUpperCase()}</h3>
        <div className={s.it} style={{ fontSize: 19 }}>
          {r.sub}
        </div>
        <div style={{ marginTop: 14 }}>
          {r.rows.map(([k, v], n) => (
            <div key={k} className={s.row} style={n === r.rows.length - 1 ? { borderBottom: 0 } : undefined}>
              <span className={s.muted}>{k}</span>
              <span>{v}</span>
            </div>
          ))}
        </div>
        <div className={s.total}>
          <span className={s.muted}>{r.totalLabel}</span>
          <b>{r.total}</b>
        </div>
        <a className={`${s.btn} ${s.solid}`} style={{ width: '100%', justifyContent: 'center' }} href={r.href} target="_blank" rel="noopener">
          {r.cta} <span className={s.arr}>→</span>
        </a>
        <p className={s.tiny} style={{ margin: '14px 0 0' }}>
          {r.note}{' '}
          <button type="button" onClick={onReserve} className={s.bookMore}>
            Ver todas las demos
          </button>
        </p>
      </div>
    </div>
  );
}
