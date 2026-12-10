'use client';

import Link from 'next/link';
import { useSelectedLayoutSegments } from 'next/navigation';
import { Move3d } from 'lucide-react';
import { useEffect, useState } from 'react';

import { BackLink, type BookingSummary } from '@/components/booking/BookingBar';
import { ReserveButton } from '@/components/booking/ReserveSheet';
import { ModeSwitch, TourButton } from '@/components/hotel/TourChooser';
import { useRoutes, useT } from '@/components/i18n/Lang';
import type { Offer } from '@/lib/types';
import { cn } from '@/lib/utils';
import type { WhatsAppContext } from '@/lib/whatsapp';

/** Secciones de la portada del hotel (ids en app/h/[hotel]/page.tsx). */
const SECTIONS = [
  ['habitaciones', 'Habitaciones'],
  ['edificio', 'El edificio'],
  ['ubicacion', 'Ubicación'],
  ['preguntas', 'Preguntas'],
] as const;

/**
 * Encabezado del sitio del hotel (D-078): como la web de un hotel real, menú de
 * secciones, recorrido 3D y Reservar fijo. En la portada va transparente sobre la
 * foto y se vuelve sólido al bajar: oscuro, como el aviso de la demo (Jacobo, 2026-11-25: "se
 * vería mejor oscuro en vez de ese blanco"); los textos son claros en los dos casos. En las vistas con 3D queda la marca en una
 * pastilla oscura, sin tapar la escena.
 */
export function HotelHeader({
  slug,
  name,
  place,
  booking,
  offer,
  listLabel = 'Todas las habitaciones',
  upper = false,
  guided = false,
  libre = true,
  summary,
  unitsLabel,
}: {
  /** en venta o arriendo, "Unidades" / "Apartamentos" en el menú en vez de "Habitaciones" */
  unitsLabel?: string;
  /** hay modo libre (3D); si no, el recorrido es solo el guiado (D-101) */
  libre?: boolean;
  /** para la flecha de volver (la misma lógica de etapas que la barra de reserva) */
  summary: BookingSummary;
  /** el hotel tiene vista guiada (D-095): "Recorrido 3D" pregunta el modo y el 3D lleva el selector */
  guided?: boolean;
  /** el nombre en mayúsculas espaciadas (identidad del hotel, D-086) */
  upper?: boolean;
  /** "Pisos y unidades" o, en un glamping, "Los refugios" */
  listLabel?: string;
  slug: string;
  name: string;
  place: string;
  booking: WhatsAppContext;
  offer?: Offer;
}) {
  const segments = useSelectedLayoutSegments();
  const tr = useT();
  const routes = useRoutes();
  const home = segments.length === 0;
  const inScene = segments[0] === 'explorar' || segments[0] === 'piso' || segments[0] === 'unidad';
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (!home) return;
    const on = () => setScrolled(window.scrollY > 48);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [home]);

  // el panel del gerente tiene su propio encabezado: sin el menú del sitio del huésped
  if (segments[0] === 'panel') return null;

  if (inScene) {
    // con el 3D encendido (data-scene) va en pastillas oscuras sobre la escena; sin 3D, normal
    return (
      <header data-hotel-header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 pt-4 scene:pointer-events-auto scene:text-bone md:px-10 md:pt-6">
        <div className="flex min-w-0 items-center gap-2">
          <BackLink data={summary} className="-ml-2 hover:bg-card scene:ml-0 scene:glass-dark scene:hover:bg-ink" />
          <Link
            href={routes.hotel(slug)}
            className="group flex min-h-11 min-w-0 flex-col justify-center scene:glass-dark scene:rounded-2xl scene:px-4 scene:py-1.5"
          >
            <span className="truncate font-display text-[1.375rem] leading-none tracking-tight">{name}</span>
            <span className="mt-1 hidden text-xs tracking-[0.14em] text-muted-foreground uppercase scene:text-bone/70 sm:block">{place}</span>
          </Link>
        </div>
        <div className="flex items-center gap-2">
          {/* modo libre ⇄ guiado, en el mismo lugar (D-097) */}
          {guided && libre ? (
            <ModeSwitch
              slug={slug}
              current="libre"
              place={{ level: segments[0] === 'piso' ? segments[1] : null, unit: segments[0] === 'unidad' ? segments[1] : null }}
              className="hidden bg-ink/85 p-1 shadow-[0_10px_30px_-12px_rgb(0_0_0/0.5)] scene:flex"
            />
          ) : null}
          {/* a las habitaciones de la portada, no a /lista (una página suelta por la que nadie pasaba; Jacobo, 2026-12-10) */}
          <Link
            href={`${routes.hotel(slug)}#habitaciones` as ReturnType<typeof routes.hotel>}
            className="inline-flex min-h-11 shrink-0 items-center rounded-full border whitespace-nowrap scene:max-md:hidden border-border px-4 text-sm transition-colors hover:border-ink/40 hover:bg-card scene:glass-dark scene:border-bone/20 scene:hover:bg-ink"
          >
            {tr(listLabel)}
          </Link>
        </div>
      </header>
    );
  }

  // sobre la foto de la portada: transparente; si no, sólido y oscuro
  const over = home && !scrolled;
  return (
    <header
      data-hotel-header
      className={cn(
        'sticky top-0 z-30 transition-[background-color,border-color,color] duration-300',
        over ? 'border-b border-transparent bg-transparent text-bone' : 'border-b border-bone/10 bg-ink text-bone',
      )}
    >
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center gap-6 px-5 md:px-10">
        <BackLink data={summary} className="-mr-4 -ml-2 text-bone hover:bg-bone/10" />
        <Link href={routes.hotel(slug)} className="flex min-h-11 flex-col justify-center">
          <span className={upper ? 'font-display text-[1.125rem] leading-none tracking-[0.2em] uppercase' : 'font-display text-[1.5rem] leading-none tracking-tight'}>{name}</span>
          <span className={cn('mt-1 text-[0.625rem] tracking-[0.22em] uppercase', over ? 'text-bone/75' : 'text-bone/55')}>{place}</span>
        </Link>
        <nav aria-label={tr('Secciones')} className="ml-auto hidden items-center gap-7 text-[0.8125rem] lg:flex">
          {SECTIONS.map(([id, label]) => [id, summary.siteKind === 'terreno' ? (id === 'edificio' ? 'El terreno' : id === 'habitaciones' ? 'Alojamientos' : label) : id === 'habitaciones' && unitsLabel ? unitsLabel : label] as const).map(([id, label]) => (
            <a
              key={id}
              href={`${routes.hotel(slug)}#${id}`}
              className="py-2 text-bone/85 underline-offset-[6px] transition-colors hover:text-bone hover:underline"
            >
              {tr(label)}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-2">
          <TourButton
            slug={slug}
            guided={guided}
            libre={libre}
            terrain={summary.siteKind === 'terreno'}
            className={cn(
              // píldora con borde: se lee como botón, no como un enlace más del menú
              'inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-[var(--hotel-r-btn,999px)] border px-3.5 text-[0.8125rem] font-medium transition-colors',
              over ? 'border-bone/60 text-bone hover:bg-bone/10' : 'border-bone/30 text-bone hover:border-bone/70 hover:bg-bone/10',
            )}
          >
            <Move3d aria-hidden className="size-4" strokeWidth={1.5} />
            <span className="hidden sm:inline">{tr('Ver dónde queda')}</span>
            <span className="sm:hidden">{tr('Dónde queda')}</span>
          </TourButton>
          <ReserveButton context={booking} offer={offer} tone="bone" className="max-md:hidden" />
        </div>
      </div>
    </header>
  );
}
