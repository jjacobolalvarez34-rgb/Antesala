/* eslint-disable @next/next/no-img-element -- fotos estáticas livianas */
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Camera, Dumbbell, Link2, MapPin, Rotate3d, Store, Stethoscope, UtensilsCrossed, Wine } from 'lucide-react';

import { AntesalaLogo } from '@/components/brand/AntesalaLogo';
import { BotonFijo } from '@/components/producto/BotonFijo';
import { Ejemplo360 } from '@/components/producto/Ejemplo360';
import a from '@/components/producto/antesala360.module.css';
import s from '@/components/producto/landing.module.css';
import { ANTESALA } from '@/lib/antesala';
import { ESPACIOS_360, PRECIO_360, WHATSAPP_360 } from '@/lib/antesala360';
import { formatCOP } from '@/lib/hotel';
import { mediaUrl } from '@/lib/media';
import { shareMeta } from '@/lib/og';

const TITLE = 'Antesala 360° · Su negocio, visto por dentro';
const DESCRIPTION = `Recorrido 360° de su restaurante, local o consultorio, listo para Instagram, WhatsApp y Google Maps. Se entrega en pocos días. Desde ${formatCOP(PRECIO_360)}, pago único.`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  ...shareMeta('antesala-360', TITLE, 'Recorrido 360° de su restaurante, local o consultorio para Instagram, WhatsApp y Google Maps, en pocos días.'),
};

export const viewport: Viewport = { themeColor: '#111B33' };

const NEGOCIOS = [
  { Icon: UtensilsCrossed, name: 'Restaurantes y cafés', text: 'Que vean el salón, la barra y la terraza antes de reservar mesa.' },
  { Icon: Wine, name: 'Bares', text: 'El ambiente, la música en vivo y el rincón para el grupo.' },
  { Icon: Dumbbell, name: 'Gimnasios y estudios', text: 'Las máquinas, los salones de clase y los vestidores.' },
  { Icon: Stethoscope, name: 'Consultorios y spas', text: 'La recepción y las salas, para llegar con confianza.' },
  { Icon: Store, name: 'Tiendas y showrooms', text: 'La vitrina completa, como si entraran a mirar.' },
];

const PASOS = [
  { n: 'I', t: 'Vamos a su lugar', p: 'Grabamos cada espacio en 360° con cámara Insta360.' },
  { n: 'II', t: 'Lo armamos con su marca', p: 'Unimos los espacios en un recorrido con su nombre, su logo y sus colores.' },
  { n: 'III', t: 'Usted lo comparte', p: 'En su Instagram, por WhatsApp y en su ficha de Google Maps. Sus clientes entran y miran alrededor.' },
];

export default function Antesala360() {
  const precio = formatCOP(PRECIO_360);
  // espacios ficticios de las demos (regla 7: imagen ilustrativa, se dice en la página)
  const espacios = [
    { id: 'salon', name: 'Salón de eventos', url: mediaUrl('casa-almendro', 'media/360-boda.jpg') },
    { id: 'jardin', name: 'Jardín', url: mediaUrl('casa-almendro', 'media/360-jardin.jpg') },
    // la recepción de Niebla Alta no tiene 360° (solo foto plana): va la habitación de Cénit Hotel
    { id: 'habitacion', name: 'Habitación', url: mediaUrl('cenit-hotel', 'media/fotos/superior-der/habitacion-360.jpg') },
    { id: 'domo', name: 'Domo', url: mediaUrl('frailejon', 'media/fotos/sietecueros/sala-360.jpg') },
  ];
  // la portada es el 360° del salón, deslizándose despacio (sin WebGL: no pesa ni se roba el scroll)
  const panoHero = espacios[0]!.url;
  // la del domo no cargaba (el arco salía vacío): el edificio de la demo, que sí está en public/demo
  const masImg = '/demo/exterior-edificio-1600.webp';
  const quiero = (clase = '') => (
    <a className={`${s.btn} ${s.solid} ${clase}`} href={WHATSAPP_360} target="_blank" rel="noopener noreferrer">
      Quiero mi recorrido <span className={s.arr}>→</span>
    </a>
  );

  return (
    <div className={`${s.root} marca-antesala`}>
      <header className={a.top}>
        <Link href="/" aria-label="Antesala, inicio">
          <AntesalaLogo tone="oscuro" symbolClassName="h-7 w-auto" wordClassName="text-[0.8rem]" />
        </Link>
        <nav className={a.topLinks} aria-label="Antesala 360°">
          <a href="#ejemplo">Ejemplo</a>
          <a href="#como">Cómo funciona</a>
          <a href="#precio">Precio</a>
          <Link href="/#demos">Antesala completa</Link>
        </nav>
        <a className={`${s.btn} ${s.solid}`} href={WHATSAPP_360} target="_blank" rel="noopener noreferrer" style={{ minHeight: 40, padding: '0 16px' }}>
          Escríbanos
        </a>
      </header>

      <main>
        {/* portada (2026-12-21): el 360° mismo, girando despacio detrás del titular; abajo se mira con la mano */}
        <section id="portada-360" className={a.portada360}>
          <div className={a.panoFondo} aria-hidden="true">
            <div className={a.panoTira}>
              <img src={panoHero} alt="" width={4096} height={2048} />
              <img src={panoHero} alt="" width={4096} height={2048} />
            </div>
          </div>
          <div className={`${s.wrap} ${a.portadaTexto}`}>
            <div className={s.kicker}>Antesala 360°</div>
            <h1>
              Su negocio, <em>visto por dentro.</em>
            </h1>
            <p className={a.portadaLead}>Un recorrido 360° de su restaurante, local o consultorio, listo para Instagram, WhatsApp y Google Maps. Se entrega en pocos días.</p>
            <div className={a.acts}>
              {quiero()}
              <a className={`${s.btn} ${a.btnClaro}`} href="#ejemplo">
                <Rotate3d aria-hidden className="size-4" strokeWidth={1.5} /> Mirar alrededor
              </a>
            </div>
            <p className={a.precioLinea}>
              Desde {precio} · pago único
            </p>
          </div>
          <p className={a.portadaPie}>Salón de una de nuestras demos (imagen ilustrativa)</p>
        </section>

        {/* el ejemplo */}
        <section className={`${s.blk} ${s.alt} ${a.blk}`} id="ejemplo">
          <div className={s.wrap}>
            <div className={`${s.secHead}`}>
              <div className={s.kicker}>Un ejemplo</div>
              <h2>Mire alrededor.</h2>
              <p className={s.lead}>Arrastre con el dedo o el mouse. Cambie de espacio con los botones de abajo, como lo haría su cliente.</p>
            </div>
            <Ejemplo360 espacios={espacios} />
            <p className={a.nota} style={{ textAlign: 'left' }}>
              Espacios de nuestras demos: un salón de eventos, un hotel y un glamping. El suyo se graba en su lugar, con cámara 360°.
            </p>
          </div>
        </section>

        {/* dónde lo ven (2026-12-21): el recorrido en los tres lugares donde su cliente ya está */}
        <section className={`${s.blk} ${s.ivory} ${a.blk}`} id="donde">
          <div className={s.wrap}>
            <div className={s.secHead}>
              <div className={s.kicker}>Dónde lo ven sus clientes</div>
              <h2>Donde ya lo buscan.</h2>
              <p className={s.lead}>Un enlace que funciona en todas partes: no hay que descargar nada para entrar.</p>
            </div>
            <div className={a.donde}>
              <figure className={a.dondeCaso}>
                <div className={a.mock} aria-hidden="true">
                  <div className={a.igCab}>
                    <span className={a.igFoto}>V</span>
                    <div>
                      <b>cafelaventana</b>
                      <span>Café de especialidad · Chapinero</span>
                    </div>
                  </div>
                  <p className={a.igBio}>Brunch todos los días. Reservas por WhatsApp.</p>
                  <p className={a.igLink}>
                    <Link2 className="size-3.5" strokeWidth={1.8} /> antesala.co/la-ventana
                  </p>
                  <div className={a.igDestacadas}>
                    <span data-activa>
                      <i style={{ backgroundImage: `url(${panoHero})` }} />
                      360°
                    </span>
                    <span>
                      <i />
                      Menú
                    </span>
                    <span>
                      <i />
                      Eventos
                    </span>
                  </div>
                </div>
                <figcaption>
                  <b>Instagram</b>
                  En la biografía y en una historia destacada.
                </figcaption>
              </figure>
              <figure className={a.dondeCaso}>
                <div className={a.mock} aria-hidden="true">
                  <p className={a.waEllos}>Hola, ¿tienen mesa para ocho el sábado?</p>
                  <div className={a.waUsted}>
                    <p>¡Claro! Mire el salón por dentro y escoja la mesa:</p>
                    <div className={a.waTarjeta}>
                      <i style={{ backgroundImage: `url(${panoHero})` }}>
                        <Rotate3d className="size-5" strokeWidth={1.5} />
                      </i>
                      <b>Café La Ventana · recorrido 360°</b>
                      <span>antesala.co</span>
                    </div>
                  </div>
                </div>
                <figcaption>
                  <b>WhatsApp</b>
                  En cada respuesta, para que decidan antes de llegar.
                </figcaption>
              </figure>
              <figure className={a.dondeCaso}>
                <div className={a.mock} aria-hidden="true">
                  <div className={a.mapa}>
                    <MapPin className="size-6" strokeWidth={1.6} />
                  </div>
                  <b className={a.mapaNombre}>Café La Ventana</b>
                  <span className={a.mapaDato}>Café · Abierto ahora</span>
                  <div className={a.mapaFotos}>
                    <i data-pano style={{ backgroundImage: `url(${panoHero})` }}>
                      <span>360°</span>
                    </i>
                    <i />
                    <i />
                  </div>
                </div>
                <figcaption>
                  <b>Google Maps</b>
                  En su ficha: quien lo busca en el mapa entra antes de ir.
                </figcaption>
              </figure>
            </div>
            <p className={a.nota} style={{ textAlign: 'left' }}>
              Café de ejemplo, para mostrar dónde va el recorrido.
            </p>
          </div>
        </section>

        {/* para quién */}
        <section className={`${s.blk} ${a.blk}`} id="para-quien">
          <div className={s.wrap}>
            <div className={`${s.secHead}`}>
              <div className={s.kicker}>Para quién</div>
              <h2>Para el lugar que se decide al verlo.</h2>
            </div>
            <div className={a.tipos}>
              {NEGOCIOS.map(({ Icon, name, text }) => (
                <article key={name} className={a.tipo}>
                  <Icon aria-hidden />
                  <h3>{name}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* cómo funciona */}
        <section className={`${s.blk} ${s.alt} ${a.blk}`} id="como">
          <div className={s.wrap}>
            <div className={`${s.secHead}`}>
              <div className={s.kicker}>Cómo funciona</div>
              <h2>Tres pasos, pocos días.</h2>
            </div>
            <ol className={`${a.pasos}`} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {PASOS.map((p) => (
                <li key={p.n} className={a.paso}>
                  <span className={a.num} aria-hidden>
                    {p.n}.
                  </span>
                  <h3>{p.t}</h3>
                  <p>{p.p}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* qué incluye y precio */}
        <section className={`${s.blk} ${a.blk}`} id="precio">
          <div className={`${s.wrap} ${a.incluye}`}>
            <div>
              <div className={s.kicker}>Qué incluye</div>
              <h2 style={{ marginTop: 22, marginBottom: 32 }}>Todo listo para compartir.</h2>
              <ul className={a.lista}>
                <li>
                  <Camera aria-hidden />
                  <div>
                    <strong>Hasta {ESPACIOS_360} espacios en 360°</strong>
                    <span>Salón, barra, terraza, consultorios, vestidores: lo que su cliente quiere ver.</span>
                  </div>
                </li>
                <li>
                  <MapPin aria-hidden />
                  <div>
                    <strong>Publicado en su ficha de Google Maps</strong>
                    <span>Quien lo busca en el mapa entra a su lugar antes de llegar.</span>
                  </div>
                </li>
                <li>
                  <Link2 aria-hidden />
                  <div>
                    <strong>Un enlace para compartir donde quiera</strong>
                    <span>En la biografía de Instagram, en sus historias y en cada respuesta de WhatsApp.</span>
                  </div>
                </li>
              </ul>
            </div>
            <div className={`${a.precio}`}>
              <span className={a.precioDesde}>Desde</span>
              <span className={a.precioValor}>{precio}</span>
              <span className={a.precioPago}>pago único</span>
              <div className={a.acts}>{quiero()}</div>
              <p className={a.precioNota}>Se entrega en pocos días. Más espacios o varias sedes se cotizan aparte.</p>
            </div>
          </div>
        </section>

        {/* ¿necesita más? */}
        <section className={`${s.blk} ${s.alt} ${a.blk}`}>
          <div className={`${s.wrap} ${a.mas}`}>
            <div className={`${a.arcoMas}`}>
              <div className={a.arco}>
                <img src={masImg} alt="Edificio de un hotel de ejemplo (imagen ilustrativa)" width={800} height={1000} loading="lazy" />
              </div>
            </div>
            <div>
              <div className={s.kicker}>¿Necesita más?</div>
              <h2 style={{ marginTop: 22 }}>Antesala completa.</h2>
              <p className={s.lead}>Para hoteles, glampings, proyectos en preventa y salones: su lugar en 3D, con planos, fotos y 360°, donde el cliente escoge su espacio y reserva o separa directo.</p>
              <div className={a.acts}>
                <Link className={`${s.btn} ${s.solid}`} href="/#demos">
                  Ver Antesala completa <span className={s.arr}>→</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className={a.pie}>
        <div className={`${s.wrap} ${a.pieFila}`}>
          <AntesalaLogo tone="oscuro" symbolClassName="h-9 w-auto" wordClassName="text-sm" />
          <span>
            Un producto de {ANTESALA.brandOwner} · {ANTESALA.city}
          </span>
        </div>
      </footer>

      {/* celular: el botón siempre a mano */}
      <BotonFijo tras="portada-360" className={a.flota}>
        {quiero()}
      </BotonFijo>
    </div>
  );
}
