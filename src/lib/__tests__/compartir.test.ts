import { describe, expect, it } from 'vitest';
import { linkWhatsApp, textoCobro, textoEquipos } from '../compartir';
import { calcularCancha, claveDeuda } from '../cancha/cancha';
import type { Armado, Jugador } from '../equipos/equipos';

const j = (id: string, nombre: string, nivel: 1 | 2 | 3 | 4 | 5, arquero = false): Jugador => ({ id, nombre, nivel, arquero });

const armado: Armado = {
  a: [j('1', 'Flor', 4, true), j('2', 'Juan', 3)],
  b: [j('3', 'Ana', 5), j('4', 'Tomi', 2)],
  afuera: [j('5', 'Beto', 3)],
  sumaA: 7,
  sumaB: 7,
  diferencia: 0,
  clave: 'x',
  igualDePareja: true,
  exacto: true,
};

describe('textoEquipos', () => {
  it('lista los dos equipos, marca arqueros y quién espera, sin mostrar niveles', () => {
    const t = textoEquipos(armado);
    expect(t).toContain('Equipo 1');
    expect(t).toContain('Flor 🧤');
    expect(t).toContain('• Juan');
    expect(t).toContain('Equipo 2');
    expect(t).toContain('Espera: Beto');
    expect(t).not.toMatch(/nivel/i);
    expect(t.indexOf('Flor')).toBeLessThan(t.indexOf('Ana'));
  });
  it('sin nadie afuera no dice "Espera"', () => {
    expect(textoEquipos({ ...armado, afuera: [] })).not.toContain('Espera');
  });
});

describe('textoCobro', () => {
  const nombres = new Map([
    ['flor', 'Flor'],
    ['juan', 'Juan'],
    ['ana', 'Ana'],
  ]);
  const r = calcularCancha({
    totalCents: 3000000,
    jugadores: ['flor', 'juan', 'ana'],
    pagos: [{ id: 'flor', cents: 3000000 }],
    saldadas: [claveDeuda('juan', 'flor', 1000000)],
  });

  it('dice cuánto pone cada uno, a quién y quién falta', () => {
    const t = textoCobro(3000000, r, nombres);
    expect(t).toContain('$ 30.000');
    expect(t).toContain('$ 10.000 cada uno');
    expect(t).toContain('Ana → Flor: $ 10.000');
    expect(t).toContain('✅ Juan');
    expect(t).not.toContain('Juan → Flor');
  });

  it('cuando pagaron todos lo dice', () => {
    const todos = calcularCancha({
      totalCents: 3000000,
      jugadores: ['flor', 'juan', 'ana'],
      pagos: [{ id: 'flor', cents: 3000000 }],
      saldadas: [claveDeuda('juan', 'flor', 1000000), claveDeuda('ana', 'flor', 1000000)],
    });
    expect(textoCobro(3000000, todos, nombres)).toContain('Ya pagaron todos');
  });

  it('si las partes no son iguales (redondeo) muestra el rango', () => {
    const r3 = calcularCancha({ totalCents: 1000000, jugadores: ['flor', 'juan', 'ana'], pagos: [{ id: 'flor', cents: 1000000 }] });
    expect(textoCobro(1000000, r3, nombres)).toContain('$ 3.333 o $ 3.334 cada uno');
  });
});

describe('linkWhatsApp', () => {
  it('codifica el texto para wa.me', () => {
    expect(linkWhatsApp('Hola & chau\n⚽')).toBe('https://wa.me/?text=Hola%20%26%20chau%0A%E2%9A%BD');
  });
});
