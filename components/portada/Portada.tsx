'use client';

/* eslint-disable @next/next/no-img-element -- fotos estáticas livianas en public/demo */
import gsap from 'gsap';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { AntesalaLogo, AntesalaSymbol } from '@/components/brand/AntesalaLogo';
import { useModo } from '@/components/producto/modo';
import { ANTESALA, antesalaWhatsApp } from '@/lib/antesala';
import { routes } from '@/lib/routes';

import s from './portada.module.css';

export type PortadaPiso = { id: string; pts: [number, number][] };

/**
 * Portada nueva (D-122, docs/PORTADA-NUEVA.md): la página es una antesala.
 * 0. Se enciende la rendija y la puerta se abre sobre la llegada (video, una sola vez).
 * 1. El scroll baja por la fachada: los pisos se encienden uno por uno.
 * 2. Acercamiento a la entrada; las hojas se cierran con la luz y se abren al vestíbulo.
 * 3. El vestíbulo: cuatro puertas, una por tipo de lugar; cada una se entreabre por turnos.
 *
 * Rendimiento: el scroll no pasa por React. Un requestAnimationFrame suaviza el avance y
 * mueve una línea de tiempo GSAP en pausa (regla 8: GSAP para cámara y escenas).
 * Modo ligero: sin video; la fachada entra con un acercamiento lento.
 */

const PUERTAS = [
  {
    nombre: 'Hotel o glamping',
    gana: 'Reservas directas, sin comisión',
    demo: 'Niebla Alta',
    img: '/demo/niebla-sala-960.webp',
    href: routes.guiada('niebla-alta'),
  },
  {
    nombre: 'Proyecto en preventa',
    gana: 'La sala de ventas en el celular',
    demo: 'Cénit',
    img: '/demo/cenit-noche-960.webp',
    href: routes.proyecto('cenit'),
  },
  {
    nombre: 'Salón de eventos',
    gana: 'El montaje y la fecha libre',
    demo: 'Casa Almendro',
    img: '/demo/casa-almendro-salon-arco.webp',
    href: routes.salon('casa-almendro'),
  },
  {
    nombre: 'Local o lote',
    gana: 'Cada lote, con su precio',
    demo: 'La Pradera',
    img: '/demo/pradera-plano-960.webp',
    href: routes.lotes('pradera'),
  },
];

const FRASES = ['Sus clientes lo conocen antes de ir.', 'Piso por piso.', 'Hasta la puerta.'];

const polyPoints = (pts: [number, number][]) => pts.map(([x, y]) => `${(x * 16).toFixed(3)},${(y * 9).toFixed(3)}`).join(' ');

export function Portada({ pisos }: { pisos: PortadaPiso[] }) {
  const modo = useModo();
  const ligero = modo === 'ligero';
  const sec = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const vidWrap = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const polys = useRef<(SVGPolygonElement | null)[]>([]);
  const frases = useRef<(HTMLParagraphElement | null)[]>([]);
  const lema = useRef<HTMLDivElement>(null);
  const marca = useRef<HTMLDivElement>(null);
  const aviso = useRef<HTMLDivElement>(null);
  const pista = useRef<HTMLDivElement>(null);
  const hojaL = useRef<HTMLDivElement>(null);
  const hojaR = useRef<HTMLDivElement>(null);
  const rendija = useRef<HTMLDivElement>(null);
  const nombre = useRef<HTMLDivElement>(null);
  const vest = useRef<HTMLDivElement>(null);
  const vestIn = useRef<(HTMLElement | null)[]>([]);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [abierta, setAbierta] = useState(-1);
  const [enVest, setEnVest] = useState(false);
  const hover = useRef(false);

  // video según la pantalla (1080p en computador, 720p en celular)
  useEffect(() => {
    if (ligero || modo === null) return;
    const t = window.setTimeout(
      () => setVideoSrc(window.innerWidth >= 900 ? '/demo/guiada/niebla-alta/llegada-h.mp4' : '/demo/portada/llegada-1280.mp4'),
      0,
    );
    return () => window.clearTimeout(t);
  }, [ligero, modo]);

  // 0 · la rendija se enciende y la puerta se abre sobre la llegada
  // 1-3 · el scroll mueve la escena
  useEffect(() => {
    if (modo === null) return;
    let introDone = false;
    let intro: gsap.core.Timeline | null = null;
    let tl: gsap.core.Timeline | null = null;
    const ctx = gsap.context(() => {
      intro = gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .set(hojaL.current, { xPercent: 0 })
        .set(hojaR.current, { xPercent: 0 })
        .set(rendija.current, { scaleY: 0, scaleX: 1, opacity: 1 })
        .set([lema.current, marca.current, aviso.current, pista.current], {
          autoAlpha: 0,
        })
        .fromTo(nombre.current, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.9 }, 0.15)
        .to(rendija.current, { scaleY: 1, duration: 0.9, ease: 'power2.inOut' }, 0.25)
        .to(nombre.current, { autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 1.35)
        .to(rendija.current, { scaleX: 6, duration: 0.5, ease: 'power2.in' }, 1.45)
        .add(() => {
          const v = vid.current;
          if (v) {
            v.currentTime = 0;
            void v.play().catch(() => gsap.to(vidWrap.current, { autoAlpha: 0, duration: 0.6 }));
          }
        }, 1.75)
        .to(hojaL.current, { xPercent: -101, duration: 1.4, ease: 'power3.inOut' }, 1.75)
        .to(hojaR.current, { xPercent: 101, duration: 1.4, ease: 'power3.inOut' }, 1.75)
        .to(rendija.current, { opacity: 0, duration: 0.6 }, 1.9)
        .fromTo(
          frame.current,
          { scale: ligero ? 1.18 : 1.04 },
          {
            scale: 1,
            duration: ligero ? 4.5 : 2.2,
            ease: 'power2.out',
            clearProps: 'scale',
          },
          1.75,
        )
        .to(marca.current, { autoAlpha: 1, duration: 0.8 }, 2.6)
        .fromTo(lema.current, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1.1 }, 2.7)
        .to(aviso.current, { autoAlpha: 1, duration: 0.8 }, 3.2)
        .to(pista.current, { autoAlpha: 1, duration: 0.8 }, ligero ? 3.6 : 5.6)
        .add(() => {
          introDone = true;
        });

      // la escena del scroll (0 → 100)
      const t = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
      t.to(vidWrap.current, { autoAlpha: 0, duration: 6 }, 0);
      t.to(lema.current, { autoAlpha: 0, y: -10, duration: 5 }, 0);
      t.to(pista.current, { autoAlpha: 0, duration: 3 }, 0);
      const frase = (i: number, a: number, b: number) => {
        const el = frases.current[i] ?? null;
        t.fromTo(
          el,
          { autoAlpha: 0, y: 16 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 4,
            ease: 'power2.out',
            immediateRender: false,
          },
          a,
        );
        t.to(el, { autoAlpha: 0, y: -10, duration: 3, ease: 'power2.in' }, b);
      };
      frase(0, 4, 24);
      frase(1, 28, 46);
      frase(2, 52, 69);
      // los pisos se encienden de arriba hacia abajo; el último (la entrada) queda prendido
      const n = polys.current.length;
      polys.current.forEach((p, i) => {
        if (!p) return;
        const a = 10 + (i * 36) / Math.max(n, 1);
        t.fromTo(
          p,
          { fillOpacity: 0, strokeOpacity: 0 },
          {
            fillOpacity: 0.46,
            strokeOpacity: 1,
            duration: 3,
            ease: 'power2.out',
            immediateRender: false,
          },
          a,
        );
        if (i < n - 1) t.to(p, { fillOpacity: 0.1, strokeOpacity: 0.5, duration: 4 }, a + 5);
      });
      t.to(polys.current.slice(0, -1), { fillOpacity: 0, strokeOpacity: 0, duration: 6 }, 48);
      t.to(polys.current.slice(-1), { fillOpacity: 0, strokeOpacity: 0, duration: 6 }, 62);
      // acercamiento a la entrada
      t.fromTo(
        frame.current,
        { scale: 1 },
        {
          scale: window.innerWidth < 700 ? 1.65 : 2.7,
          duration: 24,
          ease: 'power2.inOut',
          immediateRender: false,
        },
        48,
      );
      t.to([marca.current, aviso.current], { autoAlpha: 0, duration: 4 }, 64);
      // la puerta: las hojas se cierran con la luz y se abren al vestíbulo
      t.fromTo(hojaL.current, { xPercent: -101 }, { xPercent: 0, duration: 9, ease: 'power2.in', immediateRender: false }, 66);
      t.fromTo(hojaR.current, { xPercent: 101 }, { xPercent: 0, duration: 9, ease: 'power2.in', immediateRender: false }, 66);
      t.fromTo(rendija.current, { opacity: 0, scaleY: 1, scaleX: 1 }, { opacity: 1, duration: 3, immediateRender: false }, 73);
      t.set(frame.current, { autoAlpha: 0 }, 76);
      t.fromTo(vest.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1, immediateRender: false }, 76);
      t.to(rendija.current, { scaleX: 10, duration: 5, ease: 'power2.in' }, 77);
      t.to(hojaL.current, { xPercent: -101, duration: 11, ease: 'power3.inOut' }, 79);
      t.to(hojaR.current, { xPercent: 101, duration: 11, ease: 'power3.inOut' }, 79);
      t.to(rendija.current, { opacity: 0, duration: 4 }, 82);
      t.fromTo(
        vestIn.current,
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 6,
          stagger: 1.2,
          ease: 'power2.out',
          immediateRender: false,
        },
        84,
      );
      t.to({}, { duration: 6 }, 94);
      tl = t;
    });

    let target = 0;
    let cur = 0;
    let raf = 0;
    const measure = () => {
      const el = sec.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      target = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
    };
    const tick = () => {
      raf = 0;
      if (!introDone) {
        if (target > 0.004) {
          intro?.progress(1);
          introDone = true;
        } else return;
      }
      cur += (target - cur) * 0.14;
      if (Math.abs(target - cur) < 0.0004) cur = target;
      tl?.progress(cur);
      setEnVest(cur > 0.84);
      if (cur !== target) raf = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      measure();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const skip = () => {
      if (!introDone) {
        intro?.progress(1);
        introDone = true;
      }
    };
    measure();
    cur = target;
    if (target > 0.004) skip();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('keydown', skip);
    const el = sec.current;
    el?.addEventListener('pointerdown', skip);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('keydown', skip);
      el?.removeEventListener('pointerdown', skip);
      ctx.revert();
    };
  }, [modo, ligero]);

  // en el vestíbulo las puertas se entreabren por turnos (guía la vista); el cursor manda
  useEffect(() => {
    if (!enVest) return;
    let i = 0;
    const open = () => {
      if (hover.current) return;
      setAbierta(i % PUERTAS.length);
      i += 1;
    };
    const t0 = window.setTimeout(open, 900);
    const iv = window.setInterval(open, 2400);
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(iv);
      setAbierta(-1);
    };
  }, [enVest]);

  return (
    <main className={s.root}>
      <section ref={sec} className={s.escena} aria-label="La llegada">
        <div className={s.stage}>
          <div ref={frame} className={s.frame}>
            <img
              className={s.media}
              src="/demo/portada/fachada-2560.webp"
              srcSet="/demo/portada/fachada-1280.webp 1280w, /demo/portada/fachada-2560.webp 2560w"
              sizes="(max-width: 900px) 1500px, 100vw"
              alt="Niebla Alta de noche, un apartahotel de seis pisos en una esquina de Bogotá"
              fetchPriority="high"
            />
            {!ligero && (
              <div ref={vidWrap} className={s.vidWrap}>
                {videoSrc && (
                  <video
                    ref={vid}
                    className={s.media}
                    src={videoSrc}
                    poster="/demo/portada/llegada-poster.webp"
                    muted
                    playsInline
                    preload="auto"
                    aria-hidden="true"
                  />
                )}
              </div>
            )}
            <svg className={s.pisos} viewBox="0 0 16 9" preserveAspectRatio="none" aria-hidden="true">
              {pisos.map((p, i) => (
                <polygon
                  key={p.id}
                  ref={(el) => {
                    polys.current[i] = el;
                  }}
                  points={polyPoints(p.pts)}
                  className={s.piso}
                  fillOpacity={0}
                  strokeOpacity={0}
                />
              ))}
            </svg>
          </div>
          <div className={s.sombra} aria-hidden="true" />

          <div ref={marca} className={s.marca}>
            <AntesalaLogo symbolClassName="h-8 w-auto" wordClassName="text-[15px]" />
          </div>
          <div ref={aviso} className={s.aviso}>
            Niebla Alta · hotel ficticio · imagen ilustrativa
          </div>

          <div ref={lema} className={s.lema}>
            <h1>
              Su lugar,
              <br />
              <em>antes de llegar.</em>
            </h1>
          </div>
          {FRASES.map((f, i) => (
            <p
              key={f}
              ref={(el) => {
                frases.current[i] = el;
              }}
              className={s.frase}
            >
              {f}
            </p>
          ))}
          <div ref={pista} className={s.pista} aria-hidden="true">
            <span>Baje</span>
            <i />
          </div>

          {/* 3 · el vestíbulo */}
          <div ref={vest} className={s.vest}>
            <div
              className={s.vestHead}
              ref={(el) => {
                vestIn.current[0] = el;
              }}
            >
              <p className={s.kicker}>El vestíbulo</p>
              <h2>¿Qué lugar tiene?</h2>
            </div>
            <ul className={s.puertas} onPointerEnter={() => (hover.current = true)} onPointerLeave={() => (hover.current = false)}>
              {PUERTAS.map((p, i) => (
                <li
                  key={p.nombre}
                  ref={(el) => {
                    vestIn.current[i + 1] = el;
                  }}
                >
                  <Link href={p.href} className={s.puerta} data-abierta={abierta === i || undefined} onPointerEnter={() => setAbierta(i)}>
                    <span className={s.vano}>
                      <img src={p.img} alt="" loading="lazy" className={s.detras} />
                      <span className={s.hojaPL} />
                      <span className={s.hojaPR} />
                      <span className={s.rendijaP} />
                    </span>
                    <span className={s.nombreP}>{p.nombre}</span>
                    <span className={s.gana}>{p.gana}</span>
                    <span className={s.demo}>
                      {p.demo} <em>→</em>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* la puerta (0 y 2) */}
          <div ref={hojaL} className={`${s.hoja} ${s.hojaL}`} aria-hidden="true" />
          <div ref={hojaR} className={`${s.hoja} ${s.hojaR}`} aria-hidden="true" />
          <div ref={rendija} className={s.rendija} aria-hidden="true" />
          <div ref={nombre} className={s.nombre} aria-hidden="true">
            <AntesalaSymbol className={s.simbolo} />
            <span>Antesala</span>
          </div>
        </div>
      </section>

      {/* 5 · la recepción (borrador: el cuadro 4 viene después) */}
      <section className={s.recepcion}>
        <p className={s.kicker}>La recepción</p>
        <h2>¿Cómo se vería el suyo?</h2>
        <p className={s.recTxt}>
          Hacemos la visita de su lugar: la llegada, cada piso, cada espacio con su precio y su 360°, y la reserva o la separación directa.
          Se cotiza según el lugar.
        </p>
        <div className={s.recBtns}>
          <a
            className={s.btnSolid}
            href={antesalaWhatsApp('Hola, quiero ver cómo se vería mi lugar en Antesala.')}
            target="_blank"
            rel="noopener"
          >
            Hablemos por WhatsApp
          </a>
          <Link className={s.btnLine} href="/">
            Ver la página actual
          </Link>
        </div>
        <p className={s.firma}>Un producto de {ANTESALA.brandOwner}</p>
      </section>
    </main>
  );
}
