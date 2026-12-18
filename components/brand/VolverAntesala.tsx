import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

import { AntesalaSymbol } from '@/components/brand/AntesalaLogo';

/**
 * La vuelta a la página de Antesala desde una demo (pedido de Jacobo, 2026-11-12 y 2026-12-17):
 * quien entra desde la web de Antesala tiene por dónde volver. Va sobre fondo oscuro.
 * Es la misma que lleva la franja de los hoteles (DemoBanner).
 */
export function VolverAntesala({ className = '', srLabel = ': volver a la página de Antesala' }: { className?: string; srLabel?: string }) {
  return (
    <Link
      href="/#demos"
      className={`group inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full pr-2.5 pl-1.5 text-xs text-[#f2e8d6]/85 transition-colors hover:bg-white/10 hover:text-[#f2e8d6] ${className}`}
    >
      <ArrowLeft aria-hidden className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
      <AntesalaSymbol tone="oscuro" small className="h-4 w-auto" />
      <span className="font-[family-name:var(--font-cinzel)] tracking-[0.3em]">ANTESALA</span>
      <span className="sr-only">{srLabel}</span>
    </Link>
  );
}
