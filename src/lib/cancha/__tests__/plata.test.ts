import { describe, expect, it } from 'vitest';
import { allocate, formatPesos, parsePesos } from '../plata';

describe('formatPesos', () => {
  it('formato argentino', () => {
    expect(formatPesos(2500050)).toBe('$ 25.000,50');
    expect(formatPesos(150000)).toBe('$ 1.500');
    expect(formatPesos(5)).toBe('$ 0,05');
    expect(formatPesos(0)).toBe('$ 0');
    expect(formatPesos(-150000)).toBe('-$ 1.500');
  });
  it('rechaza decimales flotantes', () => {
    expect(() => formatPesos(10.5)).toThrow();
  });
});

describe('parsePesos', () => {
  it.each([
    ['25.000,50', 2500050],
    ['25000,5', 2500050],
    ['1.500', 150000],
    ['1500', 150000],
    ['$ 60.000', 6000000],
    ['12.5', 1250],
    [',5', 50],
  ])('%s → %i', (input, cents) => {
    expect(parsePesos(input)).toBe(cents);
  });
  it.each(['', 'abc', '1,2,3', '1.50.0', '12,345', '-100', '1e5'])('rechaza %j', (input) => {
    expect(parsePesos(input)).toBeNull();
  });
});

describe('allocate', () => {
  it('$1 entre 3: 34 + 33 + 33, el centavo extra al primero', () => {
    expect(allocate(100, [1, 1, 1])).toEqual([34, 33, 33]);
  });
  it('$2 entre 3: 67 + 67 + 66', () => {
    expect(allocate(200, [1, 1, 1])).toEqual([67, 67, 66]);
  });
  it('la suma siempre da el total exacto y nadie difiere en más de 1', () => {
    for (let total = 0; total < 3000; total += 7) {
      for (let n = 1; n <= 14; n++) {
        const parts = allocate(total, Array(n).fill(1));
        expect(parts.reduce((a, b) => a + b, 0)).toBe(total);
        expect(Math.max(...parts) - Math.min(...parts)).toBeLessThanOrEqual(1);
      }
    }
  });
  it('montos gigantes no pierden precisión', () => {
    const parts = allocate(99_999_999_999_999, [1, 1, 1]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(99_999_999_999_999);
  });
  it('rechaza lista vacía y pesos inválidos', () => {
    expect(() => allocate(100, [])).toThrow();
    expect(() => allocate(100, [0, 0])).toThrow();
    expect(() => allocate(100, [1.5])).toThrow();
  });
});
