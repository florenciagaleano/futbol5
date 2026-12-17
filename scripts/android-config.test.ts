import { describe, expect, it } from 'vitest';
import { ADMOB_APP_ID_PRUEBA, conAdmobAppId, conVersion, elegirAppId, versionCodeValido } from './android-config';

const MANIFEST = `<manifest>
    <application android:label="x">
        <activity android:name=".MainActivity" />
    </application>
</manifest>`;

describe('conAdmobAppId', () => {
  it('agrega el meta-data de AdMob dentro de <application>', () => {
    const m = conAdmobAppId(MANIFEST, ADMOB_APP_ID_PRUEBA);
    expect(m).toContain(`android:name="com.google.android.gms.ads.APPLICATION_ID"`);
    expect(m).toContain(`android:value="${ADMOB_APP_ID_PRUEBA}"`);
    expect(m.indexOf('APPLICATION_ID')).toBeLessThan(m.indexOf('</application>'));
  });
  it('si ya estaba, lo reemplaza (no lo duplica)', () => {
    const una = conAdmobAppId(MANIFEST, ADMOB_APP_ID_PRUEBA);
    const dos = conAdmobAppId(una, 'ca-app-pub-1234567890123456~1234567890');
    expect(dos.match(/APPLICATION_ID/g)).toHaveLength(1);
    expect(dos).toContain('ca-app-pub-1234567890123456~1234567890');
  });
  it('falla si el manifest no tiene <application>', () => {
    expect(() => conAdmobAppId('<manifest/>', ADMOB_APP_ID_PRUEBA)).toThrow();
  });
});

describe('elegirAppId', () => {
  it('sin variable usa el ID de app de prueba oficial', () => {
    expect(ADMOB_APP_ID_PRUEBA).toBe('ca-app-pub-3940256099942544~3347511713');
    expect(elegirAppId(undefined)).toBe(ADMOB_APP_ID_PRUEBA);
    expect(elegirAppId('')).toBe(ADMOB_APP_ID_PRUEBA);
  });
  it('acepta un ID real con formato válido y rechaza cualquier otra cosa', () => {
    expect(elegirAppId('ca-app-pub-1234567890123456~1234567890')).toBe('ca-app-pub-1234567890123456~1234567890');
    expect(() => elegirAppId('ca-app-pub-1234567890123456/1234567890')).toThrow(); // eso es un bloque, no una app
    expect(() => elegirAppId('"/><evil')).toThrow();
  });
});

describe('conVersion', () => {
  const GRADLE = `defaultConfig {\n        versionCode 1\n        versionName "1.0"\n    }`;
  it('pone versionCode y versionName', () => {
    expect(conVersion(GRADLE, 7, '0.2.0')).toBe(`defaultConfig {\n        versionCode 7\n        versionName "0.2.0"\n    }`);
  });
  it('valida el versionCode', () => {
    expect(versionCodeValido(1)).toBe(true);
    expect(versionCodeValido(2100000000)).toBe(true);
    expect(versionCodeValido(0)).toBe(false);
    expect(versionCodeValido(2100000001)).toBe(false);
    expect(versionCodeValido(1.5)).toBe(false);
    expect(() => conVersion(GRADLE, 0, '1.0.0')).toThrow();
    expect(() => conVersion(GRADLE, 1, '1.0"; evil')).toThrow();
  });
});
