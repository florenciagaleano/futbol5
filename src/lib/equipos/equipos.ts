/**
 * Armar 2 equipos al azar, del mismo tamaño (o uno con uno más / uno afuera si son impares).
 * Sin nivel ni arqueros: los sacó Flor el 18/12.
 */

export interface Jugador {
  id: string;
  nombre: string;
}

/** Con número impar: un equipo con uno más (por defecto) o uno espera afuera. */
export type ModoImpar = 'equipo-de-mas' | 'uno-afuera';

export interface Armado {
  a: Jugador[];
  b: Jugador[];
  afuera: Jugador[];
  /** Identifica la combinación sin importar el orden (para no repetirla al re-sortear). */
  clave: string;
}

export interface OpcionesArmado {
  impar?: ModoImpar;
  rng?: () => number;
  /** Clave del armado anterior: se busca otro distinto (botón "re-sortear"). */
  distintoDe?: string;
}

const MAX_INTENTOS = 100;

export class EquiposError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EquiposError';
  }
}

export function claveDe(a: Jugador[], b: Jugador[], afuera: Jugador[]): string {
  const ids = (js: Jugador[]) => js.map((j) => j.id).sort().join(',');
  return [ids(a), ids(b)].sort().join('|') + '#' + ids(afuera);
}

const porNombre = (js: Jugador[]) => [...js].sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'));

function mezclar<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function armarEquipos(jugadores: Jugador[], opts: OpcionesArmado = {}): Armado {
  const rng = opts.rng ?? Math.random;
  if (jugadores.length < 2) throw new EquiposError('Elegí al menos 2 jugadores para armar los equipos.');
  if (new Set(jugadores.map((j) => j.id)).size !== jugadores.length) {
    throw new EquiposError('Un jugador aparece dos veces.');
  }

  const unoAfuera = opts.impar === 'uno-afuera' && jugadores.length % 2 === 1;
  for (let i = 0; i < MAX_INTENTOS; i++) {
    const enJuego = mezclar(jugadores, rng);
    const afuera = unoAfuera ? [enJuego.pop()!] : [];
    // Con uno de más, al azar en qué equipo cae.
    const mitad = rng() < 0.5 ? Math.ceil(enJuego.length / 2) : Math.floor(enJuego.length / 2);
    const a = enJuego.slice(0, mitad);
    const b = enJuego.slice(mitad);
    const clave = claveDe(a, b, afuera);
    if (clave !== opts.distintoDe) return { a: porNombre(a), b: porNombre(b), afuera, clave };
  }
  throw new EquiposError('No hay otra forma de armar los equipos.');
}
