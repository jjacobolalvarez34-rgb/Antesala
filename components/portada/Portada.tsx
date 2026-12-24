'use client';

/* eslint-disable @next/next/no-img-element -- fotos estáticas livianas en public/demo */
import gsap from 'gsap';
import Link from 'next/link';
import { ChevronsUp, Mouse, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { AntesalaLogo, AntesalaSymbol } from '@/components/brand/AntesalaLogo';
import { useModo } from '@/components/producto/modo';
import { routes } from '@/lib/routes';

import s from './portada.module.css';
import type { Escena3D } from './recuerdos3d';
import { Sonido } from './sonido';

/**
 * Portada nueva (D-122, docs/PORTADA-NUEVA.md): la página es una antesala, un pasillo de puertas.
 * 0. La rendija se enciende y la puerta se abre sobre el pasillo.
 * 1. El scroll camina por el pasillo. En cada puerta la cámara gira, la puerta se abre y adentro
 *    hay un lugar distinto (glamping, hotel, preventa, salón, lote), con su frase y su demo.
 * 2. Al fondo, la puerta doble se abre con la luz: la recepción.
 *
 * Con WebGL (modo cine) lo dibuja recuerdos3d.ts: en cada puerta la cámara gira y el recuerdo se
 * arma en paneles; al volver se desarma. Sin WebGL o en modo ligero
 * queda la maqueta CSS 3D de este archivo.
 * El scroll no pasa por React: un requestAnimationFrame suaviza el avance y mueve una línea de
 * tiempo GSAP en pausa (regla 8), que escribe la cámara y las hojas directo en el DOM.
 */

const PUERTAS = [
  {
    tipo: 'Glamping',
    frase: 'Un glamping en el páramo.',
    gana: 'Su huésped ve el domo, la vista y la noche antes de reservar.',
    demo: 'Frailejón',
    img: '/demo/frailejon-domo-960.webp',
    href: routes.hotel('frailejon'),
  },
  {
    tipo: 'Hotel',
    frase: 'Un hotel en la ciudad.',
    gana: 'Escoge su habitación piso por piso y reserva directo, sin comisión.',
    demo: 'Niebla Alta',
    img: '/demo/niebla-sala-960.webp',
    href: routes.guiada('niebla-alta'),
  },
  {
    tipo: 'Proyecto en preventa',
    frase: 'Una torre que aún no existe.',
    gana: 'El comprador recorre su apartamento y lo separa desde el celular.',
    demo: 'Cénit',
    img: '/demo/cenit-noche-960.webp',
    href: routes.proyecto('cenit'),
  },
  {
    tipo: 'Salón de eventos',
    frase: 'Un salón para la boda.',
    gana: 'Los novios ven el montaje y la fecha libre antes de visitarlo.',
    demo: 'Casa Almendro',
    img: '/demo/casa-almendro-boda-960.webp',
    href: routes.salon('casa-almendro'),
  },
  {
    tipo: 'Colegio',
    frase: 'Un colegio para su hijo.',
    gana: 'La familia vive un día de clases y agenda la visita.',
    demo: 'Los Arrayanes',
    img: '/demo/colegio-salon-960.webp',
    href: routes.lugar('colegio-demo'),
  },
  {
    tipo: 'Universidad',
    frase: 'Una facultad por dentro.',
    gana: 'El aspirante recorre su carrera y agenda la visita al campus.',
    demo: 'Los Alisos',
    img: '/demo/universidad-prado-960.webp',
    href: routes.lugar('universidad-demo'),
  },
  {
    tipo: 'Lotes',
    frase: 'Un lote en el campo.',
    gana: 'Cada lote con su precio, su vista y si está disponible.',
    demo: 'La Pradera',
    img: '/demo/pradera-plano-960.webp',
    href: routes.lotes('pradera'),
  },
];

// el pasillo, en px del mundo (y crece hacia abajo, z hacia la cámara)
const HW = 380; // media anchura
const H = 520; // alto (piso en +260, techo en -260)
const DW = 250; // puerta
const DH = 400;
const DY = H / 2 - DH / 2; // centro de la puerta
const D = 780; // entre puertas
const Z0 = -720;
const doorZ = (i: number) => Z0 - i * D;
const side = (i: number) => (i % 2 === 0 ? -1 : 1); // izquierda, derecha, izquierda…
const LAST = doorZ(PUERTAS.length - 1);
const ZEND = LAST - 1100; // la pared del fondo
const ZSTART = 120;
const EW = 340; // puerta del fondo (doble)
const EH = 440;

// cuánto dura el recorrido: cada puerta y el final, en unidades de la línea de tiempo. De ahí salen el alto
// de la sección y el tope de velocidad, para que agregar una puerta no acelere las demás
const PASOS = PUERTAS.length * 47 + 31;
const ALTO = `${Math.round(PASOS * 7.92)}svh`;

/** el recuerdo en 3D: apaisado en pantallas anchas, vertical en el celular */
const memoria = () => (window.innerWidth >= window.innerHeight ? { w: 560, h: 350 } : { w: 300, h: 430 });
const hayWebGL = () => {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
};

type V3 = { x?: number; y?: number; z?: number; ry?: number; rx?: number };
const place = ({ x = 0, y = 0, z = 0, ry = 0, rx = 0 }: V3) =>
  `translate3d(${x}px,${y}px,${z}px) rotateY(${ry}deg) rotateX(${rx}deg) translate(-50%,-50%)`;

/** un plano del mundo, centrado en su posición */
function P({ w, h, at, className = '', style, children }: { w: number; h: number; at: V3; className?: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div className={`${s.plano} ${className}`} style={{ width: w, height: h, transform: place(at), ...style }}>
      {children}
    </div>
  );
}

/** pared lateral (sin hueco) de largo `len` centrada en z */
const Pared = ({ sd, z, len }: { sd: number; z: number; len: number }) => (
  <P w={len} h={H} at={{ x: sd * HW, z, ry: -sd * 90 }} className={s.pared} />
);

export function Portada() {
  const sec = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const grupos = useRef<(HTMLDivElement | null)[]>([]);
  const hojas = useRef<(HTMLDivElement | null)[]>([]);
  const fugas = useRef<(HTMLDivElement | null)[]>([]);
  const finL = useRef<HTMLDivElement>(null);
  const finR = useRef<HTMLDivElement>(null);
  const finRendija = useRef<HTMLDivElement>(null);
  const finGrupo = useRef<HTMLDivElement>(null);
  const textos = useRef<(HTMLDivElement | null)[]>([]);
  const lema = useRef<HTMLDivElement>(null);
  const marca = useRef<HTMLDivElement>(null);
  const pista = useRef<HTMLDivElement>(null);
  const luz = useRef<HTMLDivElement>(null);
  const finTxt = useRef<HTMLDivElement>(null);
  const hojaL = useRef<HTMLDivElement>(null);
  const hojaR = useRef<HTMLDivElement>(null);
  const rendija = useRef<HTMLDivElement>(null);
  const nombre = useRef<HTMLDivElement>(null);
  const negro = useRef<HTMLDivElement>(null);
  const entrada = useRef<HTMLDivElement>(null);
  // mientras la pantalla está en negro el 3D no dibuja: el texto anima sin trabarse
  const enNegro = useRef(true);
  // lo llena el efecto: arranca la intro con o sin sonido
  const entrarRef = useRef<((conSonido: boolean) => void) | null>(null);
  // al final del pasillo: volver al comienzo de una vez (subiendo con el tope de velocidad tomaba ~12 s)
  const volverRef = useRef<(() => void) | null>(null);
  const pregunta = useRef<HTMLDivElement>(null);
  const botonSonido = useRef<HTMLButtonElement>(null);
  const sonido = useRef<Sonido | null>(null);
  const lienzo = useRef<HTMLDivElement>(null);
  const motor = useRef<Escena3D | null>(null);
  // lo que el motor 3D necesita del efecto principal (se llena allí)
  const puente = useRef<{ apply: () => void; persp: () => number } | null>(null);
  const modo = useModo();
  const [conSonido, setConSonido] = useState(false);

  const toggleSonido = () => {
    sonido.current ??= new Sonido();
    if (sonido.current.on) sonido.current.silenciar();
    else sonido.current.activar();
    setConSonido(sonido.current.on);
  };

  useEffect(() => {
    const cam = { x: 0, y: 0, z: ZSTART, yaw: 0 };
    const leaf = PUERTAS.map(() => ({ a: 0 }));
    const fin = { a: 0 };
    // la luz blanca del final, para su sonido
    const brillo = { a: 0 };
    // cuándo se ve cada texto (en tiempo de la línea de tiempo): entra de a→b, sale de c→d.
    // Se calcula en apply() en vez de con tweens, así ningún texto queda pegado al subir o bajar rápido.
    const ventanas: { a: number; b: number; c: number; d: number }[] = [];
    // el final (rendija, luz blanca y pregunta) también sale del tiempo: con tweens, quien entraba por
    // «/#demos» y tocaba «Volver a las puertas» se quedaba con la luz blanca encima de todo
    let tFin = Infinity;
    let linea: gsap.core.Timeline | null = null;
    const rampa = (x: number) => Math.min(1, Math.max(0, x));
    // para el sonido: qué puertas ya pasaron el punto de abrir
    const abiertas = PUERTAS.map(() => false);
    const tandas = PUERTAS.map(() => 0);
    let finAbierta = false;
    let luzSono = false;
    let persp = 900;

    const hinge = (i: number) => {
      const sd = side(i);
      // izquierda: bisagra en el borde cercano; derecha: en el lejano (la hoja abre hacia el cuarto)
      return { x: sd * (HW - 1), z: doorZ(i) + (sd < 0 ? DW / 2 : -DW / 2), ry: -sd * 90 };
    };
    const apply = () => {
      const w = world.current;
      if (!w) return;
      w.style.transform = `translateZ(${persp}px) rotateY(${cam.yaw}deg) translate3d(${-cam.x}px,${-cam.y}px,${-cam.z}px)`;
      motor.current?.update(cam, leaf.map((l) => l.a / 100), fin.a / 95);
      const tt = linea?.time() ?? 0;
      ventanas.forEach((v, i) => {
        const el = textos.current[i];
        if (!el) return;
        const ent = rampa((tt - v.a) / (v.b - v.a));
        const sal = rampa((tt - v.c) / (v.d - v.c));
        const op = ent * (1 - sal);
        el.style.opacity = String(op);
        el.style.visibility = op > 0.001 ? 'visible' : 'hidden';
        el.style.transform = `translateY(${(1 - ent) * 18 - sal * 12}px)`;
      });
      const rend = finRendija.current;
      if (rend) rend.style.opacity = String((0.35 + 0.65 * rampa((tt - tFin + 3) / 3)) * (1 - rampa((tt - tFin - 2) / 3)));
      const claro = rampa((tt - tFin - 8) / 5) ** 2;
      const preg = 1 - (1 - rampa((tt - tFin - 12) / 4)) ** 3;
      for (const [el, op] of [
        [luz.current, claro],
        [finTxt.current, preg],
      ] as const) {
        if (!el) continue;
        el.style.opacity = String(op);
        el.style.visibility = op > 0.001 ? 'visible' : 'hidden';
      }
      if (finTxt.current) finTxt.current.style.transform = `translateY(${(1 - preg) * 16}px)`;
      // el lema se va con los primeros pasos (antes de eso lo maneja la intro)
      if (tt > 0 || introDone) {
        const op = 1 - rampa(tt / 3);
        for (const el of [lema.current, pista.current]) {
          if (!el) continue;
          el.style.opacity = String(op);
          el.style.visibility = op > 0.001 ? 'visible' : 'hidden';
        }
      }
      leaf.forEach((l, i) => {
        const h = hojas.current[i];
        const f = fugas.current[i];
        const g = hinge(i);
        if (h) h.style.transform = `translate3d(${g.x}px,${DY}px,${g.z}px) rotateY(${g.ry + l.a}deg) translate(0,-50%)`;
        if (f) f.style.opacity = String(1 - Math.min(1, l.a / 30));
        if (l.a > 8 && !abiertas[i]) sonido.current?.puerta();
        abiertas[i] = l.a > 8;
        // los paneles suenan al encajar (o al soltarse), en tandas
        const tanda = Math.floor(l.a / 7);
        if (tanda !== tandas[i] && l.a > 0 && l.a < 100) sonido.current?.panel();
        tandas[i] = tanda;
      });
      if (fin.a > 6 && !finAbierta) sonido.current?.final();
      if (fin.a <= 6 && finAbierta) sonido.current?.volver();
      finAbierta = fin.a > 6;
      // la luz blanca suena una vez al entrar (y otra si se vuelve a llegar)
      if (brillo.a > 0.04 && !luzSono) sonido.current?.luz();
      luzSono = brillo.a > 0.04;
      if (finL.current) finL.current.style.transform = `translate3d(${-EW / 2}px,${H / 2 - EH / 2}px,${ZEND + 1}px) rotateY(${-fin.a}deg) translate(0,-50%)`;
      if (finR.current) finR.current.style.transform = `translate3d(${EW / 2}px,${H / 2 - EH / 2}px,${ZEND + 1}px) rotateY(${180 + fin.a}deg) translate(0,-50%)`;
      // niebla: lo lejano se oscurece
      grupos.current.forEach((el, i) => {
        if (!el) return;
        const dz = Math.abs(doorZ(i) - cam.z);
        el.style.setProperty('--sombra', String(Math.min(0.9, Math.max(0, (dz - 600) / 2400))));
      });
      finGrupo.current?.style.setProperty('--sombra', String(Math.min(0.85, Math.max(0, (Math.abs(ZEND - cam.z) - 700) / 2600))));
    };

    const measure = () => {
      persp = 0.9 * Math.min(window.innerWidth, 1.15 * window.innerHeight);
      if (stage.current) stage.current.style.perspective = `${persp}px`;
      motor.current?.resize(persp);
    };
    measure();
    puente.current = { apply, persp: () => persp };

    let introDone = false;
    // hasta que la persona elige (con o sin sonido) la intro espera; mientras, el 3D carga detrás
    let adentro = false;
    let intro: gsap.core.Timeline | null = null;
    let tl: gsap.core.Timeline | null = null;
    const ctx = gsap.context(() => {
      // 0 · la rendija se enciende y la puerta se abre sobre el pasillo
      intro = gsap
        .timeline({ paused: true, defaults: { ease: 'power3.out' } })
        .set([hojaL.current, hojaR.current], { xPercent: 0 })
        .set(rendija.current, { scaleY: 0, scaleX: 1, opacity: 1 })
        .set(negro.current, { autoAlpha: 1 })
        .set([lema.current, marca.current, pista.current, pregunta.current, botonSonido.current, nombre.current], { autoAlpha: 0 })
        // primero la pregunta, sola sobre negro, como el primer cuadro de un tráiler
        // solo opacidad y escala (sin desenfoque ni espaciado animado): no se traba
        .fromTo(pregunta.current, { autoAlpha: 0, scale: 1.06 }, { autoAlpha: 1, scale: 1, duration: 2.6, ease: 'power2.out' }, 0.4)
        .to(botonSonido.current, { autoAlpha: 1, duration: 0.8 }, 1.2)
        .to(pregunta.current, { autoAlpha: 0, scale: 0.98, duration: 1, ease: 'power2.in' }, 4.6)
        // luego la puerta de Antesala: el negro se va, el nombre y la rendija se encienden
        .call(
          () => {
            enNegro.current = false;
            motor.current?.pausa(false);
          },
          [],
          5.2,
        )
        .to(negro.current, { autoAlpha: 0, duration: 1.1, ease: 'power1.inOut' }, 5.4)
        .fromTo(nombre.current, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.9 }, 5.7)
        .to(rendija.current, { scaleY: 1, duration: 0.9, ease: 'power2.inOut' }, 5.8)
        .to(nombre.current, { autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 7.0)
        // y se abre sobre el pasillo
        .to(rendija.current, { scaleX: 6, duration: 0.5, ease: 'power2.in' }, 7.2)
        .add(() => sonido.current?.puerta(), 7.5)
        .to(hojaL.current, { xPercent: -101, duration: 1.4, ease: 'power3.inOut' }, 7.5)
        .to(hojaR.current, { xPercent: 101, duration: 1.4, ease: 'power3.inOut' }, 7.5)
        .to(rendija.current, { opacity: 0, duration: 0.6 }, 7.65)
        .fromTo(cam, { z: ZSTART + 260 }, { z: ZSTART, duration: 2.6, ease: 'power2.out', onUpdate: apply }, 7.5)
        .to(marca.current, { autoAlpha: 1, duration: 0.8 }, 8.3)
        .fromTo(lema.current, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1.2 }, 8.5)
        .to(pista.current, { autoAlpha: 1, duration: 0.8 }, 9.4)
        .add(() => {
          introDone = true;
        });

      // 1-2 · el recorrido (cada puerta: caminar, girar, abrir, mirar, volver)
      const t = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' }, onUpdate: apply });
      let at = 0;
      PUERTAS.forEach((_, i) => {
        const sd = side(i);
        const vh = window.innerHeight;
        // de frente, el recuerdo cabe en la pantalla (~80 % del ancho o ~70 % del alto) y queda un poco arriba del texto
        const mem = memoria();
        const d = Math.max(220, (DH * persp) / (0.8 * vh), (mem.w * persp) / (0.82 * window.innerWidth), (mem.h * persp) / (0.7 * vh));
        // caminar hasta la puerta
        t.to(cam, { z: doorZ(i), x: 0, y: 0, yaw: 0, duration: 8 }, at);
        at += 8;
        // girar: el recuerdo se arma muy despacio, panel por panel, desde fuera del pasillo
        // (pide bastante scroll para que se alcance a ver cómo encaja cada panel)
        t.to(cam, { yaw: 90 * sd, x: sd * (HW - d), y: DY + mem.h * 0.14, duration: 6 }, at);
        t.to(leaf[i]!, { a: 100, duration: 24, ease: 'sine.inOut' }, at + 1.5);
        const entra = at + 22;
        at += 25.5;
        t.to(cam, { x: sd * (HW - d * 0.86), duration: 6, ease: 'none' }, at);
        at += 6;
        // volver: el recuerdo se desarma y la cámara regresa al pasillo
        ventanas[i] = { a: entra, b: entra + 3, c: at, d: at + 2 };
        t.to(leaf[i]!, { a: 0, duration: 6, ease: 'power1.in' }, at + 0.5);
        t.to(cam, { yaw: 0, x: 0, y: 0, duration: 6 }, at + 1.5);
        at += 7.5;
      });
      // al fondo, la puerta doble se abre con la luz
      t.to(cam, { z: ZEND + 760, duration: 10 }, at);
      at += 10;
      tFin = at;
      t.to(fin, { a: 95, duration: 7 }, at);
      t.to(cam, { z: ZEND + 60, duration: 10, ease: 'power2.in' }, at + 3);
      t.to(brillo, { a: 1, duration: 5, ease: 'power1.in' }, at + 8);
      t.to({}, { duration: 5 }, at + 16);
      tl = t;
      linea = t;
    });

    let target = 0;
    let cur = 0;
    let raf = 0;
    // la animación sigue al scroll con un tope de velocidad: un deslizón fuerte (dedo, touchpad) ya no cruza
    // dos o tres puertas en medio segundo; cada puerta tarda al menos ~2 s en pasar (Jacobo, 2026-12-20:
    // "pasa súper rápido el scroll en las puertas y no deja verlas")
    const VEL = 26.6 / PASOS; // progreso por segundo
    let antes = 0;
    // fuera del pasillo (se bajó de golpe hasta la bienvenida) no hay tope: la escena salta a la luz final
    let fuera = false;
    // «Volver a las puertas»: un salto sin tope
    let saltar = false;
    const read = () => {
      const el = sec.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      target = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      fuera = r.bottom < window.innerHeight - 4 || r.top > 4;
    };
    const skip = (e?: Event) => {
      // tocar un botón no salta la intro; antes de entrar, solo el scroll la salta
      if (introDone || (e?.target instanceof Element && e.target.closest('button'))) return;
      if (e && !adentro) return;
      adentro = true;
      gsap.set(entrada.current, { autoAlpha: 0 });
      enNegro.current = false;
      motor.current?.pausa(false);
      intro?.progress(1);
      introDone = true;
    };
    entrarRef.current = (con: boolean) => {
      if (adentro) return;
      adentro = true;
      if (con) {
        sonido.current ??= new Sonido();
        sonido.current.activar();
        setConSonido(true);
      }
      gsap.to(entrada.current, { autoAlpha: 0, duration: 0.7, ease: 'power2.inOut' });
      gsap.delayedCall(0.6, () => {
        if (!introDone) intro?.play();
      });
    };
    const tick = () => {
      raf = 0;
      if (!introDone) {
        if (target > 0.002) skip();
        else return;
      }
      const ahora = performance.now();
      const dt = antes ? Math.min(0.1, (ahora - antes) / 1000) : 1 / 60;
      antes = ahora;
      const tope = VEL * dt;
      cur = fuera || saltar ? target : cur + Math.max(-tope, Math.min(tope, (target - cur) * 0.12));
      saltar = false;
      if (Math.abs(target - cur) < 0.0002) cur = target;
      tl?.progress(cur);
      if (cur !== target) raf = requestAnimationFrame(tick);
      else antes = 0;
    };
    volverRef.current = () => {
      const el = sec.current;
      if (!el) return;
      saltar = true;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + 2, behavior: 'instant' });
    };
    const onScroll = () => {
      read();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onResize = () => {
      measure();
      apply();
      onScroll();
    };
    read();
    cur = target;
    apply();
    if (target > 0.002) {
      skip();
      (tl as gsap.core.Timeline | null)?.progress(cur);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', skip);
    const el = sec.current;
    el?.addEventListener('pointerdown', skip);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', skip);
      el?.removeEventListener('pointerdown', skip);
      ctx.revert();
      sonido.current?.cerrar();
      sonido.current = null;
    };
  }, []);

  // el pasillo de recuerdos en 3D (three.js, aparte): solo con WebGL y fuera del modo ligero
  useEffect(() => {
    if (modo !== 'cine' || !hayWebGL()) return;
    let vivo = true;
    const css = world.current;
    void import('./recuerdos3d').then(({ crearEscena }) => {
      const cont = lienzo.current;
      if (!vivo || !cont) return;
      try {
        motor.current = crearEscena(cont, {
          fotos: PUERTAS.map((p) => p.img),
          puertas: PUERTAS.map((_, i) => ({ z: doorZ(i), side: side(i) })),
          HW,
          DY,
          H,
          ZSTART,
          ZEND,
          mem: memoria(),
          movil: window.innerWidth < 760,
        });
      } catch {
        return; // sin 3D queda la maqueta CSS
      }
      if (css) css.style.display = 'none';
      motor.current.pausa(enNegro.current);
      motor.current.resize(puente.current?.persp() ?? 900);
      puente.current?.apply();
    });
    return () => {
      vivo = false;
      motor.current?.dispose();
      motor.current = null;
      if (css) css.style.display = '';
    };
  }, [modo]);

  const largoInicio = ZSTART + 200 - (Z0 + D / 2);
  const largoFinal = LAST - D / 2 - ZEND;

  return (
    <div id="pasillo" className={s.root}>
      <section ref={sec} className={s.escena} style={{ height: ALTO }} aria-label="El pasillo">
        <div ref={stage} className={s.stage}>
          <div ref={lienzo} className={s.lienzo} aria-hidden="true" />
          <div ref={world} className={s.mundo}>
            {/* piso y techo */}
            <P w={HW * 2} h={ZSTART + 200 - ZEND} at={{ y: H / 2, z: (ZSTART + 200 + ZEND) / 2, rx: 90 }} className={s.piso} />
            <P w={HW * 2} h={ZSTART + 200 - ZEND} at={{ y: -H / 2, z: (ZSTART + 200 + ZEND) / 2, rx: -90 }} className={s.techo} />

            {/* tramo de entrada y tramo final, sin puertas */}
            {[-1, 1].map((sd) => (
              <div key={sd} className={s.grupo}>
                <Pared sd={sd} z={Z0 + D / 2 + largoInicio / 2} len={largoInicio} />
                <Pared sd={sd} z={LAST - D / 2 - largoFinal / 2} len={largoFinal} />
              </div>
            ))}

            {PUERTAS.map((p, i) => {
              const sd = side(i);
              const z = doorZ(i);
              const ry = -sd * 90;
              const tramo = (D - DW) / 2;
              return (
                <div
                  key={p.tipo}
                  ref={(el) => {
                    grupos.current[i] = el;
                  }}
                  className={s.grupo}
                >
                  {/* el cuarto: la foto detrás del hueco */}
                  <P w={760} h={860} at={{ x: sd * (HW + 320), y: DY, z, ry }} className={s.cuarto}>
                    <img src={p.img} alt="" loading={i < 2 ? 'eager' : 'lazy'} />
                  </P>
                  {/* la pared con el hueco de la puerta */}
                  <P w={tramo} h={H} at={{ x: sd * HW, z: z + DW / 2 + tramo / 2, ry }} className={s.pared} />
                  <P w={tramo} h={H} at={{ x: sd * HW, z: z - DW / 2 - tramo / 2, ry }} className={s.pared} />
                  <P w={DW} h={H - DH} at={{ x: sd * HW, y: -H / 2 + (H - DH) / 2, z, ry }} className={s.pared} />
                  <P w={DW + 26} h={DH + 13} at={{ x: sd * (HW - 2), y: DY - 6.5, z, ry }} className={s.marco} />
                  {/* la pared de enfrente */}
                  <Pared sd={-sd} z={z} len={D} />
                  {/* luz que se escapa: por la ranura y por debajo */}
                  <div
                    ref={(el) => {
                      fugas.current[i] = el;
                    }}
                    className={s.grupo}
                  >
                    <P w={3} h={DH - 24} at={{ x: sd * (HW - 2), y: DY, z: z + (sd < 0 ? -DW / 2 + 2 : DW / 2 - 2), ry }} className={s.fuga} />
                    <P w={90} h={DW} at={{ x: sd * (HW - 45), y: H / 2 - 1, z, rx: 90 }} className={s.fugaPiso} />
                  </div>
                  {/* la hoja (gira sobre la bisagra; el transform lo escribe el JS) */}
                  <div
                    ref={(el) => {
                      hojas.current[i] = el;
                    }}
                    className={`${s.plano} ${s.hoja3d}`}
                    style={{ width: DW, height: DH }}
                  >
                    <span className={s.pomo} />
                  </div>
                </div>
              );
            })}

            {/* el fondo: pared con la puerta doble y la luz detrás */}
            <div ref={finGrupo} className={s.grupo}>
              <P w={2400} h={1800} at={{ y: 0, z: ZEND - 400 }} className={s.luzFondo} />
              <P w={HW - EW / 2} h={H} at={{ x: -HW + (HW - EW / 2) / 2, z: ZEND }} className={s.pared} />
              <P w={HW - EW / 2} h={H} at={{ x: HW - (HW - EW / 2) / 2, z: ZEND }} className={s.pared} />
              <P w={EW} h={H - EH} at={{ y: -H / 2 + (H - EH) / 2, z: ZEND }} className={s.pared} />
              <div ref={finL} className={`${s.plano} ${s.hoja3d}`} style={{ width: EW / 2, height: EH }} />
              <div ref={finR} className={`${s.plano} ${s.hoja3d}`} style={{ width: EW / 2, height: EH }} />
              <P w={3} h={EH - 40} at={{ y: H / 2 - EH / 2, z: ZEND + 2 }} className={s.rendijaFin}>
                <div ref={finRendija} className={s.rendijaFinLuz} />
              </P>
            </div>
          </div>

          <div className={s.vineta} aria-hidden="true" />

          <div ref={marca} className={s.marca}>
            <AntesalaLogo symbolClassName="h-8 w-auto" wordClassName="text-[15px]" />
          </div>

          <div ref={lema} className={s.lema}>
            <h1>
              Esta es la <em>antesala.</em>
            </h1>
            <p className={s.respuesta}>Donde sus clientes conocen su lugar antes de ir.</p>
          </div>
          <div ref={negro} className={s.negro} aria-hidden="true" />
          {/* antes de empezar: con o sin sonido (y mientras tanto carga la escena) */}
          <div ref={entrada} className={s.entrada}>
            <AntesalaSymbol className={s.entradaSimbolo} />
            <p>Esta visita tiene sonido</p>
            <div className={s.entradaBotones}>
              <button type="button" className={s.entradaSi} onClick={() => entrarRef.current?.(true)}>
                <Volume2 aria-hidden className="size-4" strokeWidth={1.5} />
                Entrar con sonido
              </button>
              <button type="button" className={s.entradaNo} onClick={() => entrarRef.current?.(false)}>
                Entrar sin sonido
              </button>
            </div>
          </div>
          <div ref={pregunta} className={s.pregunta}>
            <h2>¿Y si sus clientes pudieran entrar antes de llegar?</h2>
          </div>
          <button
            ref={botonSonido}
            type="button"
            onClick={toggleSonido}
            aria-pressed={conSonido}
            className={s.sonido}
            aria-label={conSonido ? 'Silenciar' : 'Activar sonido'}
          >
            {conSonido ? <Volume2 aria-hidden className="size-4" strokeWidth={1.5} /> : <VolumeX aria-hidden className="size-4" strokeWidth={1.5} />}
            <span>{conSonido ? 'Silenciar' : 'Activar sonido'}</span>
          </button>
          <div ref={pista} className={s.pista} aria-hidden="true">
            <span className={s.pistaPc}>
              <Mouse aria-hidden className="size-4" strokeWidth={1.5} />
              Baje con el mouse para recorrer el pasillo
            </span>
            <span className={s.pistaMovil}>
              <ChevronsUp aria-hidden className="size-4" strokeWidth={1.5} />
              Deslice el dedo hacia arriba
            </span>
            <i />
          </div>

          {PUERTAS.map((p, i) => (
            <div
              key={p.tipo}
              ref={(el) => {
                textos.current[i] = el;
              }}
              className={s.texto}
            >
              <p className={s.kicker}>
                {p.tipo}
              </p>
              <h2>{p.frase}</h2>
              <p className={s.gana}>{p.gana}</p>
              <Link href={p.href} className={s.entrar}>
                Entrar a {p.demo} <em>→</em>
              </Link>
            </div>
          ))}

          <div ref={luz} className={s.luz} aria-hidden="true" />
          <div ref={finTxt} className={s.finTxt}>
            <p className={s.kicker}>Al fondo del pasillo</p>
            <h2>¿Qué hay detrás de la suya?</h2>
            <button type="button" className={s.volver} onClick={() => volverRef.current?.()}>
              <RotateCcw aria-hidden className="size-4" strokeWidth={1.5} />
              Volver a las puertas
            </button>
          </div>

          {/* la puerta de la intro */}
          <div ref={hojaL} className={`${s.hoja} ${s.hojaL}`} aria-hidden="true" />
          <div ref={hojaR} className={`${s.hoja} ${s.hojaR}`} aria-hidden="true" />
          <div ref={rendija} className={s.rendija} aria-hidden="true" />
          <div ref={nombre} className={s.nombre} aria-hidden="true">
            <AntesalaSymbol className={s.simbolo} />
            <span>Antesala</span>
          </div>
        </div>
      </section>

    </div>
  );
}
