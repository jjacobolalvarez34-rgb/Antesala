import type { Metadata, Viewport } from 'next';

import { EspacioPage, espacioMetadata, espacioStaticParams } from '@/app/_demo/lugar-e';

// la página vive en app/_demo/lugar-e.tsx (español aquí, inglés en /en/e)
export const dynamicParams = false;
export const generateStaticParams = espacioStaticParams;

export async function generateMetadata({ params }: PageProps<'/e/[lugar]'>): Promise<Metadata> {
  return espacioMetadata((await params).lugar);
}

export const viewport: Viewport = { themeColor: '#111B33' };

export default async function Page({ params }: PageProps<'/e/[lugar]'>) {
  return EspacioPage((await params).lugar);
}
