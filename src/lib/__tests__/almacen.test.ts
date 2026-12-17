import { describe, expect, it } from 'vitest';
import { leerCancha, leerJugadores, leerPartido, MAX_NOMBRE, nuevoId, normalizarNombre } from '../almacen';

describe('leerJugadores', () => {
  it('acepta datos válidos', () => {
    const js = [{ id: 'a', nombre: 'Flor', nivel: 4, arquero: true }];
    expect(leerJugadores(JSON.stringify(js))).toEqual(js);
  });
  it('descarta lo roto sin romper la app', () => {
    expect(leerJugadores(null)).toEqual([]);
    expect(leerJugadores('no es json')).toEqual([]);
    expect(leerJugadores('{"a":1}')).toEqual([]);
    const mezcla = [
      { id: 'a', nombre: 'Flor', nivel: 4, arquero: false },
      { id: 'b', nombre: '', nivel: 3, arquero: false },
      { id: 'c', nombre: 'Juan', nivel: 9, arquero: false },
      { id: 'd', nombre: 'Ana', nivel: 3 },
      { id: 'a', nombre: 'Repetido', nivel: 3, arquero: false },
      'basura',
    ];
    expect(leerJugadores(JSON.stringify(mezcla)).map((j) => j.id)).toEqual(['a', 'd']);
    expect(leerJugadores(JSON.stringify(mezcla))[1]!.arquero).toBe(false);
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
