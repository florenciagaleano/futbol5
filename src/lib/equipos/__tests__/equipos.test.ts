import { describe, expect, it } from 'vitest';
import { armarEquipos, type Armado, type Jugador } from '../equipos';

/** RNG con semilla para que los tests sean reproducibles. */
function rngConSemilla(seed = 7) {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
}

const plantel = (n: number): Jugador[] => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nombre: `Jugador ${i}` }));

function nadiePerdido(r: Armado, js: Jugador[]) {
  expect([...r.a, ...r.b, ...r.afuera].map((j) => j.id).sort()).toEqual(js.map((j) => j.id).sort());
}

describe('armarEquipos', () => {
  it.each([2, 4, 10, 12, 14, 16, 24, 200])('%i jugadores → dos equipos del mismo tamaño, nadie repetido ni perdido', (n) => {
    const js = plantel(n);
    const r = armarEquipos(js, { rng: rngConSemilla(n) });
    nadiePerdido(r, js);
    expect([r.a.length, r.b.length]).toEqual([n / 2, n / 2]);
    expect(r.afuera).toEqual([]);
  });

  it('11 por defecto: 6 contra 5, y el de más puede caer en cualquiera de los dos', () => {
    const js = plantel(11);
    const rng = rngConSemilla();
    const tamanos = new Set<number>();
    for (let i = 0; i < 40; i++) {
      const r = armarEquipos(js, { rng });
      nadiePerdido(r, js);
      expect([r.a.length, r.b.length].sort()).toEqual([5, 6]);
      tamanos.add(r.a.length);
    }
    expect(tamanos.size).toBe(2);
  });

  it('"uno afuera": 5 contra 5, uno espera y va rotando', () => {
    const js = plantel(11);
    const rng = rngConSemilla(3);
    const afuera = new Set<string>();
    let r = armarEquipos(js, { impar: 'uno-afuera', rng });
    for (let i = 0; i < 30; i++) {
      nadiePerdido(r, js);
      expect([r.a.length, r.b.length, r.afuera.length]).toEqual([5, 5, 1]);
      afuera.add(r.afuera[0]!.id);
      r = armarEquipos(js, { impar: 'uno-afuera', rng, distintoDe: r.clave });
    }
    expect(afuera.size).toBeGreaterThan(3);
  });

  it('"uno afuera" con número par no deja a nadie afuera', () => {
    expect(armarEquipos(plantel(10), { impar: 'uno-afuera', rng: rngConSemilla() }).afuera).toEqual([]);
  });

  it('re-sortear siempre da otra combinación, también con pocos jugadores', () => {
    for (const n of [3, 4, 10]) {
      const rng = rngConSemilla(n);
      let r = armarEquipos(plantel(n), { rng });
      for (let i = 0; i < 50; i++) {
        const otro = armarEquipos(plantel(n), { rng, distintoDe: r.clave });
        expect(otro.clave).not.toBe(r.clave);
        r = otro;
      }
    }
  });

  it('con 2 jugadores no hay otra forma: re-sortear lo dice', () => {
    const r = armarEquipos(plantel(2), { rng: rngConSemilla() });
    expect(() => armarEquipos(plantel(2), { rng: rngConSemilla(), distintoDe: r.clave })).toThrow('No hay otra forma');
  });

  it('es al azar: cada uno cae en el equipo 1 más o menos la mitad de las veces', () => {
    const js = plantel(10);
    const rng = rngConSemilla(21);
    const veces = new Map(js.map((j) => [j.id, 0]));
    for (let i = 0; i < 2000; i++) armarEquipos(js, { rng }).a.forEach((j) => veces.set(j.id, veces.get(j.id)! + 1));
    for (const v of veces.values()) {
      expect(v).toBeGreaterThan(850);
      expect(v).toBeLessThan(1150);
    }
  });

  it('la clave no depende del orden y los equipos salen por nombre', () => {
    const js = plantel(2);
    expect(armarEquipos([...js].reverse(), { rng: rngConSemilla(5) }).clave).toBe(armarEquipos(js, { rng: rngConSemilla() }).clave);
    const r = armarEquipos(plantel(10), { rng: rngConSemilla() });
    expect(r.a.map((j) => j.nombre)).toEqual(r.a.map((j) => j.nombre).sort());
  });

  it('rechaza menos de 2 jugadores e ids repetidos', () => {
    expect(() => armarEquipos(plantel(1))).toThrow('al menos 2');
    const js = plantel(2);
    expect(() => armarEquipos([js[0]!, js[0]!])).toThrow('dos veces');
  });
});
