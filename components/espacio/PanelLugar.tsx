import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import { DailyChart } from '@/components/panel/DailyChart';
import type { Espacio } from '@/lib/espacios';
import type { DatosPanel } from '@/lib/panel-espacio';
import { routes } from '@/lib/routes';

import c from './espacio.module.css';
import { MapaInteres } from './MapaInteres';
import p from './panel.module.css';
import { Simbolo } from './Simbolo';

const n = (x: number) => x.toLocaleString('es-CO');
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const hora = (h: number) => (h === 0 ? '12 a. m.' : h < 12 ? `${h} a. m.` : h === 12 ? '12 m.' : `${h - 12} p. m.`);
const FRANJAS = [
  { id: 'mañana', nombre: 'Mañana' },
  { id: 'tarde', nombre: 'Tarde' },
];
/** cuando hay quien conteste el teléfono en el colegio */
const ABRE = 7;
const CIERRA = 15;

/**
 * El panel que recibe el lugar (docs/COLEGIO.md): qué miran las familias antes de venir, cuándo entran y qué
 * visitas pidieron. Cada bloque sale solo si hay datos para él (regla 2).
 */
export function PanelLugar({ espacio, datos, dias, k }: { espacio: Espacio; datos: DatosPanel; dias: number; k?: string }) {
  const fuera = datos.horas.reduce((s, v, h) => s + (h < ABRE || h >= CIERRA ? v : 0), 0);
  const totalHoras = datos.horas.reduce((s, v) => s + v, 0);
  const maxHora = Math.max(1, ...datos.horas);
  const etapa = new Map(espacio.etapas.map((e) => [e.id, e.nombre]));
  const fechas = [...new Set(datos.citas.map((x) => x.dia))].sort();
  const pedidas = datos.citas.reduce((s, x) => s + x.n, 0);
  const fecha = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

  return (
    <div className={`${c.root} ${p.panel}`}>
      <header className={p.barra}>
        <p className={c.marca}>
          <Simbolo logo={espacio.logo} />
          {espacio.nombre}
        </p>
        <Link href={routes.lugar(espacio.slug)} className={c.barraEnlace}>
          <ArrowLeft className="mr-1.5 size-4" strokeWidth={1.5} aria-hidden />
          Ver la página
        </Link>
      </header>

      <main>
        <section className={p.abre}>
          <h1>{n(datos.visitas)} visitas al colegio sin abrir la puerta</h1>
          <p>
            En los últimos {dias} días. {n(datos.whatsapp)} terminaron en un mensaje al colegio por WhatsApp, y {pct(datos.celular, datos.visitas)} de cada 100 entraron
            desde el celular.
          </p>
          {k ? (
            <nav aria-label="Periodo" className={p.periodo}>
              {[7, 30].map((d) => (
                <Link key={d} href={`?k=${encodeURIComponent(k)}&dias=${d}`} aria-current={d === dias ? 'page' : undefined}>
                  {d} días
                </Link>
              ))}
            </nav>
          ) : (
            <p className={p.ejemplo} role="note">
              Datos de ejemplo. En el panel de cada colegio van los de sus propias familias.
            </p>
          )}
        </section>

        {fechas.length > 0 && (
          <section className={c.seccion} aria-labelledby="t-citas">
            <h2 id="t-citas" className={c.titulo}>
              {pedidas === 1 ? 'Una visita por confirmar' : `${pedidas} visitas por confirmar`}
            </h2>
            <p className={c.entrada}>El día y la franja que escogió cada familia al escribir. Se confirman por WhatsApp.</p>
            <table className={p.citas}>
              <thead>
                <tr>
                  <th scope="col">Día</th>
                  {FRANJAS.map((f) => (
                    <th key={f.id} scope="col">
                      {f.nombre}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {fechas.map((d) => (
                  <tr key={d}>
                    <th scope="row">{fecha.format(new Date(`${d}T12:00:00Z`)).replace(',', '')}</th>
                    {FRANJAS.map((f) => {
                      const aqui = datos.citas.filter((x) => x.dia === d && x.franja === f.id);
                      return (
                        <td key={f.id}>
                          {aqui.length ? (
                            aqui.map((x) => (
                              <span key={x.etapa}>
                                {etapa.get(x.etapa) ?? 'Sin etapa'}
                                {x.n > 1 && <b> × {x.n}</b>}
                              </span>
                            ))
                          ) : (
                            <i>Libre</i>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section className={c.seccion} aria-labelledby="t-zonas">
          <h2 id="t-zonas" className={c.titulo}>
            Lo que más miran
          </h2>
          <p className={c.entrada}>Cuántas veces abrieron cada espacio. Sirve para saber por dónde empezar la visita y qué foto poner de primera.</p>
          {datos.zonas.length > 0 ? (
            <MapaInteres titulo={espacio.textos.planta} plano={espacio.plano} zonas={espacio.zonas} vistas={datos.zonas} />
          ) : (
            <p className={p.vacio}>Todavía nadie ha abierto un espacio en estos días.</p>
          )}
        </section>

        {totalHoras > 0 && (
          <section className={c.seccion} aria-labelledby="t-horas">
            <h2 id="t-horas" className={c.titulo}>
              {pct(fuera, totalHoras)} de cada 100 entran cuando el colegio está cerrado
            </h2>
            <p className={c.entrada}>
              Antes de las {hora(ABRE)} o después de las {hora(CIERRA)}, cuando nadie contesta el teléfono, la página recibe a la familia.
            </p>
            <div className={p.horas} role="img" aria-label={`Visitas por hora del día. La hora con más visitas es ${hora(datos.horas.indexOf(maxHora))}, con ${maxHora}.`}>
              {datos.horas.map((v, h) => (
                <span key={h} data-abierto={(h >= ABRE && h < CIERRA) || undefined} title={`${hora(h)}: ${v} visitas`}>
                  <i style={{ height: `${(v / maxHora) * 100}%` }} />
                  {h % 6 === 0 && <small>{hora(h)}</small>}
                </span>
              ))}
            </div>
            <p className={p.leyenda}>
              <i /> Colegio cerrado <i data-abierto /> Colegio abierto
            </p>
          </section>
        )}

        <section className={c.seccion} aria-labelledby="t-dias">
          <h2 id="t-dias" className={c.titulo}>
            Visitas por día
          </h2>
          <div className={p.serie}>
            {datos.visitas > 0 ? (
              <DailyChart points={datos.dias} label={`Visitas por día en los últimos ${dias} días`} />
            ) : (
              <p className={p.vacio}>Todavía no hay visitas en estos días.</p>
            )}
          </div>
        </section>
      </main>

      <footer className={c.pie}>
        <p>Sin datos personales: se cuenta qué espacio se vio y a qué hora, no quién lo vio.</p>
        {!k && <p className={c.pieAviso}>{espacio.aviso}</p>}
      </footer>
    </div>
  );
}
