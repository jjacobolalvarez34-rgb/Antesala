import type { Metadata } from 'next';

import { SalonPage, salonMetadata, salonStaticParams } from '@/app/_demo/salon';

// la página vive en app/_demo/salon.tsx (la comparte con /en/s/...)
export const dynamicParams = false;
export const generateStaticParams = salonStaticParams;

export async function generateMetadata({ params }: PageProps<'/s/[salon]'>): Promise<Metadata> {
  return salonMetadata((await params).salon, 'es');
}

export default async function Page({ params }: PageProps<'/s/[salon]'>) {
  return SalonPage((await params).salon, 'es');
}
