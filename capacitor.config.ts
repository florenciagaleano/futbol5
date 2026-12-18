import type { CapacitorConfig } from '@capacitor/cli';

// appId confirmado por Flor (F5-03, 17/12). NUNCA cambiarlo: Play identifica la app por este ID.
const config: CapacitorConfig = {
  appId: 'ar.fulpago.app',
  appName: 'Fulpago',
  webDir: 'out',
  android: {
    // Sin contenido remoto: todo el sitio va dentro del APK/AAB.
    allowMixedContent: false,
  },
};

export default config;
