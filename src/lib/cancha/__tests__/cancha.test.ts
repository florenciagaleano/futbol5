import { describe, expect, it } from 'vitest';
import { calcularCancha, claveDeuda, dividirCancha } from '../cancha';

const diez = ['flor', 'juan', 'ana', 'tomi', 'lu', 'pato', 'rama', 'sol', 'nico', 'caro'];
const pesos = (n: number) => n * 100;
const comoObjeto = (partes: { id: string; cents: number }[]) =>
  Object.fromEntries(partes.map((p) => [p.id, p.cents]));

describe('dividirCancha', () => {
  it('$ 60.000 entre 10 → $ 6.000 cada uno', () => {
    const partes = dividirCancha(pesos(60000), diez);
    expect(partes.every((p) => p.cents === pesos(6000))).toBe(true);
  });

  it('redondea a pesos: $ 65.000 entre 11 → el peso que sobra lo pone quien pagó', () => {
    const once = [...diez, 'beto'];
    const partes = dividirCancha(pesos(65000), once, { primeros: ['beto'] });
    expect(partes.reduce((a, p) => a + p.cents, 0)).toBe(pesos(65000));
    expect(comoObjeto(partes).beto).toBe(pesos(5910));
    expect(partes.filter((p) => p.cents === pesos(5909))).toHaveLength(10);
    // Respeta el orden de la lista de jugadores.
    expect(partes.map((p) => p.id)).toEqual(once);
  });

  it('los pesos que sobran se reparten de a uno: $ 70.000 entre 12', () => {
    const doce = [...diez, 'beto', 'gabi'];
    const partes = dividirCancha(pesos(70000), doce, { primeros: ['caro'] });
    const o = comoObjeto(partes);
    // 70.000 / 12 = 5.833,33 → 4 pesos extra: caro (pagó) y los 3 primeros de la lista.
    expect([o.caro, o.flor, o.juan, o.ana]).toEqual(Array(4).fill(pesos(5834)));
    expect(partes.filter((p) => p.cents === pesos(5833))).toHaveLength(8);
  });

  it('sin redondear a pesos reparte centavos', () => {
    const partes = dividirCancha(pesos(10000), ['a', 'b', 'c'], { redondearAPesos: false });
    expect(partes.map((p) => p.cents)).toEqual([333334, 333333, 333333]);
  });

  it('si el total tiene centavos, reparte en centavos aunque pida redondear', () => {
    const partes = dividirCancha(pesos(100) + 1, ['a', 'b']);
    expect(partes.map((p) => p.cents)).toEqual([5001, 5000]);
  });

  it('rechaza total ≤ 0, lista vacía y jugadores repetidos', () => {
    expect(() => dividirCancha(0, diez)).toThrow();
    expect(() => dividirCancha(pesos(100), [])).toThrow();
    expect(() => dividirCancha(pesos(100), ['a', 'a'])).toThrow('dos veces');
  });
});

describe('calcularCancha', () => {
  it('pagó una sola persona: los otros 9 le deben $ 6.000 cada uno', () => {
    const r = calcularCancha({ totalCents: pesos(60000), jugadores: diez, pagos: [{ id: 'flor', cents: pesos(60000) }] });
    expect(r.deudas).toHaveLength(9);
    expect(r.deudas.every((d) => d.aId === 'flor' && d.cents === pesos(6000) && !d.saldada)).toBe(true);
    expect(r.pendienteCents).toBe(pesos(54000));
    expect(r.cobradoCents).toBe(0);
  });

  it('marcar quién ya pagó baja lo pendiente', () => {
    const r = calcularCancha({
      totalCents: pesos(60000),
      jugadores: diez,
      pagos: [{ id: 'flor', cents: pesos(60000) }],
      saldadas: [claveDeuda('juan', 'flor', pesos(6000)), claveDeuda('ana', 'flor', pesos(6000)), 'clave-vieja>que-no-existe:1'],
    });
    expect(r.deudas.filter((d) => d.saldada).map((d) => d.deId).sort()).toEqual(['ana', 'juan']);
    expect(r.pendienteCents).toBe(pesos(42000));
    expect(r.cobradoCents).toBe(pesos(12000));
  });

  it('si cambia lo que pone cada uno, un pago viejo ya no cuenta como saldado', () => {
    // Juan pagó $ 6.000 cuando eran 10. Se baja uno: ahora son $ 6.667 y a Juan le falta.
    const pagoViejo = claveDeuda('juan', 'flor', pesos(6000));
    const nueve = diez.filter((id) => id !== 'caro');
    const r = calcularCancha({ totalCents: pesos(60000), jugadores: nueve, pagos: [{ id: 'flor', cents: pesos(60000) }], saldadas: [pagoViejo] });
    const juan = r.deudas.find((d) => d.deId === 'juan')!;
    expect(juan.cents).not.toBe(pesos(6000));
    expect(juan.saldada).toBe(false);
    expect(r.cobradoCents).toBe(0);
  });

  it('quien pagó la cancha puede no jugar', () => {
    const r = calcularCancha({ totalCents: pesos(1000), jugadores: ['a', 'b'], pagos: [{ id: 'dt', cents: pesos(1000) }] });
    expect(r.deudas).toEqual([
      expect.objectContaining({ deId: 'a', aId: 'dt', cents: pesos(500) }),
      expect.objectContaining({ deId: 'b', aId: 'dt', cents: pesos(500) }),
    ]);
  });

  it('pagaron entre dos (seña y resto): cada uno recupera lo suyo, sin pagos de más', () => {
    const r = calcularCancha({
      totalCents: pesos(60000),
      jugadores: diez,
      pagos: [
        { id: 'flor', cents: pesos(20000) },
        { id: 'juan', cents: pesos(40000) },
      ],
    });
    const recibe = (id: string) => r.deudas.filter((d) => d.aId === id).reduce((a, d) => a + d.cents, 0);
    expect(recibe('flor')).toBe(pesos(14000));
    expect(recibe('juan')).toBe(pesos(34000));
    expect(r.deudas.length).toBeLessThanOrEqual(9);
    expect(r.deudas.some((d) => d.deId === 'flor' || d.deId === 'juan')).toBe(false);
  });

  it('el peso del redondeo lo absorbe quien pagó (no se le cobra de más a nadie)', () => {
    const once = [...diez, 'beto'];
    const r = calcularCancha({ totalCents: pesos(65000), jugadores: once, pagos: [{ id: 'beto', cents: pesos(65000) }] });
    expect(r.deudas.every((d) => d.cents === pesos(5909))).toBe(true);
    expect(r.partes.find((p) => p.id === 'beto')!.cents).toBe(pesos(5910));
  });

  it('rechaza pagos que no suman el total, sin pagos o con montos ≤ 0', () => {
    const base = { totalCents: pesos(60000), jugadores: diez };
    expect(() => calcularCancha({ ...base, pagos: [{ id: 'flor', cents: pesos(50000) }] })).toThrow('no suma');
    expect(() => calcularCancha({ ...base, pagos: [] })).toThrow();
    expect(() =>
      calcularCancha({ ...base, pagos: [{ id: 'flor', cents: pesos(60000) }, { id: 'juan', cents: 0 }] }),
    ).toThrow();
    expect(() =>
      calcularCancha({ ...base, pagos: [{ id: 'flor', cents: pesos(30000) }, { id: 'flor', cents: pesos(30000) }] }),
    ).toThrow('dos veces');
  });
});
