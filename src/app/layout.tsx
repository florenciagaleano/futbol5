import type { Metadata, Viewport } from 'next';
import { Nav } from '@/components/Nav';
import { PromoGrande } from '@/components/Promo';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Fútbol 5', template: '%s · Fútbol 5' },
  description: 'Armá equipos parejos para el partido y dividí la cancha sin vueltas.',
  applicationName: 'Fútbol 5',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#15803d',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <body className="min-h-dvh antialiased">
        <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4">
          <main className="flex-1 pb-4">{children}</main>
          <Nav />
          {/* Lugar del banner de AdMob, que se dibuja encima de la app abajo de todo (0 si no hay). */}
          <div aria-hidden="true" style={{ height: 'var(--alto-banner, 0px)' }} />
        </div>
        <PromoGrande />
      </body>
    </html>
  );
}
