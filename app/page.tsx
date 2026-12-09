/* eslint-disable @next/next/no-img-element -- fotos estáticas livianas en public/demo */
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';

import { AntesalaLogo } from '@/components/brand/AntesalaLogo';
import { PlanSvg } from '@/components/plan/PlanSvg';
import { Intro, INTRO_PREPAINT } from '@/components/producto/Intro';
import { TEMA_PREPAINT } from '@/components/producto/tema';
import { PriceCalculator } from '@/components/producto/PriceCalculator';
import { cop, PRICING } from '@/lib/pricing';
import { Nav, QuoteForm, RecorridoConAviso, ReplayIntro } from '@/components/producto/Interactivos';
import s from '@/components/producto/landing.module.css';
import type { RecorridoData } from '@/components/producto/Recorrido';
import { SavingsCalculator } from '@/components/producto/SavingsCalculator';
import { ANTESALA } from '@/lib/antesala';
import { getHotelBundle } from '@/lib/content';
import { getSalon } from '@/lib/salon';
import { findLevel, formatArea, formatCOP, sortedLevels, unitPrice } from '@/lib/hotel';
import { routes } from '@/lib/routes';

export const metadata: Metadata = {
  title: 'Antesala · Su lugar, antes de llegar',
  description:
    'La visita antes de llegar: una página donde sus clientes conocen su lugar por dentro, escogen su espacio y reservan o separan directo. Hoteles, glampings, proyectos en preventa y salones en Colombia.',
};

export const viewport: Viewport = { themeColor: '#111B33' };

const frameOf = (pts?: [number, number][]) => {
  if (!pts?.length) return { w: 0 };
  const xs = pts.map((p) => p[0]);
  return { w: Math.max(...xs) - Math.min(...xs) };
};

/** la misma nota bajo las demos y en el pie (antes decían cosas distintas) */
const DEMOS_NOTE = 'Niebla Alta, Frailejón y Casa Almendro son ficticios. Imágenes ilustrativas.';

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

/** Modelo por piezas (D-103, 2026-12-02): una base y cada tipo de espacio al nivel que se elija. */
const BASE_ITEMS = [
  'Su página con la identidad de su lugar',
  'Ficha de cada espacio con fotos, plano y precio',
  'Botón de reserva directa: su motor de reservas o WhatsApp',
  'Analítica: visitas, espacios más vistos y clics en Reservar',
  'Español e inglés',
  'La mensualidad cubre hosting, analítica y cambios de precios o fotos',
];
const ROOM_TIERS = [
  {
    name: 'Estándar',
    price: PRICING.standard,
    items: ['Maqueta 3D sencilla del espacio', 'Plano con los metros', 'Fotos reales'],
    ideal: 'espacios que ya existen y se ven bien en foto.',
  },
  {
    name: 'Hiperrealista',
    price: PRICING.hyper,
    items: ['Modelo 3D detallado del espacio, recorrible', '4 imágenes fotorrealistas', 'Plano con los metros'],
    ideal: 'suites, espacios nuevos y proyectos en construcción o preventa.',
  },
];
const EXTRAS = [
  ['El edificio o el terreno en 3D', `desde ${cop(PRICING.building)}`],
  ['360° de un espacio, con captura en sitio', `${cop(PRICING.pano)} por espacio`],
  ['Imagen fotorrealista adicional', cop(PRICING.extraImage)],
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
    a: 'Podemos usar su material si tiene la calidad. El 360° con captura en sitio está en los extras ($100.000 por espacio); la fotografía profesional y el dron se cotizan aparte.',
  },
  {
    q: '¿Qué pasa si cancelo?',
    a: 'Las condiciones de permanencia y salida quedan escritas en cada propuesta. Las fotos y planos que usted entregó siguen siendo suyos.',
  },
  { q: '¿Puedo actualizar las fotos?', a: 'Sí. Los cambios de precios o fotos están dentro de la mensualidad; un tipo de espacio nuevo se suma a precio de lista.' },
  { q: '¿Sirve para glampings y constructoras?', a: 'Sí. En un glamping se muestra el mapa del terreno y cada domo o cabaña; en una constructora, la torre con sus apartamentos disponibles y vendidos.' },
  {
    q: '¿Mide las reservas?',
    a: 'La analítica básica mide visitas, espacios más vistos y clics en Reservar. Las reservas se cuentan en su motor o en su WhatsApp.',
  },
];

const DEMO_ORDER = ['niebla', 'frailejon', 'casa-almendro'];
const SALON_HREF = routes.salon('casa-almendro');

export default async function Home() {
  const niebla = await getHotelBundle(ANTESALA.demoSlug);
  // Akuare (edificio real) no se muestra: no hay permiso del edificio (2026-11-28). La ruta sigue, sin enlazar
  const frailejon = await getHotelBundle('frailejon');
  const almendro = await getSalon('casa-almendro');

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
        photos: [
          { key: 'suite-dormitorio', label: 'Dormitorio', src: photo('suite-dormitorio') },
          { key: 'suite-bano', label: 'Baño', src: photo('suite-bano') },
          { key: 'suite-sala', label: 'Sala', src: photo('suite-sala') },
          { key: 'suite-balcon', label: 'Balcón', src: photo('suite-balcon') },
          { key: 'suite-cocina', label: 'Cocina', src: photo('suite-cocina') },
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
  ]
    .filter((d) => d !== null)
    // los ficticios primero (del más chico al más grande) y Akuare, que es de prueba, al final
    .sort((a, b) => DEMO_ORDER.indexOf(a.key) - DEMO_ORDER.indexOf(b.key));

  return (
    <div className={`${s.root} marca-antesala`}>
      {/* antes de pintar: decide si hay intro y tapa la página desde el primer cuadro */}
      <script dangerouslySetInnerHTML={{ __html: INTRO_PREPAINT }} />
      <script dangerouslySetInnerHTML={{ __html: TEMA_PREPAINT }} />
      <Intro />
      <Nav />

      <main id="top">
        {recorrido ? <RecorridoConAviso data={recorrido} /> : null}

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
                <p>Que el comprador recorra el apartamento antes de que exista y separe el suyo.</p>
                <div className={s.forWhoActs}>
                  <a
                    className={s.btn}
                    href={`https://wa.me/${ANTESALA.whatsapp}?text=${encodeURIComponent('Hola, me interesa Antesala para un proyecto inmobiliario.')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Escríbanos <span className={s.arr}>→</span>
                  </a>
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
        {/* "Así se entra" (Pelicula) se quitó: Jacobo no le vio razón de ser (D-073). El componente sigue en el repo. */}

        {/* 3 · Demos */}
        <section className={`${s.blk} ${s.alt}`} id="demos">
          <div className={s.wrap}>
            <div className={`${s.secHead} ${s.reveal}`}>
              <div className={s.kicker}>Demos</div>
              <h2>Pruébelo usted.</h2>
              <p className={s.lead}>Entre a los lugares de ejemplo como lo haría su cliente.</p>
            </div>
            <div className={`${s.demoCards} ${s.reveal}`}>
              {demos.map((d) => [
                <article key={d.key} className={`${s.dcard} ${d.key === 'niebla' || d.key === 'frailejon' || d.key === 'casa-almendro' ? s.featured : ''} ${d.key === 'frailejon' ? s.featuredAlt : ''}`}>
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
                    <Link className={`${s.btn} ${s.solid}`} href={d.href} target="_blank" rel="noopener">
                      Entrar <span className={s.arr}>→</span>
                    </Link>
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
                  <a className={s.btn} href="#calculadora">
                    Cotizar <span className={s.arr}>→</span>
                  </a>
                </div>
              </article>
            </div>
            <p className={s.fict}>{DEMOS_NOTE}</p>
          </div>
        </section>

        {/* 4 · Para su lugar */}
        <section className={`${s.blk} ${s.ivory}`} id="para-su-hotel">
          <div className={s.wrap}>
            <div className={`${s.secHead} ${s.reveal}`}>
              <div className={s.kicker}>Para su lugar</div>
              <h2>Lo que una galería no alcanza a explicar.</h2>
              <p className={s.lead}>Para lugares que venden o reservan espacios distintos entre sí.</p>
            </div>
            <div className={`${s.three} ${s.reveal}`}>
              <div>
                <span className={s.n}>i.</span>
                <h3>Más reservas directas</h3>
                <p>
                  El botón de reservar lleva a su motor o a su WhatsApp. Las plataformas cobran comisión por cada reserva; la que entra por
                  su canal no paga a nadie en el medio.
                </p>
                <span className={s.src}>En Booking, la comisión suele rondar el 15 %.</span>
              </div>
              <div>
                <span className={s.n}>ii.</span>
                <h3>Categorías que se entienden</h3>
                <p>Estudio o suite, domo o cabaña, apartamento tipo A o B: viéndolos, sus clientes entienden la diferencia y eligen lo que quieren pagar.</p>
              </div>
              <div>
                <span className={s.n}>iii.</span>
                <h3>El espacio exacto</h3>
                <p>El piso alto, la vista, la esquina. Lo que antes se pedía por chat ahora se elige en el recorrido, y puede tener su propio valor.</p>
              </div>
            </div>

            <div className={`${s.web} ${s.reveal}`} id="pagina-web">
              <div>
                <div className={s.kicker}>¿Su lugar no tiene página web?</div>
                <h3 style={{ marginTop: 18, fontSize: 24 }}>Se la hacemos.</h3>
                <p className={s.lead} style={{ fontSize: 21 }}>
                  Puede empezar solo con la página y sumar la visita cuando quiera.
                </p>
              </div>
              <ul>
                <li>Portada con su lugar</li>
                <li>Sus espacios y precios</li>
                <li>Servicios y zonas comunes</li>
                <li>Ubicación y políticas</li>
                <li>Reserva directa por WhatsApp</li>
                <li>Con su dominio</li>
              </ul>
            </div>

            <div className={`${s.calc} ${s.reveal}`}>
              <div className={s.kicker}>Haga la cuenta</div>
              <h3 style={{ margin: '18px 0 28px', fontSize: 24 }}>La comisión que deja de pagar.</h3>
              <SavingsCalculator />
            </div>
          </div>
        </section>

        {/* 5 · Cómo trabajamos */}
        <section className={s.blk} id="como">
          <div className={s.wrap}>
            <div className={`${s.secHead} ${s.reveal}`}>
              <div className={s.kicker}>Cómo trabajamos</div>
              <h2>De su lugar a su visita.</h2>
            </div>
            <ol className={`${s.flow} ${s.reveal}`}>
              {[
                ['Diagnóstico', 'Vemos su lugar, sus espacios y su forma de vender.'],
                ['Captura', 'Fotos, 360° y planos. O trabajamos con su material.'],
                ['Producción', 'Fotos, 360° y 3D de cada espacio, y el recorrido completo.'],
                ['Revisión y publicación', 'Usted revisa una versión de prueba antes de salir.'],
                ['Mantenimiento', 'Alojamiento, cambios de contenido y soporte cada mes.'],
              ].map(([t, d], i) => (
                <li key={t}>
                  <span className={s.flowN}>0{i + 1}</span>
                  <b>{t}</b>
                  <span>{d}</span>
                </li>
              ))}
            </ol>
            <div className={`${s.need} ${s.reveal}`}>
              <div>
                <h3>Qué necesitamos de su lugar</h3>
                <p className={s.lead} style={{ fontSize: 21 }}>
                  No movemos su web ni su correo. La visita se suma a lo que ya tiene.
                </p>
              </div>
              <ul>
                <li>Planos o medidas de los espacios.</li>
                <li>Acceso para la captura, o sus fotos si tienen la calidad.</li>
                <li>Su logo y sus colores.</li>
                <li>El enlace de su motor de reservas o su WhatsApp.</li>
                <li>Quien maneje su dominio, para agregar un registro.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* 6 · Precios: modelo por piezas (D-103) */}
        <section className={`${s.blk} ${s.alt}`} id="precios">
          <div className={s.wrap}>
            <div className={`${s.secHead} ${s.reveal}`}>
              <div className={s.kicker}>Precios</div>
              <h2>Pague solo lo que su lugar necesita.</h2>
              <p className={s.lead}>Una base para su página, y cada tipo de espacio al nivel que usted elija.</p>
            </div>

            <div className={`${s.pzStep} ${s.reveal}`}>
              <div className={s.stepHead}>
                <span className={s.stepN}>Paso 1</span>
                <h3>La base</h3>
                <span className={s.stepTag}>Siempre incluida</span>
              </div>
              <div className={s.baseCard}>
                <ul>
                  {BASE_ITEMS.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
                <div className={s.amt}>
                  <div>
                    Una vez<b>{cop(PRICING.base)}</b>
                  </div>
                  <div>
                    Al mes<b>{cop(PRICING.monthly)}</b>
                  </div>
                </div>
              </div>
            </div>

            <div className={`${s.pzStep} ${s.reveal}`}>
              <div className={s.stepHead}>
                <span className={s.stepN}>Paso 2</span>
                <h3>Sus espacios, por tipo</h3>
              </div>
              <p className={s.stepNote}>
                Se cobra por tipo de espacio (habitación, domo, apartamento o salón), no por cada uno. Si tiene 20 habitaciones iguales, es un solo tipo.
              </p>
              <div className={s.tiers}>
                {ROOM_TIERS.map((t) => (
                  <div key={t.name} className={s.pcard}>
                    <h3>{t.name}</h3>
                    <p className={s.tierPrice}>
                      {cop(t.price)} <span>por tipo</span>
                    </p>
                    <ul>
                      {t.items.map((i) => (
                        <li key={i}>{i}</li>
                      ))}
                    </ul>
                    <p className={s.for}>Ideal para: {t.ideal}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className={`${s.pzStep} ${s.reveal}`}>
              <div className={s.stepHead}>
                <span className={s.stepN}>Paso 3</span>
                <h3>Extras</h3>
                <span className={s.stepTag}>Opcionales</span>
              </div>
              <dl className={s.extras}>
                {EXTRAS.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className={`${s.calcRow} ${s.reveal}`}>
              <div className={s.founder}>
                <span className={s.starTag}>Piloto fundador</span>
                <h3>Buscamos los primeros 3 hoteles.</h3>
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
              </div>
              <PriceCalculator whatsapp={ANTESALA.whatsapp} />
            </div>

            <ul className={`${s.conditions} ${s.reveal}`}>
              <li>Pago 50 % al aprobar la propuesta y 50 % al entregar.</li>
              <li>El plazo de entrega depende del número de tipos de habitación y se acuerda en la propuesta.</li>
              <li>Valores en pesos colombianos.</li>
            </ul>
          </div>
        </section>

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
              <a href="#recorrido">Recorrido</a>
              <a href="#precios">Precios</a>
              <a href="#demos">Demos</a>
              <a href="#calculadora">Cotizar</a>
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
