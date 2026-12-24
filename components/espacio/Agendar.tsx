'use client';

import { MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useLang, useT } from '@/components/i18n/Lang';
import type { Espacio } from '@/lib/espacios';
import { track } from '@/lib/analytics';
import type { Lang } from '@/lib/i18n';
import { FIESTAS } from '@/lib/panel-espacio';

import c from './espacio.module.css';
import v from './visita.module.css';

/**
 * Arma el mensaje de WhatsApp con la plantilla del contenido: {colegio}, {etapa}, {dia}, {franja}, {nombre}.
 * La frase que tiene un dato vacío se quita, así el mensaje sale bien aunque la familia no llene todo.
 */
export function mensaje(plantilla: string, datos: Record<string, string | undefined>) {
  return plantilla
    .split(/(?<=\.)\s+/)
    .filter((f) => [...f.matchAll(/\{(\w+)\}/g)].every((m) => datos[m[1] ?? '']))
    .map((f) => f.replace(/\{(\w+)\}/g, (_, k: string) => datos[k] ?? ''))
    .join(' ');
}

export const enlaceWhatsApp = (numero: string, texto: string) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;

const FRANJAS = [
  { id: 'mañana', nombre: 'Mañana' },
  { id: 'tarde', nombre: 'Tarde' },
];

const mesDia = (d: Date) => `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Los próximos seis días hábiles desde mañana, con sus nombres en el idioma de la página. */
function proximosDias(lang: Lang) {
  const locale = lang === 'en' ? 'en-US' : 'es-CO';
  const largo = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const semana = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const dias: { id: string; corto: string; numero: number; largo: string }[] = [];
  const d = new Date();
  while (dias.length < 6) {
    d.setDate(d.getDate() + 1);
    // fines de semana y los días de fiesta de fin de año no se ofrecen
    if (d.getDay() === 0 || d.getDay() === 6 || FIESTAS.includes(mesDia(d))) continue;
    dias.push({
      id: `${d.getFullYear()}-${mesDia(d)}`,
      corto: semana.format(d).replace('.', ''),
      numero: d.getDate(),
      largo: largo.format(d).replace(',', ''),
    });
  }
  return dias;
}

/**
 * «Agende su visita»: la familia escoge la etapa, el día y la franja, y el mensaje de WhatsApp sale armado
 * (como «Reservar» en los hoteles). Al lado, «Iniciar admisión» con su propio mensaje.
 */
export function Agendar({ espacio, etapa, onEtapa }: { espacio: Espacio; etapa: string | null; onEtapa: (id: string) => void }) {
  const tr = useT();
  const lang = useLang();
  const [dias, setDias] = useState<ReturnType<typeof proximosDias>>([]);
  const [dia, setDia] = useState<string | null>(null);
  const [franja, setFranja] = useState<string | null>(null);
  const [nombre, setNombre] = useState('');

  useEffect(() => {
    // las fechas dependen del día de quien abre la página: se calculan en el navegador
    // eslint-disable-next-line react-hooks/set-state-in-effect -- una sola vez, al montar
    setDias(proximosDias(lang));
  }, [lang]);

  const nombreEtapa = espacio.etapas.find((e) => e.id === etapa)?.nombre;
  const datos = {
    colegio: espacio.nombre,
    etapa: nombreEtapa,
    dia: dias.find((d) => d.id === dia)?.largo,
    franja: franja ? tr(franja) : undefined,
    nombre: nombre.trim() || undefined,
  };
  const visita = enlaceWhatsApp(espacio.whatsapp, mensaje(espacio.mensajes.visita, datos));
  const admision = enlaceWhatsApp(espacio.whatsapp, mensaje(espacio.mensajes.admision, datos));

  // para el panel del rector: la etapa y el día con su franja, sin el nombre
  const pedida = () => track('whatsapp', { unidad: etapa ?? undefined, espacio: dia && franja ? `${dia}|${franja}` : undefined });

  return (
    <form className={v.forma} onSubmit={(ev) => ev.preventDefault()}>
      <fieldset className={v.campo}>
        <legend>{espacio.textos.agendarEtapa}</legend>
        <div className={v.opciones}>
          {espacio.etapas.map((e) => (
            <button key={e.id} type="button" aria-pressed={etapa === e.id} onClick={() => onEtapa(e.id)}>
              {e.nombre}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className={v.campo}>
        <legend>{tr('¿Qué día le queda bien?')}</legend>
        <div className={v.opciones} data-dias>
          {dias.map((d) => (
            <button key={d.id} type="button" aria-pressed={dia === d.id} aria-label={d.largo} onClick={() => setDia(d.id)}>
              <span>{d.corto}</span>
              <strong>{d.numero}</strong>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className={v.campo}>
        <legend>{tr('¿En qué franja?')}</legend>
        <div className={v.opciones}>
          {FRANJAS.map((f) => (
            <button key={f.id} type="button" aria-pressed={franja === f.id} onClick={() => setFranja(f.id)}>
              {tr(f.nombre)}
            </button>
          ))}
        </div>
      </fieldset>

      <label className={v.campo}>
        <span className={v.campoNombre}>{tr('Su nombre')}</span>
        <input type="text" name="nombre" autoComplete="name" value={nombre} onChange={(ev) => setNombre(ev.target.value)} placeholder={tr('Opcional')} />
      </label>

      <div className={v.agendarAcciones}>
        <a className={c.botonOscuro} href={visita} target="_blank" rel="noopener noreferrer" onClick={pedida}>
          <MessageCircle className="size-[18px]" strokeWidth={1.6} aria-hidden />
          {tr('Agendar visita por WhatsApp')}
        </a>
        <a className={c.enlaceOscuro} href={admision} target="_blank" rel="noopener noreferrer" onClick={() => track('whatsapp')}>
          {espacio.textos.agendarAdmision}
        </a>
      </div>
      <p className={v.agendarNota}>{tr('El mensaje sale escrito con lo que escogió. Usted lo revisa y lo envía desde su WhatsApp.')}</p>
    </form>
  );
}
