'use client';

import { Move3d } from 'lucide-react';

import { useT } from '@/components/i18n/Lang';
import { useTour } from '@/lib/store';
import { cn } from '@/lib/utils';

/** En la ficha sin 3D (modo ficha): enciende la maqueta 3D de la habitación. */
export function View3dButton({ className }: { className?: string }) {
  const tr = useT();
  const ficha = useTour((s) => s.ficha);
  const setFicha = useTour((s) => s.setFicha);
  // si el equipo es justo, al pedirlo sale la pregunta de siempre (D-025)
  const ok = useTour((s) => s.quality !== null && s.quality !== 'lista' && s.consent !== 'declined');
  if (!ficha || !ok) return null;
  return (
    <button
      type="button"
      onClick={() => setFicha(false)}
      className={cn(
        'inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm transition-colors hover:border-ink/40 hover:bg-card',
        className,
      )}
    >
      <Move3d aria-hidden className="size-4" strokeWidth={1.5} />
      {tr('Ver en 3D')}
    </button>
  );
}
