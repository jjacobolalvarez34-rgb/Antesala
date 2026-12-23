"use client";

import { ArrowLeft, ChevronLeft, ChevronRight, MessageCircle, Rotate3d } from "lucide-react";

import { VolverAntesala } from "@/components/brand/VolverAntesala";
import { BotonFijo } from "@/components/producto/BotonFijo";
import { useMemo, useRef, useState } from "react";

import { t, type Lang } from "@/lib/i18n";
import type { Salon } from "@/lib/salon";

import { MontajeViewer } from "./MontajeViewer";

const cop = (n: number) => "$ " + n.toLocaleString("es-CO");
const DIAS = { es: ["L", "M", "M", "J", "V", "S", "D"], en: ["M", "T", "W", "T", "F", "S", "S"] };
const LOCALE = { es: "es-CO", en: "en-US" };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function SalonView({ salon, urls, lang = "es" }: { salon: Salon; urls: Record<string, string>; lang?: Lang }) {
  const tr = (es: string, vars?: Record<string, string | number>) => t(lang, es, vars);
  const [montajeId, setMontaje] = useState(salon.montajes[0]!.id);
  const montaje = salon.montajes.find((m) => m.id === montajeId) ?? salon.montajes[0]!;

  const wa = (texto: string) => `https://wa.me/${salon.whatsapp}?text=${encodeURIComponent(texto)}`;

  return (
    <main lang={lang} className="min-h-dvh bg-[#f4f1ea] text-[#1c1b19]">
      <div className="flex flex-wrap items-center justify-between gap-x-3 bg-[#1c1b19] px-3 py-1 text-[11px] tracking-wide text-[#f4f1ea]/85 md:px-6">
        <VolverAntesala srLabel={lang === "en" ? ": back to the Antesala page" : undefined} />
        <span className="order-last w-full pb-1 text-center md:order-none md:w-auto md:pb-0">{salon.notice}</span>
        {/* ES · EN (D-094): la misma página en el otro idioma */}
        <span className="flex shrink-0 gap-1" role="group" aria-label={lang === "en" ? "Language" : "Idioma"}>
          {(["es", "en"] as const).map((l) => (
            <a
              key={l}
              href={`${l === "en" ? "/en" : ""}/s/${salon.slug}`}
              hrefLang={l}
              aria-current={l === lang ? "true" : undefined}
              className={`inline-flex min-h-7 items-center rounded-full px-2 ${l === lang ? "bg-[#f4f1ea] text-[#1c1b19]" : "text-[#f4f1ea]/75"}`}
            >
              {l.toUpperCase()}
            </a>
          ))}
        </span>
      </div>

      {/* portada */}
      <section id="portada" className="relative isolate flex min-h-[78svh] items-end overflow-hidden">
        {urls.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={urls.cover} alt={salon.cover.alt} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 -z-10 flex items-center justify-center bg-[#d9d3c7] text-sm text-black/50">{tr("Imagen pendiente: {file}", { file: salon.cover.src })}</div>
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
        <div className="mx-auto w-full max-w-5xl px-5 pb-10 text-white">
          <h1 className="font-display text-5xl leading-none md:text-7xl">{salon.name}</h1>
          <p className="mt-3 text-lg text-white/95">{salon.tagline}</p>
          <p className="mt-1 text-sm text-white/85">{tr("Salón de eventos en {city}", { city: salon.city })}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#montajes" className="inline-flex min-h-12 items-center rounded-full bg-[#f4f1ea] px-6 text-sm font-medium tracking-wide text-[#1c1b19]">
              {tr("Ver el salón montado")}
            </a>
            <a href="#fecha" className="inline-flex min-h-12 items-center rounded-full border border-white/60 px-6 text-sm font-medium tracking-wide text-white">
              {tr("Consultar mi fecha")}
            </a>
          </div>
        </div>
      </section>

      {/* datos rápidos */}
      <section className="mx-auto grid max-w-5xl grid-cols-2 gap-px bg-[#d9d3c7] md:grid-cols-4">
        {salon.facts.map((f) => (
          <div key={f.label} className="bg-[#f4f1ea] px-5 py-5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#7d5f3b]">{f.label}</p>
            <p className="mt-1 text-sm leading-snug">{f.value}</p>
          </div>
        ))}
      </section>

      {/* el salón montado */}
      <section id="montajes" className="mx-auto max-w-5xl scroll-mt-4 px-5 pt-14">
        <h2 className="font-display text-3xl md:text-4xl">{tr("El mismo salón, montado para su evento")}</h2>
        <p className="mt-2 text-sm text-black/65">{tr("Cambie de montaje: la vista se queda en el mismo punto, así se ve la diferencia.")}</p>
        <div className="mt-5 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={tr("Montajes")}>
          {salon.montajes.map((m) => {
            const on = montaje.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setMontaje(m.id)}
                className={`min-h-11 shrink-0 rounded-full border px-5 text-sm transition-colors ${on ? "border-[#1c1b19] bg-[#1c1b19] text-[#f4f1ea]" : "border-[#d9d3c7] bg-white/60"}`}
              >
                {m.name}
              </button>
            );
          })}
        </div>
      </section>
      <div className="mx-auto mt-4 aspect-[4/5] max-w-5xl md:aspect-[16/8] md:px-5">
        <div className="h-full overflow-hidden md:rounded-2xl">
          <MontajeViewer url={urls[montaje.pano.src] ?? ""} alt={montaje.pano.alt} file={montaje.pano.src} lang={lang} giro={montaje.pano.giro} />
        </div>
      </div>
      <section className="mx-auto max-w-5xl px-5 pt-5">
        <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="font-display text-2xl">{montaje.name}</p>
            <p className="text-sm text-black/65">{montaje.capacity}</p>
            <ul className="mt-3 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
              {montaje.includes.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </div>
          <p className="text-sm">
            {tr("Desde")} <span className="font-display text-2xl">{cop(montaje.priceFrom)}</span>
            <span className="block text-xs text-black/55">{tr("Precio de ejemplo")}</span>
          </p>
        </div>
      </section>

      {/* más espacios */}
      <Afuera salon={salon} urls={urls} tr={tr} lang={lang} />

      {/* calendario y cotización */}
      <Fecha salon={salon} wa={wa} tr={tr} lang={lang} />

      <footer className="mx-auto max-w-5xl px-5 pb-28 pt-12 text-center text-xs text-black/50">
        {salon.notice}. {tr("Con tecnología de Antesala.")}
      </footer>

      {/* consultar siempre a la mano (regla 4) */}
      <BotonFijo tras={["portada", "fecha"]} className="fixed inset-x-0 bottom-0 z-20 border-t border-[#d9d3c7] bg-[#f4f1ea]/95 px-4 py-3 backdrop-blur transition-transform duration-300 data-oculto:translate-y-full md:hidden">
        <a href="#fecha" className="flex min-h-12 items-center justify-center rounded-full bg-[#1c1b19] text-sm font-medium tracking-wide text-[#f4f1ea]">
          {tr("Consultar mi fecha")}
        </a>
      </BotonFijo>
    </main>
  );
}

type Tr = (es: string, vars?: Record<string, string | number>) => string;

/**
 * Lo de afuera, con sus fotos: tocar una la vuelve 360° ahí mismo, mirando hacia lo mismo que muestra la foto.
 * El plano, al lado, dice dónde queda cada espacio y también se toca.
 */
function Afuera({ salon, urls, tr, lang }: { salon: Salon; urls: Record<string, string>; tr: Tr; lang: Lang }) {
  const [abierta, setAbierta] = useState<string>();
  const caja = useRef<HTMLDivElement>(null);
  const areas = salon.plan.areas.filter((a) => a.pano);
  const area = areas.find((a) => a.id === abierta);
  if (!areas.length) return null;
  const abrir = (id?: string) => {
    setAbierta(id);
    // al abrir, las tarjetas dan paso al visor: se deja a la vista desde arriba
    window.setTimeout(() => caja.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
  };
  return (
    <section className="mx-auto max-w-5xl px-5 pt-14">
      <h2 className="font-display text-3xl md:text-4xl">{tr("Afuera también hay fiesta")}</h2>
      <p className="mt-2 text-sm text-black/65">{tr("Toque la terraza o el jardín para verlos en 360°.")}</p>
      <div className="mt-5 grid gap-4 md:grid-cols-[1fr_15rem] md:items-stretch">
        <div ref={caja} className="scroll-mt-4">
          {area?.pano ? (
            <>
              <div className="aspect-[4/5] overflow-hidden rounded-2xl md:aspect-[16/9]">
                <MontajeViewer key={area.id} url={urls[area.pano.src] ?? ""} alt={area.pano.alt} file={area.pano.src} lang={lang} giro={area.pano.giro} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {areas.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={a.id === area.id}
                    onClick={() => abrir(a.id)}
                    className={`min-h-11 rounded-full border px-5 text-sm transition-colors ${a.id === area.id ? "border-[#1c1b19] bg-[#1c1b19] text-[#f4f1ea]" : "border-[#d9d3c7] bg-white/60"}`}
                  >
                    {a.name}
                  </button>
                ))}
                <button type="button" onClick={() => abrir()} className="ml-auto inline-flex min-h-11 items-center gap-2 px-2 text-sm underline-offset-4 hover:underline">
                  <ArrowLeft className="h-4 w-4" aria-hidden /> {tr("Volver a las fotos")}
                </button>
              </div>
            </>
          ) : (
            <div className="grid h-full gap-4 sm:grid-cols-2">
              {areas.map((a) => (
                <button key={a.id} type="button" onClick={() => abrir(a.id)} aria-label={tr("Ver {name} en 360°", { name: a.name })} className="group relative block min-h-60 overflow-hidden rounded-2xl bg-[#1c1b19] text-left">
                  {a.foto && urls[a.foto.src] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={urls[a.foto.src]} alt={a.foto.alt} width={1200} height={800} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                  ) : null}
                  <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 to-transparent" />
                  <span className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 text-white">
                    <span className="font-display text-2xl">{a.name}</span>
                    <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#f4f1ea] px-3 text-sm text-[#1c1b19]">
                      <Rotate3d className="h-4 w-4" aria-hidden /> 360°
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        <Plano salon={salon} tr={tr} activo={area?.id} onPick={abrir} />
      </div>
    </section>
  );
}

function Plano({ salon, tr, activo, onPick }: { salon: Salon; tr: Tr; activo?: string; onPick: (id: string) => void }) {
  const { areas } = salon.plan;
  // solo lo construido, con un metro de aire: el lote entero dejaba los nombres muy chiquitos
  const x0 = Math.min(...areas.map((a) => a.rect[0])) - 1;
  const y0 = Math.min(...areas.map((a) => a.rect[1])) - 1;
  const x1 = Math.max(...areas.map((a) => a.rect[0] + a.rect[2])) + 1;
  const y1 = Math.max(...areas.map((a) => a.rect[1] + a.rect[3])) + 1;
  return (
    <svg viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} className="mx-auto h-full w-full max-w-xs rounded-2xl bg-[#e6eedc]" role="group" aria-label={tr("Plano del lugar")}>
      {areas.map((a) => {
        const [x, y, w, h] = a.rect;
        const toca = Boolean(a.pano);
        const on = activo === a.id;
        const fill = a.id === "jardin" ? "#cfdcbf" : a.id === "salon" ? "#f4f1ea" : "#e7ddcf";
        return (
          <g
            key={a.id}
            onClick={toca ? () => onPick(a.id) : undefined}
            className={toca ? "cursor-pointer outline-none [&:focus-visible>rect]:fill-[#7d5f3b]" : undefined}
            role={toca ? "button" : undefined}
            aria-label={toca ? tr("Ver {name} en 360°", { name: a.name }) : a.name}
            tabIndex={toca ? 0 : undefined}
            onKeyDown={toca ? (e) => (e.key === "Enter" || e.key === " ") && onPick(a.id) : undefined}
          >
            <rect x={x} y={y} width={w} height={h} rx={0.4} fill={on ? "#7d5f3b" : fill} stroke="#1c1b19" strokeOpacity={0.35} strokeWidth={0.15} />
            <text x={x + w / 2} y={y + h / 2} textAnchor="middle" dominantBaseline="middle" fontSize={2.4} fill={on ? "#f4f1ea" : "#1c1b19"}>
              {a.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Fecha({ salon, wa, tr, lang }: { salon: Salon; wa: (t: string) => string; tr: Tr; lang: Lang }) {
  const hoy = useMemo(() => new Date(), []);
  const [mes, setMes] = useState(0);
  const [fecha, setFecha] = useState("");
  const [tipo, setTipo] = useState(salon.eventTypes[0]!);
  const [n, setN] = useState(120);
  const busy = useMemo(() => new Set(salon.calendar.busy), [salon]);
  const hold = useMemo(() => new Set(salon.calendar.hold), [salon]);
  const base = new Date(hoy.getFullYear(), hoy.getMonth() + mes, 1);
  const lead = (base.getDay() + 6) % 7;
  const dias = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const legible = fecha ? new Date(fecha + "T12:00").toLocaleDateString(LOCALE[lang], { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "";
  const msg = tr("Hola, quiero consultar {name} para un evento de {tipo}{fecha} con {n} invitados.", {
    name: salon.name,
    tipo: lang === "en" ? tipo : tipo.toLowerCase(),
    fecha: legible ? tr(" el {d}", { d: legible }) : "",
    n,
  });

  return (
    <section id="fecha" className="mx-auto max-w-5xl scroll-mt-4 px-5 pt-14">
      <h2 className="font-display text-3xl md:text-4xl">{tr("Consultar mi fecha")}</h2>
      <p className="mt-2 text-sm text-black/65">{tr("Fechas de ejemplo. Escoja una libre y le respondemos por WhatsApp.")}</p>
      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div>
          <div className="flex items-center justify-between">
            <button type="button" aria-label={tr("Mes anterior")} disabled={mes === 0} onClick={() => setMes(mes - 1)} className="flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-30">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <p className="text-sm font-medium first-letter:uppercase">{base.toLocaleDateString(LOCALE[lang], { month: "long", year: "numeric" })}</p>
            <button type="button" aria-label={tr("Mes siguiente")} disabled={mes === 5} onClick={() => setMes(mes + 1)} className="flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-30">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[11px] text-black/50">
            {DIAS[lang].map((d, i) => <span key={i}>{d}</span>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {Array.from({ length: lead }, (_, i) => <span key={`v${i}`} />)}
            {Array.from({ length: dias }, (_, i) => {
              const d = new Date(base.getFullYear(), base.getMonth(), i + 1);
              const k = iso(d);
              const pasado = d < new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
              const st = pasado ? "pasado" : busy.has(k) ? "ocupado" : hold.has(k) ? "opcion" : "libre";
              const sel = fecha === k;
              const cls = sel
                ? "bg-[#1c1b19] text-[#f4f1ea]"
                : st === "ocupado"
                  ? "bg-[#d9d3c7] text-black/35 line-through"
                  : st === "opcion"
                    ? "bg-[#f1d9a8] text-[#5a4210]"
                    : st === "libre"
                      ? "bg-[#d8e8cf] text-[#1f3d17]"
                      : "text-black/20";
              return (
                <button
                  key={k}
                  type="button"
                  disabled={st === "ocupado" || st === "pasado"}
                  onClick={() => setFecha(k)}
                  aria-label={`${i + 1}: ${tr({ libre: "Libre", opcion: "Con opción", ocupado: "Ocupado", pasado: "Pasado" }[st])}`}
                  className={`flex aspect-square min-h-10 items-center justify-center rounded-lg text-sm ${cls}`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-black/60">
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-[#d8e8cf]" />{tr("Libre")}</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-[#f1d9a8]" />{tr("Con opción")}</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-[#d9d3c7]" />{tr("Ocupado")}</span>
          </div>
        </div>
        <form className="grid content-start gap-4" onSubmit={(e) => { e.preventDefault(); window.open(wa(msg), "_blank", "noopener"); }}>
          <label className="grid gap-1 text-sm">
            {tr("Fecha")}
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="min-h-12 rounded-xl border border-[#d9d3c7] bg-white px-3" />
          </label>
          <label className="grid gap-1 text-sm">
            {tr("Tipo de evento")}
            <select value={tipo} onChange={(e) => setTipo(e.target.value)} className="min-h-12 rounded-xl border border-[#d9d3c7] bg-white px-3">
              {salon.eventTypes.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            {tr("Invitados")}
            <input type="number" min={10} max={250} value={n} onChange={(e) => setN(Number(e.target.value) || 0)} className="min-h-12 rounded-xl border border-[#d9d3c7] bg-white px-3" />
          </label>
          <button type="submit" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#1c1b19] px-6 text-sm font-medium tracking-wide text-[#f4f1ea]">
            <MessageCircle className="h-4 w-4" aria-hidden /> {tr("Consultar mi fecha")}
          </button>
          <p className="text-xs text-black/50">{tr("Se abre WhatsApp con el mensaje armado. No guardamos nada.")}</p>
        </form>
      </div>
    </section>
  );
}
