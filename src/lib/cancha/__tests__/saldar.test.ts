import { describe, expect, it } from 'vitest';
import { EXACT_LIMIT, minimizeTransfers, type Transferencia } from '../saldar';

const asBalances = (o: Record<string, number>) => Object.entries(o).map(([id, saldo]) => ({ id, saldo }));

function aplicar(balances: Record<string, number>, transfers: Transferencia[]) {
  const out = { ...balances };
  for (const t of transfers) {
    out[t.deId] = (out[t.deId] ?? 0) + t.cents;
    out[t.aId] = (out[t.aId] ?? 0) - t.cents;
  }
  return out;
}

describe('minimizeTransfers', () => {
  it('nadie debe nada → sin transferencias', () => {
    expect(minimizeTransfers(asBalances({ a: 0, b: 0 }))).toEqual([]);
  });

  it('encuentra el mínimo donde el método simple falla', () => {
    const balances = { c: 1000, g: 700, d: -700, e: -600, f: -400 };
    const transfers = minimizeTransfers(asBalances(balances));
    expect(transfers).toHaveLength(3);
    expect(Object.values(aplicar(balances, transfers)).every((v) => v === 0)).toBe(true);
    expect(transfers).toContainEqual({ deId: 'd', aId: 'g', cents: 700 });
  });

  it('rechaza saldos que no suman cero', () => {
    expect(() => minimizeTransfers(asBalances({ a: 100, b: -99 }))).toThrow('no suman cero');
  });

  it('propiedad: con saldos al azar todos quedan en cero y nunca hay más de n−1 pagos', () => {
    let seed = 42;
    const rand = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    for (let round = 0; round < 200; round++) {
      const n = 2 + Math.floor(rand() * 18);
      const balances: Record<string, number> = {};
      let total = 0;
      for (let i = 0; i < n - 1; i++) {
        const v = Math.floor(rand() * 2_000_000) - 1_000_000;
        balances[`p${i}`] = v;
        total += v;
      }
      balances[`p${n - 1}`] = -total;
      const transfers = minimizeTransfers(asBalances(balances));
      const nonZero = Object.values(balances).filter((v) => v !== 0).length;
      expect(transfers.length).toBeLessThanOrEqual(Math.max(0, nonZero - 1));
      expect(Object.values(aplicar(balances, transfers)).every((v) => v === 0)).toBe(true);
    }
  });

  it(`es rápido con ${EXACT_LIMIT} personas`, () => {
    const balances: Record<string, number> = {};
    for (let i = 0; i < EXACT_LIMIT - 1; i++) balances[`p${i}`] = (i % 2 ? 1 : -1) * (1000 + i * 37);
    balances.last = -Object.values(balances).reduce((a, b) => a + b, 0);
    const t0 = performance.now();
    minimizeTransfers(asBalances(balances));
    expect(performance.now() - t0).toBeLessThan(2000);
  });
});
