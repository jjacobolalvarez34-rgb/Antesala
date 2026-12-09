import type { Metadata } from 'next';

import { ProyectoPage, proyectoMetadata, proyectoStaticParams } from '@/app/_demo/proyecto';

// la página vive en app/_demo/proyecto.tsx
export const dynamicParams = false;
export const generateStaticParams = proyectoStaticParams;

export async function generateMetadata({ params }: PageProps<'/p/[proyecto]'>): Promise<Metadata> {
  return proyectoMetadata((await params).proyecto);
}

export default async function Page({ params }: PageProps<'/p/[proyecto]'>) {
  return ProyectoPage((await params).proyecto);
}
