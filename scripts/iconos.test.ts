import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Los íconos los genera scripts/generar-iconos.py a partir del logo de Flor (assets/marca/).
// El workflow Android los copia sobre el proyecto que crea `npx cap add android`.
const RES = join(__dirname, '..', 'assets', 'android', 'res');

function tamPng(ruta: string): [number, number] {
  const b = readFileSync(ruta);
  expect(b.subarray(1, 4).toString()).toBe('PNG');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

const DENSIDADES: Record<string, number> = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

describe('íconos de Android', () => {
  it.each(Object.entries(DENSIDADES))('mipmap-%s: clásico, redondo y capa del adaptable con el tamaño justo', (d, k) => {
    const carpeta = join(RES, `mipmap-${d}`);
    expect(tamPng(join(carpeta, 'ic_launcher.png'))).toEqual([48 * k, 48 * k]);
    expect(tamPng(join(carpeta, 'ic_launcher_round.png'))).toEqual([48 * k, 48 * k]);
    expect(tamPng(join(carpeta, 'ic_launcher_foreground.png'))).toEqual([108 * k, 108 * k]);
  });

  it('el fondo del ícono adaptable es el verde del logo', () => {
    const xml = readFileSync(join(RES, 'values', 'ic_launcher_background.xml'), 'utf8');
    expect(xml).toContain('<color name="ic_launcher_background">#0D5128</color>');
  });

  it('reemplaza todos los splash de la plantilla de Capacitor', () => {
    for (const c of ['drawable', 'drawable-port-xxxhdpi', 'drawable-land-xxxhdpi', 'drawable-port-mdpi', 'drawable-land-mdpi']) {
      expect(existsSync(join(RES, c, 'splash.png'))).toBe(true);
    }
    expect(tamPng(join(RES, 'drawable-port-xxxhdpi', 'splash.png'))).toEqual([1280, 1920]);
  });

  it('el workflow copia los íconos después de crear el proyecto Android', () => {
    const wf = readFileSync(join(__dirname, '..', '.github', 'workflows', 'android.yml'), 'utf8');
    const crear = wf.indexOf('npx cap add android');
    const copiar = wf.indexOf('cp -r assets/android/res/. android/app/src/main/res/');
    expect(crear).toBeGreaterThan(-1);
    expect(copiar).toBeGreaterThan(crear);
  });
});
