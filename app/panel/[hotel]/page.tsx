import { redirect } from 'next/navigation';

/** /panel/<hotel> lleva al panel del hotel, con su marca (/h/<hotel>/panel); el enlace secreto se conserva. */
export default async function PanelAlias({
  params,
  searchParams,
}: {
  params: Promise<{ hotel: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { hotel } = await params;
  const sp = await searchParams;
  const q = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]] : []))).toString();
  redirect(`/h/${hotel}/panel${q ? `?${q}` : ''}` as Parameters<typeof redirect>[0]);
}
