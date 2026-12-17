import type { CapacitorConfig } from '@capacitor/cli';

// appId PROVISORIO: el definitivo lo confirma Flor en F5-03 y después no se puede cambiar nunca.
const config: CapacitorConfig = {
  appId: 'ar.taller.futbol5',
  appName: 'Fútbol 5',
  webDir: 'out',
  android: {
    // Sin contenido remoto: todo el sitio va dentro del APK/AAB.
    allowMixedContent: false,
  },
};

export default config;
