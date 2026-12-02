import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Motor de reservas (ejemplo)', robots: { index: false } };

/**
 * Motor de reservas de EJEMPLO (docs/MOTOR.md): muestra lo que el botón "Reservar en línea" le
 * entrega al motor de un hotel (habitación, fechas, huéspedes). Con un hotel real, su
 * `contact.bookingUrl` apunta a su propio motor y esta página no se usa.
 */
export default async function MotorDemo({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : '—');
  const fmt = (d: string) => {
    const t = new Date(`${d}T12:00:00`);
    return Number.isNaN(t.getTime()) ? d : new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }).format(t);
  };
  const rows = [
    ['Hotel', get('hotel')],
    ['Habitación', get('hab')],
    ['Llegada', fmt(get('in'))],
    ['Salida', fmt(get('out'))],
    ['Huéspedes', get('adultos')],
  ];
  return (
    <main className="mx-auto max-w-xl px-5 py-16 font-sans">
      <p className="text-xs tracking-[0.2em] text-neutral-500 uppercase">Ejemplo · motor de reservas del hotel</p>
      <h1 className="mt-3 text-3xl font-semibold">Así llega la reserva a su motor</h1>
      <p className="mt-3 text-neutral-600">
        El botón &quot;Reservar en línea&quot; de Antesala abre el motor de reservas del hotel con la habitación y las fechas que el
        huésped eligió. Aquí iría su motor (Cloudbeds, SiteMinder, el que use); esta página solo muestra lo que recibe.
      </p>
      <dl className="mt-8 divide-y rounded-2xl border">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-5 py-3">
            <dt className="text-neutral-500">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-sm text-neutral-500">
        Dirección que recibió el motor: <code className="break-all">/motor-demo?{new URLSearchParams(sp as Record<string, string>).toString()}</code>
      </p>
      <Link href="/" className="mt-8 inline-block text-sm underline">
        Volver a Antesala
      </Link>
    </main>
  );
}
