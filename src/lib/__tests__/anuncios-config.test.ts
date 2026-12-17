import { describe, expect, it } from 'vitest';
import {
  CADA_USOS,
  FRECUENCIA_INICIAL,
  IDS_PRUEBA,
  PAUSA_GRANDE_MS,
  type Frecuencia,
  elegirFuente,
  idsAnuncios,
  leerFrecuencia,
  registrarUso,
} from '../anuncios-config';

describe('idsAnuncios', () => {
  it('sin configuración usa los IDs de prueba oficiales de Google', () => {
    expect(idsAnuncios({})).toEqual({ ...IDS_PRUEBA, prueba: true });
    expect(IDS_PRUEBA.banner).toBe('ca-app-pub-3940256099942544/9214589741');
    expect(IDS_PRUEBA.intersticial).toBe('ca-app-pub-3940256099942544/1033173712');
  });
  it('usa los IDs reales solo si vienen los dos y tienen formato válido', () => {
    const reales = { banner: 'ca-app-pub-1234567890123456/1111111111', intersticial: 'ca-app-pub-1234567890123456/2222222222' };
    expect(idsAnuncios(reales)).toEqual({ ...reales, prueba: false });
    expect(idsAnuncios({ banner: reales.banner })).toEqual({ ...IDS_PRUEBA, prueba: true });
    expect(idsAnuncios({ banner: 'cualquier cosa', intersticial: reales.intersticial })).toEqual({ ...IDS_PRUEBA, prueba: true });
    // un ID de app (con ~) no es un ID de bloque
    expect(idsAnuncios({ banner: 'ca-app-pub-1234567890123456~1111111111', intersticial: reales.intersticial }).prueba).toBe(true);
  });
});

describe('elegirFuente', () => {
  it('sin IDs reales siempre muestra el anuncio propio (nunca los de prueba de AdMob)', () => {
    expect(elegirFuente({ idsReales: false, admobListo: true })).toBe('propio');
    expect(elegirFuente({ idsReales: false, admobListo: false })).toBe('propio');
  });
  it('con IDs reales va AdMob primero y el propio queda de respaldo', () => {
    expect(elegirFuente({ idsReales: true, admobListo: true })).toBe('admob');
    expect(elegirFuente({ idsReales: true, admobListo: false })).toBe('propio');
  });
});

describe('registrarUso (anuncio grande)', () => {
  const t0 = 1_000_000_000;
  const min = 60 * 1000;

  it('la regla es cada 3 usos y como mucho uno cada 10 minutos', () => {
    expect(CADA_USOS).toBe(3);
    expect(PAUSA_GRANDE_MS).toBe(10 * min);
  });

  it('muestra recién en la tercera vez', () => {
    let f = FRECUENCIA_INICIAL;
    const r1 = registrarUso(f, t0);
    expect(r1.mostrar).toBe(false);
    const r2 = registrarUso(r1.frecuencia, t0 + min);
    expect(r2.mostrar).toBe(false);
    const r3 = registrarUso(r2.frecuencia, t0 + 2 * min);
    expect(r3.mostrar).toBe(true);
    expect(r3.frecuencia).toEqual({ usos: 0, ultimo: t0 + 2 * min });
    f = r3.frecuencia;
    expect(f.usos).toBe(0);
  });

  it('aunque pasen 3 usos, espera 10 minutos desde el último', () => {
    let f: Frecuencia = { usos: 0, ultimo: t0 };
    for (let i = 1; i <= 5; i++) {
      const r = registrarUso(f, t0 + i * min);
      expect(r.mostrar).toBe(false);
      f = r.frecuencia;
    }
    expect(f.usos).toBe(5);
    expect(registrarUso(f, t0 + 10 * min - 1).mostrar).toBe(false);
    const r = registrarUso(f, t0 + 10 * min);
    expect(r.mostrar).toBe(true);
    expect(r.frecuencia).toEqual({ usos: 0, ultimo: t0 + 10 * min });
  });

  it('aunque pasen 10 minutos, espera a la tercera vez', () => {
    const f = { usos: 1, ultimo: t0 };
    const r = registrarUso(f, t0 + 60 * min);
    expect(r.mostrar).toBe(false);
    expect(registrarUso(r.frecuencia, t0 + 61 * min).mostrar).toBe(true);
  });

  it('si el último quedó en el futuro (reloj corregido), no bloquea: vale la regla de las 3 usos', () => {
    expect(registrarUso({ usos: 2, ultimo: t0 }, t0 - 1000).mostrar).toBe(true);
    expect(registrarUso({ usos: 1, ultimo: t0 }, t0 - 1000).mostrar).toBe(false);
  });
});

describe('leerFrecuencia', () => {
  it('lo guardado roto o ausente vuelve al inicio', () => {
    expect(leerFrecuencia(null)).toEqual(FRECUENCIA_INICIAL);
    expect(leerFrecuencia('no es json')).toEqual(FRECUENCIA_INICIAL);
    expect(leerFrecuencia('{"usos":-1,"ultimo":null}')).toEqual(FRECUENCIA_INICIAL);
    expect(leerFrecuencia('{"usos":1.5,"ultimo":null}')).toEqual(FRECUENCIA_INICIAL);
    expect(leerFrecuencia('{"usos":1,"ultimo":"ayer"}')).toEqual(FRECUENCIA_INICIAL);
    expect(leerFrecuencia('[]')).toEqual(FRECUENCIA_INICIAL);
  });
  it('lee lo guardado válido', () => {
    expect(leerFrecuencia('{"usos":2,"ultimo":123}')).toEqual({ usos: 2, ultimo: 123 });
    expect(leerFrecuencia('{"usos":0,"ultimo":null}')).toEqual({ usos: 0, ultimo: null });
  });
  it('un contador gigante se acota', () => {
    expect(leerFrecuencia('{"usos":99999,"ultimo":null}').usos).toBe(CADA_USOS);
  });
});

describe('registrarUso: casos límite', () => {
  const t0 = 1_000_000_000;
  const min = 60 * 1000;

  it('nunca guardado: la tercera vez muestra sin esperar pausa, aunque el reloj sea 0', () => {
    let f = FRECUENCIA_INICIAL;
    f = registrarUso(f, 0).frecuencia;
    f = registrarUso(f, 0).frecuencia;
    const r = registrarUso(f, 0);
    expect(r.mostrar).toBe(true);
    expect(r.frecuencia).toEqual({ usos: 0, ultimo: 0 });
  });
  it('ultimo = 0 (época) cuenta como mostrado alguna vez, no como null', () => {
    const r = registrarUso({ usos: 2, ultimo: 0 }, 10 * min - 1);
    expect(r.mostrar).toBe(false);
    expect(registrarUso({ usos: 2, ultimo: 0 }, 10 * min).mostrar).toBe(true);
  });
  it('justo en el límite de usos: con 2 acumuladas la siguiente es la tercera', () => {
    expect(registrarUso({ usos: 2, ultimo: null }, t0).mostrar).toBe(true);
    expect(registrarUso({ usos: 1, ultimo: null }, t0).mostrar).toBe(false);
  });
  it('no muta el estado de entrada', () => {
    const f: Frecuencia = { usos: 2, ultimo: t0 };
    registrarUso(f, t0 + 20 * min);
    expect(f).toEqual({ usos: 2, ultimo: t0 });
  });
  it('si no toca, conserva ultimo y suma un uso', () => {
    expect(registrarUso({ usos: 0, ultimo: t0 }, t0 + 1).frecuencia).toEqual({ usos: 1, ultimo: t0 });
  });
  it('un contador enorme se acota y no crece sin límite mientras espera la pausa', () => {
    const r = registrarUso({ usos: Number.MAX_SAFE_INTEGER, ultimo: t0 }, t0 + 1);
    expect(r.mostrar).toBe(false);
    expect(r.frecuencia.usos).toBeLessThanOrEqual(10_000);
    expect(r.frecuencia.usos).toBeGreaterThanOrEqual(CADA_USOS);
  });
  it('contador enorme + pausa cumplida: muestra y reinicia', () => {
    const r = registrarUso({ usos: 1e9, ultimo: t0 }, t0 + 10 * min);
    expect(r).toEqual({ mostrar: true, frecuencia: { usos: 0, ultimo: t0 + 10 * min } });
  });
  it('usos negativas (estado corrupto) no muestran antes de tiempo', () => {
    expect(registrarUso({ usos: -5, ultimo: null }, t0).mostrar).toBe(false);
  });
  it('reloj para atrás: muestra igual cada 3 usos, y vuelve a tomar la pausa desde el reloj nuevo', () => {
    let f: Frecuencia = { usos: 0, ultimo: t0 };
    const vistos: boolean[] = [];
    for (let i = 0; i < 4; i++) {
      const r = registrarUso(f, t0 - 60 * min + i * min);
      vistos.push(r.mostrar);
      f = r.frecuencia;
    }
    expect(vistos).toEqual([false, false, true, false]);
    expect(f.ultimo).toBe(t0 - 58 * min);
  });
  it('ahora = NaN no muestra con pausa pendiente', () => {
    expect(registrarUso({ usos: 5, ultimo: t0 }, Number.NaN).mostrar).toBe(false);
  });
  it('un ciclo completo: 3 usos, anuncio, y otras 3 antes de 10 min no muestran', () => {
    let f = FRECUENCIA_INICIAL;
    let mostrados = 0;
    for (let i = 0; i < 6; i++) {
      const r = registrarUso(f, t0 + i * min);
      if (r.mostrar) mostrados++;
      f = r.frecuencia;
    }
    expect(mostrados).toBe(1);
  });
});

describe('leerFrecuencia: casos límite', () => {
  it('cadena vacía, null JSON y primitivos vuelven al inicio', () => {
    for (const t of ['', 'null', '5', '"x"', 'true', '{}', '   ']) {
      expect(leerFrecuencia(t)).toEqual(FRECUENCIA_INICIAL);
    }
  });
  it('falta ultimo o usos: inicio', () => {
    expect(leerFrecuencia('{"usos":1}')).toEqual(FRECUENCIA_INICIAL);
    expect(leerFrecuencia('{"ultimo":1}')).toEqual(FRECUENCIA_INICIAL);
  });
  it('tipos incorrectos: inicio', () => {
    expect(leerFrecuencia('{"usos":"2","ultimo":null}')).toEqual(FRECUENCIA_INICIAL);
    expect(leerFrecuencia('{"usos":null,"ultimo":null}')).toEqual(FRECUENCIA_INICIAL);
    expect(leerFrecuencia('{"usos":1,"ultimo":true}')).toEqual(FRECUENCIA_INICIAL);
  });
  it('números fuera de rango (1e999 = Infinity): inicio', () => {
    expect(leerFrecuencia('{"usos":1e999,"ultimo":null}')).toEqual(FRECUENCIA_INICIAL);
    expect(leerFrecuencia('{"usos":1,"ultimo":1e999}')).toEqual(FRECUENCIA_INICIAL);
  });
  it('límites exactos de usos: 0, CADA_USOS y CADA_USOS + 1', () => {
    expect(leerFrecuencia('{"usos":0,"ultimo":null}').usos).toBe(0);
    expect(leerFrecuencia(`{"usos":${CADA_USOS},"ultimo":null}`).usos).toBe(CADA_USOS);
    expect(leerFrecuencia(`{"usos":${CADA_USOS + 1},"ultimo":null}`).usos).toBe(CADA_USOS);
  });
  it('ultimo 0 se conserva (no se confunde con null)', () => {
    expect(leerFrecuencia('{"usos":1,"ultimo":0}')).toEqual({ usos: 1, ultimo: 0 });
  });
  it('campos extra se ignoran', () => {
    expect(leerFrecuencia('{"usos":1,"ultimo":5,"x":9}')).toEqual({ usos: 1, ultimo: 5 });
  });
  it('ida y vuelta con registrarUso', () => {
    const { frecuencia } = registrarUso({ usos: 0, ultimo: 100 }, 200);
    expect(leerFrecuencia(JSON.stringify(frecuencia))).toEqual(frecuencia);
  });
  it('un ultimo guardado en el futuro lejano no bloquea el anuncio grande', () => {
    const f = leerFrecuencia(`{"usos":3,"ultimo":${Number.MAX_SAFE_INTEGER}}`);
    expect(registrarUso(f, 1_000_000_000).mostrar).toBe(true);
  });
});

describe('elegirFuente: casos límite', () => {
  it('cubre las cuatro combinaciones', () => {
    const casos: Array<[boolean, boolean, string]> = [
      [false, false, 'propio'],
      [false, true, 'propio'],
      [true, false, 'propio'],
      [true, true, 'admob'],
    ];
    for (const [idsReales, admobListo, esperado] of casos) {
      expect(elegirFuente({ idsReales, admobListo })).toBe(esperado);
    }
  });
});

describe('idsAnuncios: casos límite', () => {
  const ok = 'ca-app-pub-1234567890123456/1111111111';
  it('cadenas vacías caen a prueba', () => {
    expect(idsAnuncios({ banner: '', intersticial: '' }).prueba).toBe(true);
    expect(idsAnuncios({ banner: ok, intersticial: '' }).prueba).toBe(true);
  });
  it('formato con un dígito de más o de menos, espacios o salto de línea: prueba', () => {
    expect(idsAnuncios({ banner: ok + '1', intersticial: ok }).prueba).toBe(true);
    expect(idsAnuncios({ banner: ok.slice(0, -1), intersticial: ok }).prueba).toBe(true);
    expect(idsAnuncios({ banner: ' ' + ok, intersticial: ok }).prueba).toBe(true);
    expect(idsAnuncios({ banner: ok + '\n', intersticial: ok }).prueba).toBe(true);
  });
});
