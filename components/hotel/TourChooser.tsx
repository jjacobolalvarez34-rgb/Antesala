'use client';

import Link from 'next/link';
import type { Route } from 'next';
import dynamic from 'next/dynamic';
import { useState, type ReactNode } from 'react';

import { useLang, useRoutes, useT } from '@/components/i18n/Lang';

// el diálogo (con Motion) se baja solo al tocar el botón: el encabezado va en todas las páginas
const TourChooser = dynamic(() => import('./TourChooserDialog'), { ssr: false });
import { cn } from '@/lib/utils';

/*
 * Recorrido 3D con dos modos (pedido de Jacobo, 2026-11-26: "recorrido 3D, y que te diga si
 * quieres el modo guiado o el modo libre"):
 *  - guiado (D-095): imágenes prerenderizadas, como un video; liviano;
 *  - libre: el 3D en vivo.
 * Un solo botón abre la elección, y dentro de cada modo un selector lleva al mismo lugar en el
 * otro (el mismo piso, la misma habitación).
 */

type Place = { level?: string | null; unit?: string | null };

/** El mismo lugar en cada modo. */
export function useModeHrefs(slug: string, place: Place) {
  const routes = useRoutes();
  const guided = (place.unit ? `${routes.guiada(slug)}?u=${place.unit}` : place.level ? `${routes.guiada(slug)}?piso=${place.level}` : routes.guiada(slug)) as Route;
  const free = place.unit ? routes.unidad(slug, place.unit) : place.level ? routes.piso(slug, place.level) : routes.explorar(slug);
  return { guided, free };
}

/** "Recorrido 3D": si el hotel tiene vista guiada, pregunta el modo; si no, entra al libre. */
export function TourButton({
  slug,
  guided,
  libre = true,
  terrain = false,
  className,
  children,
}: {
  slug: string;
  guided: boolean;
  /** glamping: los textos hablan del terreno (D-101) */
  terrain?: boolean;
  /** hay modo libre; si no, el botón va directo al guiado (D-101) */
  libre?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const routes = useRoutes();
  const [open, setOpen] = useState(false);
  // sin modo libre, o en un glamping (el guiado es el predeterminado; Jacobo, 2026-12-02): directo al guiado
  if (guided && (!libre || terrain)) {
    return (
      <Link href={routes.guiada(slug)} className={className}>
        {children}
      </Link>
    );
  }
  if (!guided) {
    return (
      <Link href={routes.explorar(slug)} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className={className}>
        {children}
      </button>
      {open ? <TourChooser slug={slug} open terrain={terrain} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

/** "Guiado | Libre" dentro de cada modo: el mismo lugar en el otro modo. */
export function ModeSwitch({ slug, current, place, className }: { slug: string; current: 'guiado' | 'libre'; place: Place; className?: string }) {
  const tr = useT();
  const lang = useLang();
  const { guided, free } = useModeHrefs(slug, place);
  // "Libre" aquí es el modo, no la disponibilidad ("Libre" → "Available" en el diccionario)
  const items = [
    { key: 'guiado', href: guided, label: tr('Guiado') },
    { key: 'libre', href: free, label: lang === 'es' ? 'Libre' : 'Free' },
  ] as const;
  return (
    <div role="group" aria-label={tr('Modo del recorrido')} className={cn('flex rounded-full bg-bone/10 p-0.5 text-xs', className)}>
      {items.map((it) =>
        it.key === current ? (
          <span key={it.key} aria-current="true" className="inline-flex min-h-8 items-center rounded-full bg-bone px-3 font-medium text-ink">
            {it.label}
          </span>
        ) : (
          <Link key={it.key} href={it.href} className="inline-flex min-h-8 items-center rounded-full px-3 font-medium text-bone/80 transition-colors hover:text-bone">
            {it.label}
          </Link>
        ),
      )}
    </div>
  );
}
