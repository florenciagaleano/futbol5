// Ajusta el proyecto Android que genera `npx cap add android`:
// - meta-data con el ID de app de AdMob (de prueba si no viene ADMOB_APP_ID)
// - versionCode (VERSION_CODE) y versionName (package.json)
// Uso (Node ≥ 22.18): node scripts/android-config.ts
// Sin imports relativos para poder correrlo con Node directo.

export const ADMOB_APP_ID_PRUEBA = 'ca-app-pub-3940256099942544~3347511713';
const ID_APP = /^ca-app-pub-\d{16}~\d{10}$/;
const META = 'com.google.android.gms.ads.APPLICATION_ID';

export function elegirAppId(desdeEnv: string | undefined): string {
  if (!desdeEnv) return ADMOB_APP_ID_PRUEBA;
  if (!ID_APP.test(desdeEnv)) throw new Error('ADMOB_APP_ID no tiene formato ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY');
  return desdeEnv;
}

export function conAdmobAppId(manifest: string, appId: string): string {
  const linea = `<meta-data android:name="${META}" android:value="${appId}" />`;
  const existente = new RegExp(`<meta-data[^>]*android:name="${META.replace(/\./g, '\\.')}"[^>]*/>`);
  if (existente.test(manifest)) return manifest.replace(existente, linea);
  if (!manifest.includes('</application>')) throw new Error('El manifest no tiene <application>');
  return manifest.replace('</application>', `    ${linea}\n    </application>`);
}

export function versionCodeValido(n: number): boolean {
  return Number.isInteger(n) && n >= 1 && n <= 2_100_000_000; // máximo de Google Play
}

export function conVersion(gradle: string, code: number, name: string): string {
  if (!versionCodeValido(code)) throw new Error(`versionCode inválido: ${code}`);
  if (!/^\d+\.\d+\.\d+$/.test(name)) throw new Error(`versionName inválido: ${name}`);
  return gradle.replace(/versionCode \d+/, `versionCode ${code}`).replace(/versionName "[^"]*"/, `versionName "${name}"`);
}

async function main() {
  const { readFileSync, writeFileSync } = await import('node:fs');
  const manifestPath = 'android/app/src/main/AndroidManifest.xml';
  const gradlePath = 'android/app/build.gradle';
  const appId = elegirAppId(process.env.ADMOB_APP_ID);
  writeFileSync(manifestPath, conAdmobAppId(readFileSync(manifestPath, 'utf8'), appId));
  const version = JSON.parse(readFileSync('package.json', 'utf8')).version as string;
  const code = Number(process.env.VERSION_CODE ?? '1');
  writeFileSync(gradlePath, conVersion(readFileSync(gradlePath, 'utf8'), code, version));
  console.log(`Android listo: AdMob ${appId === ADMOB_APP_ID_PRUEBA ? 'de PRUEBA' : 'real'}, versión ${version} (${code})`);
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/android-config.ts')) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
