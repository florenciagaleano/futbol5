'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/', label: 'Partido', icono: '⚽' },
  { href: '/jugadores/', label: 'Jugadores', icono: '👥' },
  { href: '/cancha/', label: 'Cancha', icono: '💸' },
];

export function Nav() {
  const path = usePathname();
  const activo = (href: string) => (href === '/' ? path === '/' : path?.startsWith(href.slice(0, -1)));
  return (
    <nav
      style={{ bottom: 'var(--alto-banner, 0px)' }}
      className="sticky z-10 -mx-4 mt-6 grid grid-cols-3 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      aria-label="Secciones"
    >
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={activo(t.href) ? 'page' : undefined}
          className={`flex flex-col items-center py-2 text-xs font-medium ${
            activo(t.href) ? 'text-cancha' : 'text-stone-500'
          }`}
        >
          <span className="text-xl" aria-hidden>
            {t.icono}
          </span>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
