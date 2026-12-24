/* eslint-disable @next/next/no-img-element -- fotos estáticas livianas en public/demo */
import type { Route } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';

import { AntesalaLogo } from '@/components/brand/AntesalaLogo';
import { PlanSvg } from '@/components/plan/PlanSvg';
import { Intro, INTRO_PREPAINT } from '@/components/producto/Intro';
import { TEMA_PREPAINT } from '@/components/producto/tema';
import { Nav, QuoteForm, RecorridoConAviso, ReplayIntro } from '@/components/producto/Interactivos';
import s from '@/components/producto/landing.module.css';
import a360 from '@/components/producto/antesala360.module.css';
import type { RecorridoData } from '@/components/producto/Recorrido';
import { Bienvenida } from '@/components/producto/Bienvenida';
import { Flujo } from '@/components/producto/Flujo';
import { GaleriaY360 } from '@/components/producto/GaleriaY360';
import { SavingsCalculator } from '@/components/producto/SavingsCalculator';
import { ANTESALA } from '@/lib/antesala';
import { mediaUrl } from '@/lib/media';
import { getHotelBundle } from '@/lib/content';
import { espacioPorSlug } from '@/lib/espacios';
import { getLoteo } from '@/lib/lotes';
import { getProyecto } from '@/lib/proyecto';
import { getSalon } from '@/lib/salon';
import { findLevel, formatArea, formatCOP, sortedLevels, unitPrice } from '@/lib/hotel';
import { routes } from '@/lib/routes';



const frameOf = (pts?: [number, number][]) => {
  if (!pts?.length) return { w: 0 };
  const xs = pts.map((p) => p[0]);
  return { w: Math.max(...xs) - Math.min(...xs) };
};

/** la misma nota bajo las demos y en el pie (antes decían cosas distintas) */
const DEMOS_NOTE = 'Niebla Alta, Cénit, Frailejón, Casa Almendro y La Pradera son ficticios. Imágenes ilustrativas.';

const photo = (key: string, w: 960 | 1600 = 960) => `/demo/${key}-${w}.webp`;

/** Firma de Mamut Herd (una tinta). */
function MamutMark({ className }: { className?: string }) {
  return (
    <svg viewBox="22 18 230 182" className={className} aria-hidden>
      <path
        fill="currentColor"
        d="M30 180 L30 104 C30 76 52 58 80 58 C98 58 110 66 118 76 C128 50 142 40 158 38 C160 32 163 28 168 25 C168 31 169 35 172 38 C194 42 206 60 206 88 L206 174 C206 188 194 194 186 186 C182 182 180 178 180 170 L180 104 C180 92 170 84 158 84 C146 84 135 92 135 104 L135 180 L105 180 L105 110 C105 98 96 90 84 90 C70 90 60 98 60 110 L60 180 Z"
      />
    </svg>
  );
}

/**
 * Lo que hacemos (2026-12-15, Jacobo): en la portada ya no van precios; cada servicio con su
 * ejemplo y "se cotiza". Del más sencillo (360°) al edificio completo en 3D. Los valores siguen
 * en lib/pricing.ts para las propuestas.
 */
const SERVICIOS: { t: string; d: string; ej?: { href: Route; label: string } }[] = [
  {
    t: 'Recorrido 360°',
    d: 'Su negocio visto por dentro, listo para Instagram, WhatsApp y Google Maps. Para restaurantes, cafés, gimnasios, consultorios y tiendas.',
    ej: { href: '/360' as Route, label: 'Ver Antesala 360°' },
  },
  {
    t: 'Página web',
    d: 'Portada, espacios, servicios, ubicación, políticas y reserva por WhatsApp, con su dominio. Para el lugar que no tiene página.',
    ej: { href: routes.hotel('frailejon'), label: 'Ver ejemplo' },
  },
  {
    t: 'Sus espacios, para escoger y reservar',
    d: 'Cada habitación o espacio con fotos, plano y precio, y el botón de reservar directo a su WhatsApp o su motor.',
    ej: { href: routes.hotel('niebla-alta'), label: 'Ver ejemplo' },
  },
  {
    t: 'Salón con montajes en 360°',
    d: 'El salón montado para boda, empresa o fiesta, sin ir. Con el plano, las fechas libres y la consulta por WhatsApp.',
    ej: { href: routes.salon('casa-almendro'), label: 'Ver ejemplo' },
  },
  {
    t: 'Espacios en 3D fotorrealista',
    d: 'Imágenes realistas de un espacio, aunque todavía no exista: para preventa, remodelaciones o categorías nuevas.',
    ej: { href: routes.proyecto('cenit'), label: 'Ver ejemplo' },
  },
  {
    t: 'Terreno o loteo en 3D',
    d: 'El terreno desde arriba: dónde queda cada domo, cabaña o lote, con su vista, su área y su precio.',
    ej: { href: routes.lotes('pradera'), label: 'Ver ejemplo' },
  },
  {
    t: 'El edificio completo en 3D',
    d: 'Su edificio o su proyecto modelado entero: se recorre por fuera, se escoge el piso y la unidad, y se ve lo vendido y lo disponible.',
  },
];

const FOUNDER_MSG = 'Hola, quiero ser hotel fundador de Antesala. Mi hotel es: ';

const FAQ = [
  {
    q: '¿Tengo que cambiar mi web?',
    a: 'No. La visita vive en una dirección propia (por ejemplo, visita.sulugar.com) y se enlaza desde su web, su Instagram o su WhatsApp. Solo se agrega un registro en su dominio.',
  },
  {
    q: '¿Y si no tengo página web?',
    a: 'Se la hacemos: portada, espacios, servicios, ubicación, políticas y reserva por WhatsApp, con su dominio. Puede empezar solo con la página y sumar la visita después.',
  },
  {
    q: '¿Funciona en celular?',
    a: 'Sí, se diseña primero para celular. Si un teléfono no puede con el 3D, sus clientes ven la misma información en lista: espacios, fotos y planos.',
  },
  {
    q: '¿Quién toma las fotos?',
    a: 'Podemos usar su material si tiene la calidad. El 360° con captura en sitio, la fotografía profesional y el dron se cotizan según su lugar.',
  },
  {
    q: '¿Qué pasa si cancelo?',
    a: 'Las condiciones de permanencia y salida quedan escritas en cada propuesta. Las fotos y planos que usted entregó siguen siendo suyos.',
  },
  { q: '¿Puedo actualizar las fotos?', a: 'Sí. Los cambios de precios o fotos están dentro de la mensualidad; un tipo de espacio nuevo se cotiza aparte.' },
  { q: '¿Sirve para glampings y constructoras?', a: 'Sí. En un glamping se muestra el mapa del terreno y cada domo o cabaña; en una constructora, la torre con sus apartamentos disponibles y vendidos.' },
  {
    q: '¿Mide las reservas?',
    a: 'La analítica básica mide visitas, espacios más vistos y clics en Reservar. Las reservas se cuentan en su motor o en su WhatsApp.',
  },
];

const DEMO_ORDER = ['niebla', 'cenit', 'frailejon', 'casa-almendro', 'pradera', 'colegio', 'universidad'];
const SALON_HREF = routes.salon('casa-almendro');

/**
 * La página de Antesala completa. En `/` abre con la intro y el edificio 3D (el recorrido);
 * en la portada nueva (D-122) abre con el pasillo de puertas (`pasillo`) y sigue igual.
 */
export async function Landing({ pasillo }: { pasillo?: ReactNode } = {}) {
  const niebla = await getHotelBundle(ANTESALA.demoSlug);
  // Akuare (edificio real) no se muestra: no hay permiso del edificio (2026-11-28). La ruta sigue, sin enlazar
  const frailejon = await getHotelBundle('frailejon');
  const almendro = await getSalon('casa-almendro');
  const pradera = await getLoteo('pradera');
  // el colegio de ejemplo (2026-12-20, D-128: público en «Demos»)
  const colegio = await espacioPorSlug('colegio-demo');
  const universidad = await espacioPorSlug('universidad-demo');
  // Cénit volvió a las demos (2026-12-09): habitaciones de hotel para invertir, con recorrido guiado
  const cenit = await getHotelBundle('cenit');
  const cenitP = await getProyecto('cenit');

  // la unidad del recorrido: la suite con balcón del piso 5 de Niebla Alta
  let recorrido: RecorridoData | null = null;
  if (niebla) {
    const { hotel } = niebla;
    const unit = hotel.units.find((u) => u.id === '502') ?? hotel.units.find((u) => u.viewPremiumCOP) ?? hotel.units[0]!;
    const plan = niebla.plans[unit.plan];
    const level = findLevel(hotel, unit.levelId);
    const price = unitPrice(unit) ?? 0;
    if (plan && level) {
      recorrido = {
        hotelName: hotel.name,
        floors: hotel.site.building?.floors ?? hotel.levels.length,
        hlFloor: level.order,
        hlUnit: 1,
        widthM: frameOf(hotel.site.building?.footprint).w,
        heightM: (hotel.site.building?.floors ?? 6) * (hotel.site.building?.floorHeightM ?? 3),
        unitName: unit.name,
        unitHref: routes.unidad(hotel.slug, unit.id),
        levelName: level.name,
        view: 'vista a los cerros',
        area: formatArea(unit.areaM2),
        basePrice: formatCOP(unit.basePriceCOP ?? price),
        premium: formatCOP(unit.viewPremiumCOP ?? 0),
        total: formatCOP(price),
        plan,
        planSpaces: unit.spaces.map((sp) => ({
          id: sp.id,
          name: sp.name,
          areaM2: sp.areaM2,
          href: routes.espacio(hotel.slug, unit.id, sp.id),
          outdoor: sp.type === 'balcon' || sp.type === 'terraza',
        })),
        // el dormitorio en 360° (el mismo de la demo) y la sala en foto, al lado: el que tiene el
        // mouse encima se abre (Jacobo, 2026-12-10, antes eran el 360° y cuatro fotos)
        pano: { src: '/demo/suite-dormitorio-360.jpg', label: 'Dormitorio' },
        photos: [{ key: 'suite-sala', label: 'Sala', src: photo('suite-sala') }],
        // la reserva en cada tipo de lugar, con los datos de cada demo (regla 9)
        reservas: [
          {
            id: 'hotel',
            tab: 'Hotel',
            kicker: `${hotel.name} · hotel ficticio`,
            title: unit.name,
            sub: `${level.name} · vista a los cerros`,
            rows: [
              ['Tarifa base', formatCOP(unit.basePriceCOP ?? price)],
              ['Piso alto con vista', `+ ${formatCOP(unit.viewPremiumCOP ?? 0)}`],
            ],
            totalLabel: 'Por noche',
            total: formatCOP(price),
            cta: 'Reservar en la demo',
            href: routes.unidad(hotel.slug, unit.id),
            note: 'Va a su motor de reservas o a su WhatsApp, sin intermediarios.',
          },
          ...(cenitP
            ? (() => {
                const u = [...cenitP.units].filter((x) => x.status === 'disponible').sort((a, b) => a.priceCOP - b.priceCOP)[0];
                if (!u) return [];
                return [
                  {
                    id: 'preventa',
                    tab: 'Preventa',
                    kicker: `${cenitP.name} · proyecto ficticio`,
                    title: `${cenitP.tipos[u.tipo]!.name} ${u.id}`,
                    sub: `Piso ${u.floor} · vista ${u.view.toLowerCase()}`,
                    rows: [
                      ['Área', formatArea(u.areaM2)],
                      ['Cuota inicial (30 %)', formatCOP(Math.round(u.priceCOP * 0.3))],
                    ] as [string, string][],
                    totalLabel: 'Precio de venta',
                    total: formatCOP(u.priceCOP),
                    cta: 'Separar en la demo',
                    href: routes.proyecto('cenit'),
                    note: 'La separación llega a la sala de ventas por WhatsApp.',
                  },
                ];
              })()
            : []),
          ...(almendro?.montajes[0]
            ? [
                {
                  id: 'salon',
                  tab: 'Salón',
                  kicker: `${almendro.name} · salón ficticio`,
                  title: `Montaje de ${almendro.montajes[0].name.toLowerCase()}`,
                  sub: almendro.montajes[0].capacity,
                  rows: [
                    ['Incluye', `${almendro.montajes[0].includes.length} elementos del montaje`],
                    ['Fecha', 'Se escoge en el calendario'],
                  ] as [string, string][],
                  totalLabel: 'Desde',
                  total: formatCOP(almendro.montajes[0].priceFrom),
                  cta: 'Consultar la fecha en la demo',
                  href: SALON_HREF,
                  note: 'La consulta llega con fecha e invitados a su WhatsApp.',
                },
              ]
            : []),
        ],
      };
    }
  }

  const demos = [
    niebla
      ? {
          key: 'niebla',
          // su fachada de ladrillo (Higgsfield desde su propio 3D, D-070) y, al pasar, la sala de la
          // suite 402: la planta no daba ganas de entrar (Jacobo, 2026-11-25). Fotos de Niebla Alta,
          // no las de la página (otro edificio): la tarjeta tiene que mostrar el mismo hotel (regla 9)
          img: photo('niebla-fachada'),
          imgHover: photo('niebla-sala'),
          imgAlt: 'Fachada de ladrillo de Niebla Alta en una calle de Bogotá (imagen ilustrativa)',
          // su propia planta (no la foto de la página de Antesala): piso 5 con libres y ocupadas
          art: (() => {
            const lv = sortedLevels(niebla.hotel).find((l) => l.id === '5') ?? sortedLevels(niebla.hotel).at(-1);
            const geo = lv?.plan ? niebla.plans[lv.plan] : undefined;
            if (!lv || !geo) return null;
            return (
              <div className={s.planArt} style={{ ['--r' as string]: (geo.width / geo.height).toFixed(3) }}>
                <PlanSvg
                  geometry={geo}
                  variant="thumb"
                  title={`Planta del ${lv.name.toLowerCase()} de ${niebla.hotel.name}`}
                  spaces={niebla.hotel.units
                    .filter((u) => u.levelId === lv.id)
                    .map((u) => ({
                      id: u.id,
                      name: u.name,
                      href: routes.unidad(niebla.hotel.slug, u.id),
                      status: u.occupied ? ('ocupada' as const) : ('libre' as const),
                    }))}
                />
                <span>Planta del {lv.name.toLowerCase()} · libres y ocupadas</span>
              </div>
            );
          })(),
          badge: 'Apartahotel · Bogotá',
          name: 'Niebla Alta',
          text: `${niebla.hotel.units.length} habitaciones en ${niebla.hotel.levels.length} pisos: estudios, suites y un penthouse. Elija piso, habitación y espacio.`,
          href: routes.hotel(niebla.hotel.slug),
        }
      : null,
    frailejon
      ? {
          key: 'frailejon',
          // la foto aérea de dron (el mapa del terreno) y, al pasar, un domo por fuera (D-101)
          img: photo('frailejon-aereo'),
          imgHover: photo('frailejon-domo'),
          imgAlt: 'Frailejón visto desde arriba: los domos, la carpa y la cabaña frente al embalse de Tominé (imagen ilustrativa)',
          art: null,
          badge: 'Glamping · domos · Tominé',
          name: frailejon.hotel.name,
          text: 'Domos, una carpa y una cabaña frente al embalse de Tominé: se elige el alojamiento en el mapa del terreno y se entra a verlo por dentro.',
          href: routes.hotel('frailejon'),
        }
      : null,
    cenit
      ? {
          key: 'cenit',
          // la torre de noche y, al pasar, una suite por dentro
          img: photo('cenit-noche'),
          imgHover: photo('cenit-habitacion'),
          imgAlt: 'Cénit: torre de quince pisos iluminada de noche en Bogotá (imagen ilustrativa)',
          art: null,
          badge: 'Preventa · habitaciones de hotel · Bogotá',
          name: cenit.hotel.name,
          text: `${cenit.hotel.units.length} habitaciones de hotel para invertir en una torre de quince pisos: se recorre la torre, se escoge el piso y la unidad, y se separa.`,
          // un solo Cénit (D-111): se entra a la preventa; el recorrido guiado al lado
          href: routes.proyecto('cenit'),
          second: { label: 'Recorrer la torre', href: routes.guiada('cenit') },
        }
      : null,
    almendro
      ? {
          key: 'casa-almendro',
          // la fachada de la hacienda y, al pasar, el salón montado para boda (sacado de su propio 360°)
          img: photo('casa-almendro-fachada'),
          imgHover: photo('casa-almendro-boda'),
          imgAlt: 'Casa Almendro: hacienda de teja con corredor y jardín en Chía (imagen ilustrativa)',
          art: null,
          badge: 'Salón de eventos · Chía',
          name: almendro.name,
          text: 'Una hacienda para bodas, eventos de empresa y fiestas: se ve el salón montado de cada forma, el plano con la terraza y el jardín, y las fechas libres.',
          href: SALON_HREF,
        }
      : null,
    pradera
      ? {
          key: 'pradera',
          // el loteo con el estado de cada lote y, al pasar, la ficha de un lote abierta
          img: photo('pradera-plano'),
          imgHover: photo('pradera-ficha'),
          imgAlt: 'La Pradera: plano del loteo con los lotes disponibles, separados y vendidos (imagen ilustrativa)',
          art: null,
          badge: 'Lotes campestres · Sopó',
          name: pradera.name,
          text: `${pradera.lots.length} lotes alrededor de un lago y una casa club: se mira el loteo desde arriba, se escoge el lote por su vista, su área y su precio, y se separa.`,
          href: routes.lotes('pradera'),
        }
      : null,
    colegio
      ? {
          key: 'colegio',
          // la maqueta del colegio levantada y, al pasar, su planta (las dos sacadas de su propia página)
          img: photo('colegio-maqueta'),
          imgHover: photo('colegio-plano'),
          imgAlt: `${colegio.nombre}: maqueta del colegio con salones, coliseo, patio y canchas (imagen ilustrativa)`,
          art: null,
          badge: `Colegio · ${colegio.ciudad}`,
          name: colegio.nombre,
          text: `La página que el colegio le manda a cada familia que pregunta: escoge la etapa de su hijo, recorre ${colegio.zonas.length} espacios en 3D, ve cómo es un día y agenda la visita.`,
          href: routes.lugar(colegio.slug),
        }
      : null,
    universidad
      ? {
          key: 'universidad',
          img: photo('universidad-prado'),
          imgHover: photo('universidad-gesell'),
          imgAlt: `${universidad.nombre}: el campus con el espejo de agua y los edificios (imagen ilustrativa)`,
          art: null,
          badge: `Universidad · ${universidad.ciudad}`,
          name: universidad.nombre,
          text: `La página de un programa para el aspirante que está decidiendo: ve el campus entero, entra a ${Object.keys(universidad.medios).length} espacios en 360°, mira qué vive en cada etapa de la carrera y agenda la visita.`,
          href: routes.lugar(universidad.slug),
        }
      : null,
  ]
    .filter((d) => d !== null)
    // los ficticios primero (del más chico al más grande) y Akuare, que es de prueba, al final
    .sort((a, b) => DEMO_ORDER.indexOf(a.key) - DEMO_ORDER.indexOf(b.key));

  // las secciones van en variables: la portada nueva las ordena distinto (2026-12-20)
  const paraQuien = (
  <>
        {/* Para quién (2026-12-05): la visita antes de llegar sirve a cualquier lugar que se vende o se reserva */}
        <section className={`${s.blk} ${s.alt}`} id="para-quien">
          <div className={s.wrap}>
            <div className={`${s.secHead} ${s.reveal}`}>
              <div className={s.kicker}>Para quién</div>
              <h2>Para cualquier lugar que se conoce antes de llegar.</h2>
            </div>
            <div className={`${s.forWho} ${s.reveal}`}>
              <article>
                <h3>Hoteles y glampings</h3>
                <p>Que el huésped escoja su habitación o su domo viéndolo, y reserve directo.</p>
                <div className={s.forWhoActs}>
                  <Link className={`${s.btn} ${s.solid}`} href={routes.hotel(ANTESALA.demoSlug)} target="_blank" rel="noopener">
                    Niebla Alta <span className={s.arr}>→</span>
                  </Link>
                  <Link className={s.btn} href={routes.hotel('frailejon')} target="_blank" rel="noopener">
                    Frailejón <span className={s.arr}>→</span>
                  </Link>
                </div>
              </article>
              <article>
                <h3>Proyectos en preventa</h3>
                <p>Que el comprador recorra la torre antes de que exista y separe su unidad.</p>
                <div className={s.forWhoActs}>
                  {/* el recorrido guiado de la torre (2026-12-09) */}
                  <Link className={`${s.btn} ${s.solid}`} href={routes.guiada('cenit')} target="_blank" rel="noopener">
                    Recorrer Cénit <span className={s.arr}>→</span>
                  </Link>
                  <Link className={s.btn} href={routes.proyecto('cenit')} target="_blank" rel="noopener">
                    Escoger unidad <span className={s.arr}>→</span>
                  </Link>
                </div>
              </article>
              <article>
                <h3>Salones y eventos</h3>
                <p>Que quien organiza vea el salón montado antes de visitarlo.</p>
                <div className={s.forWhoActs}>
                  <Link className={`${s.btn} ${s.solid}`} href={SALON_HREF} target="_blank" rel="noopener">
                    Casa Almendro <span className={s.arr}>→</span>
                  </Link>
                  <a
                    className={s.btn}
                    href={`https://wa.me/${ANTESALA.whatsapp}?text=${encodeURIComponent('Hola, me interesa Antesala para un salón de eventos.')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Escríbanos <span className={s.arr}>→</span>
                  </a>
                </div>
              </article>
            </div>
          </div>
        </section>
  </>
);
  const s360 = (
  <>
        {/* Antesala 360° (2026-12-11): el producto rápido y económico para locales, antes de las demos */}
        <section className={s.blk} id="antesala-360">
          <div className={`${s.wrap} ${a360.enPortada}`}>
            <div className={s.reveal}>
              <div className={s.kicker}>Antesala 360°</div>
              <h2 style={{ marginTop: 22 }}>Su negocio, visto por dentro.</h2>
              <p className={s.lead}>
                Para restaurantes, cafés, gimnasios, consultorios y tiendas: un recorrido 360° listo para Instagram, WhatsApp y Google Maps, en pocos días y con un solo pago.
              </p>
              <div className={s.forWhoActs} style={{ marginTop: 28 }}>
                <Link className={`${s.btn} ${s.solid}`} href="/360">
                  Ver Antesala 360° <span className={s.arr}>→</span>
                </Link>
              </div>
            </div>
            <div className={`${a360.arcoPortada} ${s.reveal}`}>
              <div className={a360.arco}>
                <img src={mediaUrl('niebla-alta', 'media/fotos/penthouse-601/sala-amplia.jpg')} alt="Salón de un lugar de ejemplo (imagen ilustrativa)" width={800} height={1000} loading="lazy" />
              </div>
            </div>
          </div>
        </section>
  </>
);
  const demosSec = (
  <>
        {/* 3 · Demos */}
        <section className={`${s.blk} ${s.alt}`} id="demos">
          <div className={s.wrap}>
            <div className={`${s.secHead} ${s.reveal}`}>
              <div className={s.kicker}>Demos</div>
              <h2>Pruébelo usted.</h2>
              <p className={s.lead}>Entre a los lugares de ejemplo como lo haría su cliente.</p>
            </div>
            <div className={`${s.demoCards} ${s.reveal}`}>
              {demos.map((d, i) => [
                <article key={d.key} className={`${s.dcard} ${s.featured} ${i % 2 ? s.featuredAlt : ''}`}>
                  <div className={s.ph}>
                    {d.img ? <img src={d.img} alt={d.imgAlt} width={960} height={600} loading="lazy" /> : d.art}
                    {'imgHover' in d && d.imgHover ? (
                      <img className={s.phHover} src={d.imgHover} alt="" aria-hidden width={960} height={600} loading="lazy" />
                    ) : null}
                    <span className={s.tag}>Demo</span>
                  </div>
                  <div className={s.dbody}>
                    <span className={s.badge}>{d.badge}</span>
                    <h3 style={{ marginTop: 10 }}>{d.name}</h3>
                    <p>{d.text}</p>
                    {/* la demo en otra pestaña: la página de Antesala queda abierta (Jacobo, 2026-11-15) */}
                    <div className={s.forWhoActs}>
                      <Link className={`${s.btn} ${s.solid}`} href={d.href} target="_blank" rel="noopener">
                        Entrar <span className={s.arr}>→</span>
                      </Link>
                      {'second' in d && d.second ? (
                        <Link className={s.btn} href={d.second.href} target="_blank" rel="noopener">
                          {d.second.label} <span className={s.arr}>→</span>
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </article>,
              ])}
              <article className={`${s.dcard} ${s.yours}`}>
                <div className={s.dbody} style={{ justifyContent: 'center' }}>
                  <h3>
                    Su lugar
                    <br />
                    aquí
                  </h3>
                  <p className={s.it} style={{ fontSize: 20, color: 'var(--luz)' }}>
                    ¿Cómo se vería su lugar?
                  </p>
                  {/* los pasos de "Cómo trabajamos", en corto: llenan la tarjeta sin inventar nada */}
                  <ol className={s.yoursSteps}>
                    <li>Nos manda fotos y planos, o los capturamos.</li>
                    <li>Armamos su recorrido 3D.</li>
                    <li>Lo revisa y sale publicado.</li>
                  </ol>
                  <a className={s.btn} href="#cotizar">
                    Cotizar <span className={s.arr}>→</span>
                  </a>
                </div>
              </article>
            </div>
            <p className={s.fict}>{DEMOS_NOTE}</p>
          </div>
        </section>
  </>
);
  const paraSu = (
  <>
        {/* 4 · Para su lugar */}
        <section className={`${s.blk} ${s.ivory}`} id="para-su-hotel">
          <div className={s.wrap}>
            {/* el titular y, al lado, el mismo dormitorio en foto y en 360° (Jacobo, 2026-12-21) */}
            <div className={`${s.paraHead} ${s.reveal}`}>
              <div className={s.secHead}>
                <div className={s.kicker}>Para su lugar</div>
                <h2>Lo que una galería no alcanza a explicar.</h2>
                <p className={s.lead}>Para lugares que venden o reservan espacios distintos entre sí.</p>
              </div>
              <GaleriaY360 foto={photo('suite-dormitorio', 1600)} pano="/demo/suite-dormitorio-360.jpg" espacio="Dormitorio" />
            </div>
            {/* cada razón con su dibujo: la comisión, dos categorías lado a lado y la ventana exacta */}
            <div className={`${s.three} ${s.razones} ${s.reveal}`}>
              <div>
                <div className={s.razonVis} aria-hidden="true">
                  <div className={s.canal} data-off>
                    <span>Por una plataforma</span>
                    <b>15 % de comisión</b>
                  </div>
                  <div className={s.canal}>
                    <span>Directo a su WhatsApp o su motor</span>
                    <b>Sin comisión</b>
                  </div>
                </div>
                <span className={s.n}>i.</span>
                <h3>Más reservas directas</h3>
                <p>
                  El botón de reservar lleva a su motor o a su WhatsApp. Las plataformas cobran comisión por cada reserva; la que entra por
                  su canal no paga a nadie en el medio.
                </p>
                <span className={s.src}>En Booking, la comisión suele rondar el 15 %.</span>
              </div>
              <div>
                <div className={s.razonVis} aria-hidden="true">
                  <div className={s.cats}>
                    <div className={s.cat}>
                      <i />
                      <span>Estudio</span>
                    </div>
                    <div className={s.cat} data-grande>
                      <i />
                      <span>Suite</span>
                    </div>
                  </div>
                </div>
                <span className={s.n}>ii.</span>
                <h3>Categorías que se entienden</h3>
                <p>Estudio o suite, domo o cabaña, apartamento tipo A o B: viéndolos, sus clientes entienden la diferencia y eligen lo que quieren pagar.</p>
              </div>
              <div>
                <div className={s.razonVis} aria-hidden="true">
                  <div className={s.fachada}>
                    {Array.from({ length: 20 }, (_, k) => (
                      <i key={k} data-luz={k === 4 || undefined} />
                    ))}
                    <span>Piso alto · esquina</span>
                  </div>
                </div>
                <span className={s.n}>iii.</span>
                <h3>El espacio exacto</h3>
                <p>El piso alto, la vista, la esquina. Lo que antes se pedía por chat ahora se elige en el recorrido, y puede tener su propio valor.</p>
              </div>
            </div>

            {/* la calculadora de comisión es solo de hoteles: la portada nueva habla de cualquier lugar (Jacobo 2026-12-17) */}
            {pasillo ? null : (
              <div className={`${s.calc} ${s.reveal}`}>
                <div className={s.kicker}>Haga la cuenta</div>
                <h3 style={{ margin: '18px 0 28px', fontSize: 24 }}>La comisión que deja de pagar.</h3>
                <SavingsCalculator />
              </div>
            )}
          </div>
        </section>
  </>
);
  const webSec = (
  <>
        {/* Página web (Jacobo, 2026-12-21): sección aparte, con más peso, y dicho que la hace Mamut Herd */}
        <section className={`${s.blk} ${s.alt}`} id="pagina-web">
          <div className={`${s.wrap} ${s.webSec}`}>
            <div className={s.reveal}>
              <div className={s.mk}>
                <MamutMark className="h-auto w-[48px]" />
                <span>
                  Un servicio de
                  <br />
                  {ANTESALA.brandOwner}
                </span>
              </div>
              <div className={s.kicker} style={{ marginTop: 34 }}>
                ¿Su lugar no tiene página web?
              </div>
              <h2 style={{ marginTop: 22 }}>Se la hacemos.</h2>
              <p className={s.lead}>
                La hace {ANTESALA.brandOwner}, la casa detrás de Antesala. Puede empezar solo con la página y sumar la visita cuando quiera.
              </p>
            </div>
            <ul className={`${s.webLista} ${s.reveal}`}>
              <li>
                <b>Portada con su lugar</b>
                <span>Lo primero que ve su cliente, con sus fotos.</span>
              </li>
              <li>
                <b>Sus espacios y precios</b>
                <span>Cada habitación, cabaña o salón con su ficha.</span>
              </li>
              <li>
                <b>Servicios y zonas comunes</b>
                <span>Lo que tiene su lugar, sin buscarlo en chats.</span>
              </li>
              <li>
                <b>Ubicación y políticas</b>
                <span>Cómo llegar, horarios y condiciones.</span>
              </li>
              <li>
                <b>Reserva directa por WhatsApp</b>
                <span>El mensaje sale escrito; usted solo responde.</span>
              </li>
              <li>
                <b>Con su dominio</b>
                <span>Su nombre en la dirección, no el nuestro.</span>
              </li>
            </ul>
          </div>
        </section>
  </>
);
  const como = (
  <>
        {/* 5 · Cómo trabajamos */}
        <section className={s.blk} id="como">
          <div className={s.wrap}>
            <div className={`${s.secHead} ${s.reveal}`}>
              <div className={s.kicker}>Cómo trabajamos</div>
              <h2>De su lugar a su visita.</h2>
            </div>
            <Flujo
              pasos={[
                ['Vemos', 'Su lugar y cómo lo vende.'],
                ['Capturamos', 'Fotos, 360° y planos, o su material.'],
                ['Producimos', 'Cada espacio en fotos, 360° y 3D.'],
                ['Publicamos', 'Usted lo aprueba antes de salir.'],
                ['Mantenemos', 'Alojamiento, cambios y soporte.'],
              ]}
            />
            <div className={`${s.need} ${s.reveal}`}>
              <div>
                <h3>Qué necesitamos de su lugar</h3>
                <p className={s.lead} style={{ fontSize: 21 }}>
                  No movemos su web ni su correo. La visita se suma a lo que ya tiene.
                </p>
                <p className={s.needNota}>
                  <b>¿Ya tiene modelos 3D, renders o planos?</b> No empezamos de cero: con lo que tenga construimos la experiencia. Y si no tiene nada, también.
                </p>
              </div>
              <ul>
                <li>Planos o medidas, si los tiene. No son obligatorios: si no, los levantamos.</li>
                <li>Sus modelos 3D o renders, si ya existen.</li>
                <li>Entrar a tomar fotos, o las suyas.</li>
                <li>Su logo y sus colores.</li>
                <li>Su WhatsApp o su motor de reservas.</li>
                <li>Acceso a su dominio.</li>
              </ul>
            </div>
          </div>
        </section>
  </>
);
  const precios = (
  <>
        {/* 6 · Lo que hacemos (2026-12-15): sin precios en la portada, cada servicio con su ejemplo y "se cotiza" */}
        <section className={`${s.blk} ${s.alt}`} id="precios">
          <div className={s.wrap}>
            <div className={`${s.secHead} ${s.reveal}`}>
              <div className={s.kicker}>Lo que hacemos</div>
              <h2>Desde un 360° hasta su edificio en 3D.</h2>
              <p className={s.lead}>Cada lugar es distinto: le armamos una propuesta con lo que necesita. Un pago para armarlo y una mensualidad para mantenerlo.</p>
            </div>

            <ol className={`${s.servicios} ${s.reveal}`}>
              {SERVICIOS.map((x, i) => (
                <li key={x.t} className={s.servicio}>
                  <div className={s.servicioTop}>
                    <span className={s.servicioN}>{String(i + 1).padStart(2, '0')}</span>
                    <span className={s.cotiza}>Se cotiza</span>
                  </div>
                  <h3>{x.t}</h3>
                  <p>{x.d}</p>
                  {x.ej ? (
                    <Link className={s.servicioEj} href={x.ej.href} target="_blank" rel="noopener">
                      {x.ej.label} <span className={s.arr}>→</span>
                    </Link>
                  ) : (
                    <span className={`${s.servicioEj} ${s.pronto}`}>Ejemplo muy pronto</span>
                  )}
                </li>
              ))}
              <li className={s.founder}>
                <span className={s.starTag}>Piloto fundador</span>
                <h3>Buscamos los primeros 3 lugares.</h3>
                <ul>
                  <li>Un súper descuento de fundador en lo que elija</li>
                  <li>A cambio, lo mostramos como caso y compartimos los resultados</li>
                </ul>
                <a
                  className={`${s.btn} ${s.solid}`}
                  href={`https://wa.me/${ANTESALA.whatsapp}?text=${encodeURIComponent(FOUNDER_MSG)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Quiero ser fundador <span className={s.arr}>→</span>
                </a>
              </li>
            </ol>

            <div className={`${s.forWhoActs} ${s.reveal}`} style={{ marginTop: 36 }}>
              <a className={`${s.btn} ${s.solid}`} href="#cotizar">
                Pedir mi cotización <span className={s.arr}>→</span>
              </a>
            </div>

            <ul className={`${s.conditions} ${s.reveal}`}>
              <li>Pago 50 % al aprobar la propuesta y 50 % al entregar.</li>
              <li>El plazo de entrega depende de lo que se haga y se acuerda en la propuesta.</li>
            </ul>
          </div>
        </section>
  </>
);

  return (
    <div className={`${s.root} marca-antesala`}>
      {/* antes de pintar: decide si hay intro y tapa la página desde el primer cuadro */}
      {pasillo ? null : <script dangerouslySetInnerHTML={{ __html: INTRO_PREPAINT }} />}
      <script dangerouslySetInnerHTML={{ __html: TEMA_PREPAINT }} />
      {pasillo ? null : <Intro />}
      <Nav aparecerDespues={pasillo ? 'pasillo' : undefined} />

      <main id="top">
        {pasillo ?? (recorrido ? <RecorridoConAviso data={recorrido} /> : null)}

        {pasillo ? (
          // portada nueva: la luz del pasillo se vuelve la bienvenida y la página se lee como una historia
          // (qué es, pruébelo, por qué sirve, cómo trabajamos, lo que hacemos); "Para quién" repetía las demos
          <>
            <Bienvenida />
            {demosSec}
            {paraSu}
            {webSec}
            {como}
            {precios}
            {s360}
          </>
        ) : (
          <>
            {paraQuien}
            {/* "Así se entra" (Pelicula) se quitó: Jacobo no le vio razón de ser (D-073). El componente sigue en el repo. */}

            {s360}
            {demosSec}
            {paraSu}
            {webSec}
            {como}
            {precios}
          </>
        )}

        {/* 7 · Clientes: oculta hasta el primer caso real */}

        {/* 8 · Mamut Herd */}
        <section className={`${s.blk} ${s.alt}`} id="mamut" style={{ borderTop: '1px solid var(--line-2)' }}>
          <div className={`${s.wrap} ${s.mamut}`}>
            <div className={s.reveal}>
              <div className={s.mk}>
                <MamutMark className="h-auto w-[62px]" />
                <span>
                  Un producto de
                  <br />
                  {ANTESALA.brandOwner}
                </span>
              </div>
              <h2>Hecho por {ANTESALA.brandOwner}.</h2>
              <p className={s.lead}>Una casa de productos digitales que también ayuda a empresas pequeñas a crecer. Antesala es uno de sus productos.</p>
            </div>
            <div className={s.reveal}>
              <div className={s.who}>
                <div className={s.kicker} style={{ marginBottom: 18 }}>
                  Quién lo hace
                </div>
                <b>JACOBO LÓPEZ</b>
                <span>Bogotá, Colombia. Diseña y desarrolla Antesala y acompaña cada implementación de principio a fin.</span>
              </div>
            </div>
          </div>
        </section>

        {/* 9 · Preguntas */}
        <section className={`${s.blk} ${s.ivory}`} id="preguntas">
          <div className={s.wrap}>
            <div className={`${s.secHead} ${s.reveal}`}>
              <div className={s.kicker}>Preguntas</div>
              <h2>Lo que suelen preguntar.</h2>
            </div>
            <div className={`${s.faq} ${s.reveal}`}>
              {FAQ.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 10 · Cotización */}
        <section className={s.blk} id="cotizar">
          <div className={`${s.wrap} ${s.quote}`}>
            <div className={s.reveal}>
              <div className={s.kicker}>Cotización</div>
              <h2 style={{ marginTop: 22 }}>¿Cómo se vería su lugar?</h2>
              <p className={s.lead}>Cuéntenos de su lugar y le respondemos con una propuesta.</p>
              <div className={s.contact}>
                <span>
                  <span className={s.tiny} style={{ display: 'block', marginBottom: 4 }}>
                    WhatsApp
                  </span>
                  <a href={`https://wa.me/${ANTESALA.whatsapp}`} target="_blank" rel="noopener noreferrer">
                    +57 322 273 6749
                  </a>
                </span>
                <span>
                  <span className={s.tiny} style={{ display: 'block', marginBottom: 4 }}>
                    Correo
                  </span>
                  <a href={`mailto:${ANTESALA.email}`}>{ANTESALA.email}</a>
                </span>
              </div>
            </div>
            <div className={s.reveal}>
              <QuoteForm whatsapp={ANTESALA.whatsapp} email={ANTESALA.email} />
            </div>
          </div>
        </section>
      </main>

      {/* 11 · Pie */}
      <footer className={s.footer}>
        <div className={s.wrap}>
          <div className={s.foot}>
            <div>
              <AntesalaLogo tone="oscuro" symbolClassName="h-11 w-auto" wordClassName="text-base" />
              <p className={s.tiny} style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8, letterSpacing: '0.22em', textTransform: 'uppercase' }}>
                <MamutMark className="h-auto w-5" />
                Un producto de {ANTESALA.brandOwner}
              </p>
            </div>
            <nav className={s.footNav} aria-label="Pie de página">
              <a href={pasillo ? '#pasillo' : '#recorrido'}>Recorrido</a>
              <a href="#precios">Precios</a>
              <a href="#demos">Demos</a>
              <Link href="/360">Antesala 360°</Link>
              <a href="#cotizar">Cotizar</a>
              <a href="#mamut">{ANTESALA.brandOwner}</a>
              <ReplayIntro />
            </nav>
          </div>
          <div className={`${s.legal} ${s.tiny}`}>
            <span>
              © 2026 {ANTESALA.company} · {ANTESALA.city}
            </span>
            <span>{DEMOS_NOTE}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
