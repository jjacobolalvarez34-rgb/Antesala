import type { Metadata } from 'next';

import { ProyectoPage, proyectoMetadata, proyectoStaticParams } from '@/app/_demo/proyecto';

// la página vive en app/_demo/proyecto.tsx (inglés, D-094)
export const dynamicParams = false;
export const generateStaticParams = proyectoStaticParams;

export async function generateMetadata({ params }: PageProps<'/en/p/[proyecto]'>): Promise<Metadata> {
  return proyectoMetadata((await params).proyecto, 'en');
}

export default async function Page({ params }: PageProps<'/en/p/[proyecto]'>) {
  return ProyectoPage((await params).proyecto, 'en');
}
