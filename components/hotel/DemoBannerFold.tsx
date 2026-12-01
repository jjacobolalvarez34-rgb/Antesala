'use client';

import { ChevronDown, ChevronUp } from 'lucide-react';
import { useSelectedLayoutSegments } from 'next/navigation';
import { useSyncExternalStore, type ReactNode } from 'react';

import { LangSwitch } from '@/components/i18n/LangSwitch';

const KEY = 'antesala:franja';
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const read = () => {
  try {
    return sessionStorage.getItem(KEY) === 'abierta';
  } catch {
    return false;
  }
};

/**
 * La franja de la demo, plegable (Jacobo, 2026-11-26: "en el celular satura muchísimo la vista, y
 * necesito que se oculte para cuando lo vaya a vender"). Va plegada por defecto: arriba queda solo
 * una cinta pequeña que dice que es una demo (regla 7) y que la baja al tocarla. El idioma va
 * aparte, siempre a la mano. Recuerda lo elegido durante la visita.
 */
export function DemoBannerFold({ label, hideLabel = 'Ocultar', children }: { label: string; hideLabel?: string; children: ReactNode }) {
  // lo elegido en la visita (sessionStorage); en el servidor, plegada
  const open = useSyncExternalStore(subscribe, read, () => false);
  const toggle = (v: boolean) => {
    try {
      sessionStorage.setItem(KEY, v ? 'abierta' : 'plegada');
    } catch {
      /* sin almacenamiento */
    }
    listeners.forEach((l) => l());
  };
  // el panel del gerente no es una página para el huésped: sin la franja (ni el menú del sitio)
  const segments = useSelectedLayoutSegments();
  if (segments[0] === 'panel') return null;

  return (
    <div data-demo-banner className="pointer-events-none relative z-[60]">
      {/* abre con CSS (sin Motion: esta franja va en todas las páginas y pesaba en el JS inicial) */}
      {open ? (
        <div role="note" className="pointer-events-auto animate-in overflow-hidden bg-ink text-bone duration-300 fade-in slide-in-from-top-2">
          {children}
          <button
            type="button"
            onClick={() => toggle(false)}
            className="mx-auto flex min-h-7 items-center gap-1 px-3 pb-1 text-[0.6875rem] tracking-wide text-bone/60 hover:text-bone"
          >
            <ChevronUp aria-hidden className="size-3.5" />
            {hideLabel}
          </button>
        </div>
      ) : null}
      {!open ? (
        // plegada: una tira delgada propia (colgando encima tapaba el menú y el nombre del hotel)
        <div className="pointer-events-auto flex h-6 items-center justify-center gap-2 bg-ink px-2 text-bone">
          <button
            type="button"
            onClick={() => toggle(true)}
            aria-expanded={false}
            className="relative inline-flex h-6 items-center gap-1 px-2 text-[0.6875rem] tracking-wide text-bone/80 transition-colors after:absolute after:-inset-x-1 after:-inset-y-2.5 after:content-[''] hover:text-bone"
          >
            {label}
            <ChevronDown aria-hidden className="size-3.5" />
          </button>
          <span aria-hidden className="h-3 w-px bg-bone/20" />
          <LangSwitch className="[&_a]:min-h-5 [&_a]:px-2 [&_a]:text-[0.625rem]" />
        </div>
      ) : null}
    </div>
  );
}
