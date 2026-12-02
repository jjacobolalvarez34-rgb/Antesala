'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Clapperboard, Move3d, X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

import { useT } from '@/components/i18n/Lang';

import { useModeHrefs } from './TourChooser';

/** La elección de modo del recorrido (D-097): se carga aparte, al tocar "Recorrido 3D". */
export default function TourChooser({
  slug,
  open,
  onClose,
  terrain = false,
}: {
  slug: string;
  open: boolean;
  onClose: () => void;
  /** glamping: el terreno y los alojamientos, no el edificio y los pisos */
  terrain?: boolean;
}) {
  const tr = useT();
  const titleId = useId();
  const { guided, free } = useModeHrefs(slug, {});
  const first = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (!open) return;
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const options = [
    {
      href: guided,
      icon: Clapperboard,
      title: tr('Modo guiado'),
      text: tr(
        terrain
          ? 'Como un video: llegas al terreno y eliges tu alojamiento. Más liviano, ideal en el celular.'
          : 'Como un video: llegas al edificio, eliges el piso y la habitación. Más liviano, ideal en el celular.',
      ),
    },
    {
      href: free,
      icon: Move3d,
      title: tr('Modo libre'),
      text: tr(
        terrain
          ? 'El terreno en 3D a tu ritmo: lo recorres y entras a cada alojamiento.'
          : 'El edificio en 3D a tu ritmo: lo giras, abres los pisos y entras a las habitaciones.',
      ),
    },
  ];

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="elegir"
          className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/60 p-0 backdrop-blur-[2px] md:items-center md:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="w-full max-w-2xl rounded-t-2xl bg-background p-5 text-left pb-[calc(1.25rem+var(--safe-bottom,0px))] text-foreground shadow-2xl md:rounded-[var(--hotel-r-card,6px)] md:p-8"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[0.6875rem] font-medium tracking-[0.24em] text-muted-foreground uppercase">{tr('Recorrido 3D')}</p>
                <h2 id={titleId} className="mt-2 font-display text-3xl leading-none md:text-4xl">
                  {tr('¿Cómo quieres recorrerlo?')}
                </h2>
              </div>
              <button type="button" onClick={onClose} aria-label={tr('Cerrar')} className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center text-foreground/70 hover:text-foreground">
                <X aria-hidden className="size-5" strokeWidth={1.5} />
              </button>
            </div>
            <div className="mt-6 grid gap-3 md:grid-cols-2">
              {options.map(({ href, icon: Icon, title, text }, i) => (
                <Link
                  key={title}
                  ref={i === 0 ? first : undefined}
                  href={href}
                  onClick={onClose}
                  className="group flex flex-col rounded-[var(--hotel-r-card,6px)] border border-border p-5 transition-colors hover:border-ink/40 hover:bg-card focus-visible:border-ink/60"
                >
                  <Icon aria-hidden className="size-6 text-accent" strokeWidth={1.5} />
                  <span className="mt-4 font-display text-2xl leading-none">{title}</span>
                  <span className="mt-2 text-sm text-pretty text-muted-foreground">{text}</span>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium">
                    {tr('Entrar')}
                    <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

