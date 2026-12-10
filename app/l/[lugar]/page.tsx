import type { Metadata } from 'next';

import { LotesPage, lotesMetadata, lotesStaticParams } from '@/app/_demo/lotes';

// la página vive en app/_demo/lotes.tsx
export const dynamicParams = false;
export const generateStaticParams = lotesStaticParams;

export async function generateMetadata({ params }: PageProps<'/l/[lugar]'>): Promise<Metadata> {
  return lotesMetadata((await params).lugar);
}

export default async function Page({ params }: PageProps<'/l/[lugar]'>) {
  return LotesPage((await params).lugar);
}
