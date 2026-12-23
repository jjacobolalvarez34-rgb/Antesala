import c from './espacio.module.css';

/** El símbolo del lugar (public/<slug>/logo.svg), pintado del color del texto. Decorativo: el nombre va al lado. */
export function Simbolo({ logo, grande = false }: { logo: string | undefined; grande?: boolean }) {
  if (!logo) return null;
  return <span className={c.simbolo} data-grande={grande || undefined} style={{ maskImage: `url(${logo})`, WebkitMaskImage: `url(${logo})` }} aria-hidden />;
}
