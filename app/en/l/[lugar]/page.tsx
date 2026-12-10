import type { Metadata } from 'next';

import { LotesPage, lotesMetadata, lotesStaticParams } from '@/app/_demo/lotes';

// la página vive en app/_demo/lotes.tsx (inglés, D-094)
export const dynamicParams = false;
export const generateStaticParams = lotesStaticParams;

export async function generateMetadata({ params }: PageProps<'/en/l/[lugar]'>): Promise<Metadata> {
  return lotesMetadata((await params).lugar, 'en');
}

export default async function Page({ params }: PageProps<'/en/l/[lugar]'>) {
  return LotesPage((await params).lugar, 'en');
}
