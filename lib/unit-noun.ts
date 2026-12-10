/** Cómo se llama cada unidad de un proyecto ("apartamento" o "unidad"). Sin node:fs: lo usan componentes de cliente. */
export const unitNoun = (p: { unit?: { one: string; many: string } }) => {
  const n = p.unit ?? { one: 'apartamento', many: 'apartamentos' };
  const cap = (w: string) => w[0]!.toUpperCase() + w.slice(1);
  return { ...n, One: cap(n.one), Many: cap(n.many) };
};
