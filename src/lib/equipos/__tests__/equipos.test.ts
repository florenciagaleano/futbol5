import { describe, expect, it } from 'vitest';
import { armarEquipos, LIMITE_EXACTO, type Armado, type Jugador, type Nivel } from '../equipos';

/** RNG con semilla para que los tests sean reproducibles. */
function rngConSemilla(seed = 7) {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
}

function plantel(niveles: number[], arqueros: number[] = []): Jugador[] {
  return niveles.map((nivel, i) => ({
    id: `j${i}`,
    nombre: `Jugador ${i}`,
    nivel: nivel as Nivel,
    arquero: arqueros.includes(i),
  }));
}

const suma = (js: Jugador[]) => js.reduce((a, j) => a + j.nivel, 0);
const arquerosEn = (js: Jugador[]) => js.filter((j) => j.arquero).length;

/** Fuerza bruta independiente: la menor diferencia posible (respetando arqueros). */
function optimo(js: Jugador[], tamA: number): number {
  const n = js.length;
  const totalArq = arquerosEn(js);
  let best = Infinity;
  for (let m = 0; m < 1 << n; m++) {
    let bits = 0;
    let sa = 0;
    let arq = 0;
    for (let i = 0; i < n; i++) {
      if (m & (1 << i)) {
        bits++;
        sa += js[i]!.nivel;
        if (js[i]!.arquero) arq++;
      }
    }
    if (bits !== tamA) continue;
    if (Math.abs(arq - (totalArq - arq)) > 1) continue;
    best = Math.min(best, Math.abs(sa - (suma(js) - sa)));
  }
  return best;
}

function chequeoBasico(r: Armado, js: Jugador[]) {
  const todos = [...r.a, ...r.b, ...r.afuera].map((j) => j.id).sort();
  expect(todos).toEqual(js.map((j) => j.id).sort()); // nadie repetido ni perdido
  expect(r.sumaA).toBe(suma(r.a));
  expect(r.sumaB).toBe(suma(r.b));
  expect(r.diferencia).toBe(Math.abs(r.sumaA - r.sumaB));
  expect(Math.abs(arquerosEn(r.a) - arquerosEn(r.b))).toBeLessThanOrEqual(1);
}

describe('armarEquipos · 10 jugadores (prueba todas las combinaciones)', () => {
  it('niveles variados → la diferencia mínima posible, 5 contra 5', () => {
    const js = plantel([5, 4, 4, 3, 3, 3, 2, 2, 1, 1]);
    const r = armarEquipos(js, { rng: rngConSemilla() });
    chequeoBasico(r, js);
    expect([r.a.length, r.b.length]).toEqual([5, 5]);
    expect(r.diferencia).toBe(optimo(js, 5));
    expect(r.diferencia).toBe(0);
    expect(r.exacto).toBe(true);
  });

  it('suma impar → diferencia 1 (no se puede menos)', () => {
    const js = plantel([5, 5, 4, 3, 3, 3, 2, 2, 1, 1]);
    expect(armarEquipos(js, { rng: rngConSemilla() }).diferencia).toBe(1);
  });

  it('propiedad: con 200 planteles al azar siempre llega al óptimo', () => {
    const rng = rngConSemilla(99);
    for (let k = 0; k < 200; k++) {
      const niveles = Array.from({ length: 10 }, () => 1 + Math.floor(rng() * 5));
      const arq = Array.from({ length: 10 }, (_, i) => i).filter(() => rng() < 0.2);
      const js = plantel(niveles, arq);
      const r = armarEquipos(js, { rng });
      chequeoBasico(r, js);
      expect(r.diferencia).toBe(optimo(js, 5));
    }
  });
});

describe('armarEquipos · número impar (11)', () => {
  const js = plantel([5, 4, 4, 3, 3, 3, 2, 2, 1, 1, 3]);

  it('por defecto: un equipo de 6 contra uno de 5, nadie afuera', () => {
    const r = armarEquipos(js, { rng: rngConSemilla() });
    chequeoBasico(r, js);
    expect([r.a.length, r.b.length].sort()).toEqual([5, 6]);
    expect(r.afuera).toEqual([]);
    expect(r.diferencia).toBe(optimo(js, 6));
  });

  it('"uno afuera": 5 contra 5 y uno espera', () => {
    const r = armarEquipos(js, { impar: 'uno-afuera', rng: rngConSemilla() });
    chequeoBasico(r, js);
    expect([r.a.length, r.b.length]).toEqual([5, 5]);
    expect(r.afuera).toHaveLength(1);
    const resto = js.filter((j) => j.id !== r.afuera[0]!.id);
    expect(r.diferencia).toBe(optimo(resto, 5));
  });

  it('"uno afuera" va rotando quién espera al re-sortear', () => {
    const iguales = plantel(Array(11).fill(3));
    const rng = rngConSemilla(3);
    const afuera = new Set<string>();
    let r = armarEquipos(iguales, { impar: 'uno-afuera', rng });
    for (let i = 0; i < 30; i++) {
      afuera.add(r.afuera[0]!.id);
      r = armarEquipos(iguales, { impar: 'uno-afuera', rng, distintoDe: r.clave });
    }
    expect(afuera.size).toBeGreaterThan(3);
  });
});

describe('armarEquipos · 12 y 14 jugadores', () => {
  it('12 → 6 contra 6 con la diferencia mínima', () => {
    const js = plantel([5, 5, 4, 4, 4, 3, 3, 2, 2, 2, 1, 1]);
    const r = armarEquipos(js, { rng: rngConSemilla() });
    chequeoBasico(r, js);
    expect([r.a.length, r.b.length]).toEqual([6, 6]);
    expect(r.diferencia).toBe(optimo(js, 6));
  });

  it('14 → 7 contra 7 con la diferencia mínima', () => {
    const js = plantel([5, 5, 5, 4, 4, 3, 3, 3, 3, 2, 2, 1, 1, 1], [3, 9]);
    const r = armarEquipos(js, { rng: rngConSemilla() });
    chequeoBasico(r, js);
    expect([r.a.length, r.b.length]).toEqual([7, 7]);
    expect(r.diferencia).toBe(optimo(js, 7));
  });
});

describe('armarEquipos · casos especiales', () => {
  it('todos del mismo nivel → diferencia 0 y re-sortear da otra combinación', () => {
    const js = plantel(Array(10).fill(3));
    const rng = rngConSemilla();
    const r1 = armarEquipos(js, { rng });
    expect(r1.diferencia).toBe(0);
    const r2 = armarEquipos(js, { rng, distintoDe: r1.clave });
    expect(r2.clave).not.toBe(r1.clave);
    expect(r2.diferencia).toBe(0);
    expect(r2.igualDePareja).toBe(true);
  });

  it('un crack: queda con los más flojos y la diferencia es la mínima', () => {
    const js = plantel([5, 2, 2, 2, 2, 2, 2, 2, 2, 1]);
    const r = armarEquipos(js, { rng: rngConSemilla() });
    chequeoBasico(r, js);
    expect(r.diferencia).toBe(optimo(js, 5)); // 5+2+2+2+1=12 vs 10 → 2
    const conCrack = r.a.some((j) => j.id === 'j0') ? r.a : r.b;
    expect(conCrack.some((j) => j.id === 'j9')).toBe(true);
  });

  it('dos arqueros → uno en cada equipo, aunque sean los mejores', () => {
    const js = plantel([5, 5, 1, 1, 1, 1, 1, 1, 1, 1], [0, 1]);
    for (let s = 1; s < 20; s++) {
      const r = armarEquipos(js, { rng: rngConSemilla(s) });
      expect(arquerosEn(r.a)).toBe(1);
      expect(arquerosEn(r.b)).toBe(1);
    }
  });

  it('tres arqueros → 2 y 1', () => {
    const js = plantel([3, 3, 3, 3, 3, 3, 3, 3, 3, 3], [0, 1, 2]);
    const r = armarEquipos(js, { rng: rngConSemilla() });
    expect([arquerosEn(r.a), arquerosEn(r.b)].sort()).toEqual([1, 2]);
  });

  it('ningún arquero o uno solo → arma igual', () => {
    expect(armarEquipos(plantel([4, 4, 3, 3, 2, 2, 1, 1, 5, 5]), { rng: rngConSemilla() }).diferencia).toBe(0);
    const uno = plantel([4, 4, 3, 3, 2, 2, 1, 1, 5, 5], [0]);
    const r = armarEquipos(uno, { rng: rngConSemilla() });
    expect(arquerosEn(r.a) + arquerosEn(r.b)).toBe(1);
    expect(r.diferencia).toBe(optimo(uno, 5));
  });

  it('si no hay otra igual de pareja, re-sortear da la mejor siguiente y avisa', () => {
    const js = plantel([5, 4, 2, 1]); // única óptima: {5,1} vs {4,2}
    const r1 = armarEquipos(js, { rng: rngConSemilla() });
    expect(r1.diferencia).toBe(0);
    const r2 = armarEquipos(js, { rng: rngConSemilla(), distintoDe: r1.clave });
    expect(r2.clave).not.toBe(r1.clave);
    expect(r2.diferencia).toBe(2);
    expect(r2.igualDePareja).toBe(false);
  });

  it('la clave no depende del orden de los equipos ni de los jugadores', () => {
    const js = plantel([5, 4, 2, 1]);
    const r = armarEquipos(js, { rng: rngConSemilla() });
    const r2 = armarEquipos([...js].reverse(), { rng: rngConSemilla(5) });
    expect(r2.clave).toBe(r.clave);
  });

  it('rechaza menos de 2 jugadores e ids repetidos', () => {
    expect(() => armarEquipos(plantel([3]))).toThrow();
    const js = plantel([3, 3]);
    expect(() => armarEquipos([js[0]!, js[0]!])).toThrow('dos veces');
  });
});

describe(`armarEquipos · más de ${LIMITE_EXACTO} jugadores (heurística)`, () => {
  it('24 jugadores: 12 contra 12, arqueros repartidos y casi parejos', () => {
    const rng = rngConSemilla(11);
    for (let k = 0; k < 10; k++) {
      const niveles = Array.from({ length: 24 }, () => 1 + Math.floor(rng() * 5));
      const js = plantel(niveles, [2, 7]);
      const t0 = performance.now();
      const r = armarEquipos(js, { rng });
      expect(performance.now() - t0).toBeLessThan(1500);
      chequeoBasico(r, js);
      expect(r.exacto).toBe(false);
      expect([r.a.length, r.b.length]).toEqual([12, 12]);
      expect(arquerosEn(r.a)).toBe(1);
      expect(r.diferencia).toBeLessThanOrEqual(1);
    }
  });

  it('re-sortear con muchos jugadores también da otra combinación', () => {
    const js = plantel(Array(22).fill(3));
    const rng = rngConSemilla();
    const r1 = armarEquipos(js, { rng });
    const r2 = armarEquipos(js, { rng, distintoDe: r1.clave });
    expect(r2.clave).not.toBe(r1.clave);
    expect(r2.diferencia).toBe(0);
  });
});

describe('armarEquipos · calidad de la heurística', () => {
  it('con 16 jugadores al azar casi siempre llega al óptimo y nunca se aleja más de 1', () => {
    const rng = rngConSemilla(21);
    let optimos = 0;
    const casos = 40;
    for (let k = 0; k < casos; k++) {
      const niveles = Array.from({ length: 16 }, () => 1 + Math.floor(rng() * 5));
      const arq = Array.from({ length: 16 }, (_, i) => i).filter(() => rng() < 0.15);
      const js = plantel(niveles, arq);
      const r = armarEquipos(js, { rng });
      chequeoBasico(r, js);
      const opt = optimo(js, 8);
      expect(r.diferencia).toBeLessThanOrEqual(opt + 1);
      if (r.diferencia === opt) optimos++;
    }
    expect(optimos / casos).toBeGreaterThanOrEqual(0.95);
  });
});
