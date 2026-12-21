import type { Metadata, Viewport } from 'next';

import { EspacioPage, espacioMetadata, espacioStaticParams } from '@/app/_demo/lugar-e';

// la página vive en app/_demo/lugar-e.tsx (inglés, D-094)
export const dynamicParams = false;
export const generateStaticParams = espacioStaticParams;

export async function generateMetadata({ params }: PageProps<'/en/e/[lugar]'>): Promise<Metadata> {
  return espacioMetadata((await params).lugar, 'en');
}

export const viewport: Viewport = { themeColor: '#111B33' };

export default async function Page({ params }: PageProps<'/en/e/[lugar]'>) {
  return EspacioPage((await params).lugar, 'en');
}
