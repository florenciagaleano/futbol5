import { describe, expect, it } from 'vitest';
import { leerCancha, leerJugadores, leerPartido, MAX_NOMBRE, nuevoId, normalizarNombre } from '../almacen';

describe('leerJugadores', () => {
  it('acepta datos válidos', () => {
    const js = [{ id: 'a', nombre: 'Flor' }];
    expect(leerJugadores(JSON.stringify(js))).toEqual(js);
  });
  it('lee los jugadores de versiones viejas sin el nivel ni el arquero', () => {
    const viejo = [{ id: 'a', nombre: 'Flor', nivel: 4, arquero: true }];
    expect(leerJugadores(JSON.stringify(viejo))).toEqual([{ id: 'a', nombre: 'Flor' }]);
  });
  it('descarta lo roto sin romper la app', () => {
    expect(leerJugadores(null)).toEqual([]);
    expect(leerJugadores('no es json')).toEqual([]);
    expect(leerJugadores('{"a":1}')).toEqual([]);
    const mezcla = [
      { id: 'a', nombre: 'Flor' },
      { id: 'b', nombre: '' },
      { id: 'c', nombre: 7 },
      { id: 'd', nombre: 'Ana' },
      { id: 'a', nombre: 'Repetido' },
      'basura',
    ];
    expect(leerJugadores(JSON.stringify(mezcla)).map((j) => j.id)).toEqual(['a', 'd']);
  });
});

describe('leerPartido', () => {
  it('valores por defecto y filtra ids que no son texto', () => {
    expect(leerPartido(null)).toEqual({ presentes: [], impar: 'equipo-de-mas', armado: null });
    expect(leerPartido(JSON.stringify({ presentes: ['a', 3], impar: 'raro' }))).toEqual({
      presentes: ['a'],
      impar: 'equipo-de-mas',
      armado: null,
    });
  });
  it('guarda el armado como ids', () => {
    const p = { presentes: ['a', 'b'], impar: 'uno-afuera', armado: { a: ['a'], b: ['b'], afuera: [], clave: 'k' } };
    expect(leerPartido(JSON.stringify(p))).toEqual(p);
  });
});

describe('leerCancha', () => {
  it('valores por defecto y montos inválidos', () => {
    expect(leerCancha(null)).toEqual({ totalCents: 0, jugadores: [], pagoId: null, saldadas: [] });
    expect(leerCancha(JSON.stringify({ totalCents: 10.5, jugadores: ['a'], pagoId: 'a', saldadas: ['a>b'] }))).toEqual({
      totalCents: 0,
      jugadores: ['a'],
      pagoId: 'a',
      saldadas: ['a>b'],
    });
  });
});

describe('nombres e ids', () => {
  it('normaliza espacios y corta nombres larguísimos', () => {
    expect(normalizarNombre('  Juan   Pablo ')).toBe('Juan Pablo');
    expect(normalizarNombre('x'.repeat(100))).toHaveLength(MAX_NOMBRE);
  });
  it('ids únicos', () => {
    const ids = new Set(Array.from({ length: 500 }, nuevoId));
    expect(ids.size).toBe(500);
  });
});
