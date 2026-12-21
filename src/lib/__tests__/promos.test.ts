import { describe, expect, it } from 'vitest';
import { PROMOS, type Promo, elegirPromo, fondoPromo, linkPromo, promosPara } from '../promos';

const otra: Promo = { ...PROMOS[0]!, app: 'anotador', nombre: 'Fútbol 5' };
const propia: Promo = { ...PROMOS[0]!, app: 'futbol5', nombre: 'Fútbol 5' };

describe('catálogo', () => {
  it('hoy promociona Garpa Amigo con su link y UTM de Fútbol 5', () => {
    const g = PROMOS.find((p) => p.app === 'garpa-amigo');
    expect(g).toBeDefined();
    expect(linkPromo(g!, 'futbol5')).toBe('https://garpa-amigo.netlify.app/?utm_source=futbol5&utm_medium=promo');
  });
  it('botón "Abrir" o "Instalar" y etiqueta "Gratis"; nada de "probá"', () => {
    const g = PROMOS.find((p) => p.app === 'garpa-amigo')!;
    expect(g.accion).toBe('Abrir');
    expect(g.gratis).toBe(true);
    for (const p of PROMOS) {
      expect(['Abrir', 'Instalar']).toContain(p.accion);
      expect(JSON.stringify(p)).not.toMatch(/prob[aá]/i);
    }
  });
  it('todos los links son https y las imágenes son locales', () => {
    for (const p of PROMOS) {
      expect(new URL(p.url).protocol).toBe('https:');
      expect(p.marca.startsWith('/promos/')).toBe(true);
      if (p.foto !== null) expect(p.foto.startsWith('/promos/')).toBe(true);
    }
  });
});

describe('promosPara', () => {
  it('una app nunca se promociona a sí misma', () => {
    const lista = promosPara('futbol5', [propia, ...PROMOS, otra]);
    expect(lista.some((p) => p.app === 'futbol5')).toBe(false);
    expect(lista.map((p) => p.app)).toEqual(['garpa-amigo', 'anotador']);
  });
  it('si solo está la propia, no hay nada para mostrar', () => {
    expect(promosPara('futbol5', [propia])).toEqual([]);
    expect(elegirPromo('futbol5', 0, [propia])).toBeNull();
  });
});

describe('elegirPromo', () => {
  it('rota entre las promos de otras apps', () => {
    const cat = [propia, PROMOS[0]!, otra];
    expect(elegirPromo('futbol5', 0, cat)?.app).toBe('garpa-amigo');
    expect(elegirPromo('futbol5', 1, cat)?.app).toBe('anotador');
    expect(elegirPromo('futbol5', 2, cat)?.app).toBe('garpa-amigo');
  });
  it('un índice raro no rompe', () => {
    const cat = [PROMOS[0]!, otra];
    expect(elegirPromo('futbol5', -1, cat)?.app).toBeDefined();
    expect(elegirPromo('futbol5', Number.NaN, cat)?.app).toBe('garpa-amigo');
  });
});

describe('linkPromo', () => {
  it('reemplaza utm previos en vez de duplicarlos', () => {
    const p = { ...PROMOS[0]!, url: 'https://ejemplo.com/x?utm_source=viejo&a=1' };
    const u = new URL(linkPromo(p, 'futbol5'));
    expect(u.searchParams.getAll('utm_source')).toEqual(['futbol5']);
    expect(u.searchParams.get('utm_medium')).toBe('promo');
    expect(u.searchParams.get('a')).toBe('1');
  });
});

describe('promosPara: casos límite', () => {
  it('catálogo vacío', () => {
    expect(promosPara('futbol5', [])).toEqual([]);
    expect(elegirPromo('futbol5', 0, [])).toBeNull();
  });
  it('el catálogo real nunca incluye a la app actual', () => {
    expect(PROMOS.some((p) => p.app === 'futbol5')).toBe(false);
    expect(promosPara('futbol5').length).toBeGreaterThan(0);
  });
  it('desde Garpa Amigo no se ve a sí misma', () => {
    expect(promosPara('garpa-amigo').some((p) => p.app === 'garpa-amigo')).toBe(false);
  });
  it('no muta el catálogo ni devuelve la misma lista', () => {
    const cat = [propia, otra];
    const r = promosPara('futbol5', cat);
    expect(cat).toHaveLength(2);
    expect(r).not.toBe(cat);
  });
});

describe('elegirPromo: casos límite', () => {
  it('un solo elemento: cualquier índice devuelve ese', () => {
    for (const i of [0, 1, -1, 7, 1e15, Number.MAX_SAFE_INTEGER, Number.NaN, Infinity, -Infinity]) {
      expect(elegirPromo('futbol5', i, [PROMOS[0]!])).toBe(PROMOS[0]!);
    }
  });
  it('índices negativos rotan sin salirse del rango', () => {
    const cat = [PROMOS[0]!, otra];
    for (const i of [-1, -2, -3, -1001, -Number.MAX_SAFE_INTEGER]) {
      const r = elegirPromo('futbol5', i, cat);
      expect(cat).toContain(r);
    }
  });
  it('índices enormes o infinitos no rompen', () => {
    const cat = [PROMOS[0]!, otra];
    expect(cat).toContain(elegirPromo('futbol5', Number.MAX_SAFE_INTEGER, cat));
    expect(elegirPromo('futbol5', Infinity, cat)?.app).toBe('garpa-amigo');
    expect(elegirPromo('futbol5', -Infinity, cat)?.app).toBe('garpa-amigo');
  });
  it('índice fraccionario se trunca y -0 vale 0', () => {
    const cat = [PROMOS[0]!, otra];
    expect(elegirPromo('futbol5', 1.9, cat)?.app).toBe('anotador');
    expect(elegirPromo('futbol5', 0.9, cat)?.app).toBe('garpa-amigo');
    expect(elegirPromo('futbol5', -0, cat)?.app).toBe('garpa-amigo');
  });
  it('nunca devuelve la propia aunque el índice caiga en su posición', () => {
    const cat = [propia, PROMOS[0]!, propia, otra];
    for (let i = -6; i <= 6; i++) {
      expect(elegirPromo('futbol5', i, cat)?.app).not.toBe('futbol5');
    }
  });
  it('si todas son de la app actual devuelve null con cualquier índice', () => {
    expect(elegirPromo('futbol5', 5, [propia, propia])).toBeNull();
    expect(elegirPromo('futbol5', Number.NaN, [propia])).toBeNull();
  });
});

describe('linkPromo: casos límite', () => {
  it('conserva el hash y la ruta', () => {
    const p = { ...PROMOS[0]!, url: 'https://ejemplo.com/a/b#seccion' };
    const l = linkPromo(p, 'futbol5');
    expect(l.startsWith('https://ejemplo.com/a/b?')).toBe(true);
    expect(l.endsWith('#seccion')).toBe(true);
  });
  it('el origen se refleja en utm_source para otra app', () => {
    expect(new URL(linkPromo(PROMOS[0]!, 'anotador')).searchParams.get('utm_source')).toBe('anotador');
  });
  it('reemplaza utm_medium previo', () => {
    const p = { ...PROMOS[0]!, url: 'https://ejemplo.com/?utm_medium=otro&utm_medium=otro2' };
    expect(new URL(linkPromo(p, 'futbol5')).searchParams.getAll('utm_medium')).toEqual(['promo']);
  });
  it('un link inválido lanza en vez de devolver basura', () => {
    expect(() => linkPromo({ ...PROMOS[0]!, url: 'no es un link' }, 'futbol5')).toThrow();
    expect(() => linkPromo({ ...PROMOS[0]!, url: '' }, 'futbol5')).toThrow();
  });
  it('el resultado sigue siendo https para todo el catálogo', () => {
    for (const p of PROMOS) expect(linkPromo(p, 'futbol5').startsWith('https://')).toBe(true);
  });
  it('no modifica la promo recibida', () => {
    const p = { ...PROMOS[0]! };
    linkPromo(p, 'futbol5');
    expect(p.url).toBe(PROMOS[0]!.url);
  });
});

describe('linkPromo: solo https', () => {
  it('rechaza links que no son https', () => {
    expect(() => linkPromo({ ...PROMOS[0]!, url: 'http://garpa-amigo.netlify.app/' }, 'futbol5')).toThrow();
    expect(() => linkPromo({ ...PROMOS[0]!, url: 'javascript:alert(1)' }, 'futbol5')).toThrow();
  });
});
describe('fondoPromo', () => {
  it('sin foto (GA-15 pendiente) no hay imagen: queda el oscuro liso', () => {
    expect(fondoPromo({ ...PROMOS[0]!, foto: null }, 0.55)).toBeUndefined();
  });
  it('con foto, la oscurece con una capa negra acotada entre 0 y 1', () => {
    const p = { ...PROMOS[0]!, foto: '/promos/x.webp' };
    expect(fondoPromo(p, 0.55)).toBe('linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.55)), url(/promos/x.webp)');
    expect(fondoPromo(p, 5)).toContain('rgba(0,0,0,1)');
    expect(fondoPromo(p, -1)).toContain('rgba(0,0,0,0)');
    expect(fondoPromo(p, Number.NaN)).toContain('rgba(0,0,0,0)');
  });
});

describe('fondoPromo: solo fotos propias', () => {
  it('rechaza rutas raras, externas o que arman CSS', () => {
    const malas = [
      '/x.webp), url(https://otro-sitio/pixel)',
      '/promos/a.webp")',
      '/promos/a.webp;color:red',
      'https://otro-sitio/foto.webp',
      'javascript:alert(1)',
      '/promos/../secreto.webp',
      '/promos/Foto.webp',
      '/promos/a.png',
      '',
    ];
    for (const foto of malas) expect(fondoPromo({ ...PROMOS[0]!, foto }, 0.5)).toBeUndefined();
  });
  it('acepta una foto propia en /promos/', () => {
    expect(fondoPromo({ ...PROMOS[0]!, foto: '/promos/garpa-amigo-foto.webp' }, 0.5)).toContain('url(/promos/garpa-amigo-foto.webp)');
  });
});
