import type { Metadata, Viewport } from 'next';
import Script from 'next/script';

import { SceneHost } from '@/components/scene/SceneHost';
import { fontVariables } from '@/lib/fonts';
import { SITE_URL } from '@/lib/og';

import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Antesala', template: '%s' },
  description: 'La visita antes de llegar.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#f4f1ea',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning lang="es" className={fontVariables}>
      <body>
        {/* el 3D de las demos, compartido por los dos idiomas (SceneHost) */}
        <SceneHost />
        {children}
        {/* visitas con Vercel Web Analytics (2026-12-10; se activa en Vercel → Analytics). Sin cookies ni datos
            personales; cuenta también los cambios de página. Solo en producción: en local no existe la ruta */}
        {process.env.VERCEL ? (
          <>
            <Script id="va" strategy="afterInteractive">{'window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };'}</Script>
            <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />
          </>
        ) : null}
      </body>
    </html>
  );
}
