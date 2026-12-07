"use client";

import { ChevronLeft, ChevronRight, MessageCircle } from "lucide-react";
import { useMemo, useState } from "react";

import type { Salon } from "@/lib/salon";

import { MontajeViewer } from "./MontajeViewer";

const cop = (n: number) => "$ " + n.toLocaleString("es-CO");
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["L", "M", "M", "J", "V", "S", "D"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function SalonView({ salon, urls }: { salon: Salon; urls: Record<string, string> }) {
  // lo que se ve en el 360°: un montaje del salón o un espacio de afuera
  const [vista, setVista] = useState<{ kind: "montaje" | "area"; id: string }>({ kind: "montaje", id: salon.montajes[0]!.id });
  const montaje = salon.montajes.find((m) => m.id === vista.id) ?? salon.montajes[0]!;
  const area = vista.kind === "area" ? salon.plan.areas.find((a) => a.id === vista.id) : undefined;
  const pano = area?.pano ?? montaje.pano;

  const wa = (texto: string) => `https://wa.me/${salon.whatsapp}?text=${encodeURIComponent(texto)}`;

  return (
    <main className="min-h-dvh bg-[#f4f1ea] text-[#1c1b19]">
      <div className="bg-[#1c1b19] px-4 py-2 text-center text-[11px] tracking-wide text-[#f4f1ea]/85">{salon.notice}</div>

      {/* portada */}
      <section className="relative isolate flex min-h-[78svh] items-end overflow-hidden">
        {urls.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={urls.cover} alt={salon.cover.alt} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 -z-10 flex items-center justify-center bg-[#d9d3c7] text-sm text-black/50">Imagen pendiente: {salon.cover.src}</div>
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
        <div className="mx-auto w-full max-w-5xl px-5 pb-10 text-white">
          <p className="text-xs uppercase tracking-[0.2em] text-white/75">{salon.city} · salón de eventos</p>
          <h1 className="mt-2 font-display text-5xl leading-none md:text-7xl">{salon.name}</h1>
          <p className="mt-3 text-lg text-white/90">{salon.tagline}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#montajes" className="inline-flex min-h-12 items-center rounded-full bg-[#f4f1ea] px-6 text-sm font-medium tracking-wide text-[#1c1b19]">
              Ver el salón montado
            </a>
            <a href="#fecha" className="inline-flex min-h-12 items-center rounded-full border border-white/60 px-6 text-sm font-medium tracking-wide text-white">
              Consultar mi fecha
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
        <h2 className="font-display text-3xl md:text-4xl">El mismo salón, montado para su evento</h2>
        <p className="mt-2 text-sm text-black/65">Cambie de montaje: la vista se queda en el mismo punto, así se ve la diferencia.</p>
        <div className="mt-5 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Montajes">
          {salon.montajes.map((m) => {
            const on = vista.kind === "montaje" && vista.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setVista({ kind: "montaje", id: m.id })}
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
          <MontajeViewer url={urls[pano.src] ?? ""} alt={pano.alt} file={pano.src} />
        </div>
      </div>
      <section className="mx-auto max-w-5xl px-5 pt-5">
        {area ? (
          <p className="text-sm text-black/70">
            {area.name}. <button type="button" className="underline" onClick={() => setVista({ kind: "montaje", id: montaje.id })}>Volver al salón</button>
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#7d5f3b]">{montaje.name} · {montaje.capacity}</p>
              <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                {montaje.includes.map((i) => (
                  <li key={i} className="before:mr-2 before:text-[#7d5f3b] before:content-['—']">{i}</li>
                ))}
              </ul>
            </div>
            <p className="text-sm">
              Desde <span className="font-display text-2xl">{cop(montaje.priceFrom)}</span>
              <span className="block text-xs text-black/55">Precio de ejemplo</span>
            </p>
          </div>
        )}
      </section>

      {/* más espacios */}
      <section className="mx-auto max-w-5xl px-5 pt-14">
        <h2 className="font-display text-3xl md:text-4xl">Afuera también hay fiesta</h2>
        <p className="mt-2 text-sm text-black/65">Toque la terraza o el jardín para verlos en 360°.</p>
        <Plano salon={salon} activo={area?.id} onPick={(id) => { setVista({ kind: "area", id }); document.getElementById("montajes")?.scrollIntoView({ behavior: "smooth" }); }} />
      </section>

      {/* calendario y cotización */}
      <Fecha salon={salon} wa={wa} />

      <footer className="mx-auto max-w-5xl px-5 pb-28 pt-12 text-center text-xs text-black/50">
        {salon.notice}. Con tecnología de Antesala.
      </footer>

      {/* consultar siempre a la mano (regla 4) */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#d9d3c7] bg-[#f4f1ea]/95 px-4 py-3 backdrop-blur md:hidden">
        <a href="#fecha" className="flex min-h-12 items-center justify-center rounded-full bg-[#1c1b19] text-sm font-medium tracking-wide text-[#f4f1ea]">
          Consultar mi fecha
        </a>
      </div>
    </main>
  );
}

function Plano({ salon, activo, onPick }: { salon: Salon; activo?: string; onPick: (id: string) => void }) {
  const { width, height, areas } = salon.plan;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="mt-5 w-full max-w-xl rounded-2xl bg-[#e6eedc]" role="group" aria-label="Plano del lugar">
      {areas.map((a) => {
        const [x, y, w, h] = a.rect;
        const toca = Boolean(a.pano);
        const on = activo === a.id;
        const fill = a.id === "jardin" ? "#cfdcbf" : a.id === "salon" ? "#f4f1ea" : "#e7ddcf";
        return (
          <g
            key={a.id}
            onClick={toca ? () => onPick(a.id) : undefined}
            className={toca ? "cursor-pointer" : undefined}
            role={toca ? "button" : undefined}
            aria-label={toca ? `Ver ${a.name} en 360°` : a.name}
            tabIndex={toca ? 0 : undefined}
            onKeyDown={toca ? (e) => (e.key === "Enter" || e.key === " ") && onPick(a.id) : undefined}
          >
            <rect x={x} y={y} width={w} height={h} rx={0.4} fill={on ? "#7d5f3b" : fill} stroke="#1c1b19" strokeOpacity={0.35} strokeWidth={0.15} />
            <text x={x + w / 2} y={y + h / 2} textAnchor="middle" dominantBaseline="middle" fontSize={1.6} fill={on ? "#f4f1ea" : "#1c1b19"}>
              {a.name}{toca ? " · 360°" : ""}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Fecha({ salon, wa }: { salon: Salon; wa: (t: string) => string }) {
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
  const legible = fecha ? new Date(fecha + "T12:00").toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "";
  const msg = `Hola, quiero consultar ${salon.name} para un evento de ${tipo.toLowerCase()}${legible ? ` el ${legible}` : ""} con ${n} invitados.`;

  return (
    <section id="fecha" className="mx-auto max-w-5xl scroll-mt-4 px-5 pt-14">
      <h2 className="font-display text-3xl md:text-4xl">Consultar mi fecha</h2>
      <p className="mt-2 text-sm text-black/65">Fechas de ejemplo. Escoja una libre y le respondemos por WhatsApp.</p>
      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div>
          <div className="flex items-center justify-between">
            <button type="button" aria-label="Mes anterior" disabled={mes === 0} onClick={() => setMes(mes - 1)} className="flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-30">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <p className="text-sm font-medium capitalize">{MESES[base.getMonth()]} {base.getFullYear()}</p>
            <button type="button" aria-label="Mes siguiente" disabled={mes === 5} onClick={() => setMes(mes + 1)} className="flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-30">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[11px] text-black/50">
            {DIAS.map((d, i) => <span key={i}>{d}</span>)}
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
                  aria-label={`${i + 1}: ${st === "opcion" ? "con opción" : st}`}
                  className={`flex aspect-square min-h-10 items-center justify-center rounded-lg text-sm ${cls}`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-black/60">
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-[#d8e8cf]" />Libre</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-[#f1d9a8]" />Con opción</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-[#d9d3c7]" />Ocupado</span>
          </div>
        </div>
        <form className="grid content-start gap-4" onSubmit={(e) => { e.preventDefault(); window.open(wa(msg), "_blank", "noopener"); }}>
          <label className="grid gap-1 text-sm">
            Fecha
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="min-h-12 rounded-xl border border-[#d9d3c7] bg-white px-3" />
          </label>
          <label className="grid gap-1 text-sm">
            Tipo de evento
            <select value={tipo} onChange={(e) => setTipo(e.target.value)} className="min-h-12 rounded-xl border border-[#d9d3c7] bg-white px-3">
              {salon.eventTypes.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            Invitados
            <input type="number" min={10} max={250} value={n} onChange={(e) => setN(Number(e.target.value) || 0)} className="min-h-12 rounded-xl border border-[#d9d3c7] bg-white px-3" />
          </label>
          <button type="submit" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#1c1b19] px-6 text-sm font-medium tracking-wide text-[#f4f1ea]">
            <MessageCircle className="h-4 w-4" aria-hidden /> Consultar mi fecha
          </button>
          <p className="text-xs text-black/50">Se abre WhatsApp con el mensaje armado. No guardamos nada.</p>
        </form>
      </div>
    </section>
  );
}
