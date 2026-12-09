import type { Metadata } from 'next';

import { SalonPage, salonMetadata, salonStaticParams } from '@/app/_demo/salon';

// la página vive en app/_demo/salon.tsx (inglés, D-094)
export const dynamicParams = false;
export const generateStaticParams = salonStaticParams;

export async function generateMetadata({ params }: PageProps<'/en/s/[salon]'>): Promise<Metadata> {
  return salonMetadata((await params).salon, 'en');
}

export default async function Page({ params }: PageProps<'/en/s/[salon]'>) {
  return SalonPage((await params).salon, 'en');
}
