import { AntesalaSymbol } from '@/components/brand/AntesalaLogo';

import s from './landing.module.css';

/**
 * La bienvenida de la portada nueva (Jacobo, 2026-12-20: "después del intro animado la landing quede bien…
 * que se entienda"). El pasillo termina en luz blanca; aquí esa luz se vuelve la página: la marca, qué es
 * Antesala en una frase, los dos caminos (ver las demos o cotizar) y cómo lo vive el cliente en tres pasos,
 * unidos por la rendija de luz del logo.
 */
const PASOS = [
  {
    t: 'Recorren su lugar',
    d: 'Por fuera y por dentro, en 3D, en 360° y en fotos, desde el celular y sin descargar nada.',
  },
  {
    t: 'Escogen su espacio',
    d: 'La habitación, el apartamento, el lote o el salón, con su plano, su vista y su precio.',
  },
  {
    t: 'Reservan o separan con usted',
    d: 'El botón lleva a su WhatsApp o a su motor de reservas. Sin intermediarios en el medio.',
  },
];

export function Bienvenida() {
  return (
    <section className={s.bienvenida} id="antesala" aria-labelledby="bienvenida-titulo">
      <div className={s.bvCabeza}>
        <AntesalaSymbol tone="claro" className={s.bvSimbolo} />
        <p className={s.bvMarca}>Antesala</p>
        <h1 id="bienvenida-titulo" className={s.bvTitulo}>
          La visita antes de llegar.
        </h1>
        <p className={s.bvQue}>
          Una página donde sus clientes conocen su lugar por dentro, escogen su espacio y reservan o separan directo con usted.
        </p>
        <div className={s.bvAcciones}>
          <a className={`${s.btn} ${s.solid}`} href="#demos">
            Ver las demos
          </a>
          <a className={`${s.btn} ${s.bvSecundario}`} href="#cotizar">
            Cotizar mi lugar
          </a>
        </div>
      </div>

      <div className={s.bvComo}>
        <h2 className={s.bvComoTitulo}>Así lo vive su cliente</h2>
        <ol className={s.bvPasos}>
          {PASOS.map((p, i) => (
            <li key={p.t}>
              <span className={s.bvN} aria-hidden="true">
                {i + 1}
              </span>
              <h3>{p.t}</h3>
              <p>{p.d}</p>
            </li>
          ))}
        </ol>
        <p className={s.bvPara}>Para hoteles, glampings, proyectos en preventa, salones de eventos y lotes campestres.</p>
      </div>
    </section>
  );
}
