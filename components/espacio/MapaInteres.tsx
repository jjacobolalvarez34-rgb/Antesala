'use client';

import { useMemo, useState } from 'react';

import type { ZonaEspacio } from '@/lib/espacios';
import type { PlanoReforma } from '@/lib/reforma-types';

import { PlanoDibujo } from './PlanoDibujo';
import p from './panel.module.css';

/**
 * La planta del lugar pintada con lo que más miran las familias: más oscuro, más vista. El número de cada
 * zona es su puesto en la lista de al lado; tocar una zona la señala en los dos lados.
 */
export function MapaInteres({ plano, titulo, zonas, vistas }: { plano: PlanoReforma; titulo: string; zonas: ZonaEspacio[]; vistas: { id: string; vistas: number }[] }) {
  const [activa, setActiva] = useState<string | null>(null);
  const max = Math.max(1, ...vistas.map((v) => v.vistas));
  // los cinco tonos van de la menos vista a la más vista: así se distinguen aunque todas se miren parecido
  const calor = useMemo(() => {
    const min = Math.min(max, ...vistas.map((v) => v.vistas));
    const tono = (v: number) => (max === min ? 4 : Math.min(4, Math.floor(((v - min) / (max - min)) * 5)));
    return Object.fromEntries(vistas.map((v, i) => [v.id, { puesto: i + 1, tono: tono(v.vistas) }]));
  }, [vistas, max]);
  const nombre = new Map(zonas.map((z) => [z.id, z.nombre]));
  const tocar = (id: string) => setActiva((a) => (a === id ? null : id));
  return (
    <div className={p.mapa}>
      <figure className={p.mapaPlano}>
        <PlanoDibujo plano={plano} titulo={titulo} zonas={zonas} calor={calor} activa={activa} onZona={tocar} />
        <figcaption>
          Menos vista
          {[0, 1, 2, 3, 4].map((t) => (
            <i key={t} data-tono={t} />
          ))}
          Más vista
        </figcaption>
      </figure>
      <ol className={p.puestos}>
        {vistas.map((v, i) => (
          <li key={v.id}>
            <button type="button" aria-pressed={activa === v.id} onClick={() => tocar(v.id)}>
              <span className={p.puesto}>{i + 1}</span>
              <span className={p.puestoNombre}>{nombre.get(v.id) ?? v.id}</span>
              <span className={p.puestoN}>{v.vistas.toLocaleString('es-CO')}</span>
              <span className={p.puestoBarra} aria-hidden>
                <i style={{ width: `${(v.vistas / max) * 100}%` }} />
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
