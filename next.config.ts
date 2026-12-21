import type { NextConfig } from 'next';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// Sitio 100% estático (`out/`): lo empaqueta Capacitor para Android y se puede
// subir igual a cualquier hosting (la política de privacidad tiene que tener URL pública).
// Sin servidor, así que no hay headers acá: si se publica en Netlify, van en netlify.toml.
const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  env: {
    NEXT_PUBLIC_APP_VERSION: pkg.version,
  },
};

export default nextConfig;
