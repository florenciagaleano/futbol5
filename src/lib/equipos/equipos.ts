/**
 * Armar 2 equipos lo más parejos posible por suma de nivel.
 * - Hasta LIMITE_EXACTO (14) jugadores prueba TODAS las combinaciones (con 10 son 126; con 14, 1.716).
 *   Más que eso tarda demasiado en un celular.
 * - Con más, heurística: muchos sorteos "en serpiente" + intercambios que mejoran.
 * - Arqueros: se reparten lo más parejo posible (con 2, uno por equipo).
 * - Entre todas las combinaciones igual de parejas elige una al azar: eso es "re-sortear".
 */

export type Nivel = 1 | 2 | 3 | 4 | 5;
export const NIVELES: Nivel[] = [1, 2, 3, 4, 5];

export interface Jugador {
  id: string;
  nombre: string;
  nivel: Nivel;
  arquero: boolean;
}

/** Con número impar: un equipo con uno más (por defecto) o uno espera afuera. */
export type ModoImpar = 'equipo-de-mas' | 'uno-afuera';

export interface Armado {
  a: Jugador[];
  b: Jugador[];
  afuera: Jugador[];
  sumaA: number;
  sumaB: number;
  diferencia: number;
  /** Identifica la combinación sin importar el orden (para no repetirla al re-sortear). */
  clave: string;
  /** false si al re-sortear no había otra combinación con la misma diferencia. */
  igualDePareja: boolean;
  /** true si se probaron todas las combinaciones. */
  exacto: boolean;
}

export interface OpcionesArmado {
  impar?: ModoImpar;
  rng?: () => number;
  /** Clave del armado anterior: se busca otro distinto (botón "re-sortear"). */
  distintoDe?: string;
}

export const LIMITE_EXACTO = 14;
const ITERACIONES_HEURISTICA = 300;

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

const sumar = (js: Jugador[]) => js.reduce((acc, j) => acc + j.nivel, 0);

/** Arqueros primero, después de mayor a menor nivel, después por nombre. */
function ordenarParaMostrar(js: Jugador[]): Jugador[] {
  return [...js].sort(
    (x, y) => Number(y.arquero) - Number(x.arquero) || y.nivel - x.nivel || x.nombre.localeCompare(y.nombre, 'es'),
  );
}

function mezclar<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Elige al azar (reservoir sampling) entre las combinaciones con menor diferencia, salteando `excluir`. */
class Selector {
  mejorGlobal = Infinity;
  private mejor = Infinity;
  private empatados = 0;
  elegido: { a: Jugador[]; b: Jugador[]; afuera: Jugador[]; clave: string } | null = null;

  constructor(
    private rng: () => number,
    private excluir?: string,
  ) {}

  ofrecer(diff: number, armar: () => { a: Jugador[]; b: Jugador[]; afuera: Jugador[] }) {
    if (diff < this.mejorGlobal) this.mejorGlobal = diff;
    if (diff > this.mejor) return;
    const p = armar();
    const clave = claveDe(p.a, p.b, p.afuera);
    if (clave === this.excluir) return;
    if (diff < this.mejor) {
      this.mejor = diff;
      this.empatados = 0;
      this.elegido = null;
    }
    if (this.elegido?.clave === clave) return; // la heurística puede repetir
    this.empatados++;
    if (this.rng() * this.empatados < 1) this.elegido = { ...p, clave };
  }
}

/** Arqueros en el equipo A: lo más parejo posible. */
function arquerosPermitidos(totalArq: number): [number, number] {
  return [Math.floor(totalArq / 2), Math.ceil(totalArq / 2)];
}

/** Prueba todas las formas de elegir `tamA` jugadores para el equipo A. */
function exacto(enJuego: Jugador[], afuera: Jugador[], sel: Selector) {
  const n = enJuego.length;
  const tamA = Math.ceil(n / 2);
  const total = sumar(enJuego);
  const totalArq = enJuego.filter((j) => j.arquero).length;
  const [minArq, maxArq] = arquerosPermitidos(totalArq);
  // Con equipos del mismo tamaño, A y B intercambiados es la misma combinación: fijamos al primero en A.
  const fijarPrimero = n % 2 === 0;
  const elegidos: number[] = [];

  const rec = (desde: number, sumaA: number, arqA: number) => {
    if (elegidos.length === tamA) {
      if (arqA < minArq || arqA > maxArq) return;
      const diff = Math.abs(2 * sumaA - total);
      sel.ofrecer(diff, () => {
        const enA = new Set(elegidos);
        return {
          a: elegidos.map((i) => enJuego[i]!),
          b: enJuego.filter((_, i) => !enA.has(i)),
          afuera,
        };
      });
      return;
    }
    const faltan = tamA - elegidos.length;
    for (let i = desde; i <= n - faltan; i++) {
      if (fijarPrimero && elegidos.length === 0 && i > 0) break;
      const j = enJuego[i]!;
      if (j.arquero && arqA >= maxArq) continue;
      elegidos.push(i);
      rec(i + 1, sumaA + j.nivel, arqA + (j.arquero ? 1 : 0));
      elegidos.pop();
    }
  };
  rec(0, 0, 0);
}

/** Sorteo en serpiente por nivel + intercambios entre equipos mientras mejore la diferencia. */
function heuristica(jugadores: Jugador[], unoAfuera: boolean, sel: Selector, rng: () => number) {
  for (let it = 0; it < ITERACIONES_HEURISTICA; it++) {
    let pool = mezclar(jugadores, rng);
    const afuera = unoAfuera ? [pool.pop()!] : [];
    pool = pool.sort((x, y) => y.nivel - x.nivel); // sort estable: el azar queda dentro de cada nivel
    const tamA = Math.ceil(pool.length / 2);
    const tamB = pool.length - tamA;
    const a: Jugador[] = [];
    const b: Jugador[] = [];
    const lado = rng() < 0.5;
    const poner = (j: Jugador, preferirA: boolean) => {
      if ((preferirA && a.length < tamA) || b.length >= tamB) a.push(j);
      else b.push(j);
    };
    pool.filter((j) => j.arquero).forEach((j, i) => poner(j, (i % 2 === 0) === lado));
    pool
      .filter((j) => !j.arquero)
      .forEach((j, i) => poner(j, (Math.floor((i + 1) / 2) % 2 === 0) === lado)); // A B B A A B B ...

    let sa = sumar(a);
    let sb = sumar(b);
    for (let mejora = true; mejora; ) {
      mejora = false;
      let mejorDiff = Math.abs(sa - sb);
      let par: [number, number] | null = null;
      for (let i = 0; i < a.length; i++) {
        for (let k = 0; k < b.length; k++) {
          if (a[i]!.arquero !== b[k]!.arquero) continue; // no desarma el reparto de arqueros
          const delta = b[k]!.nivel - a[i]!.nivel;
          const d = Math.abs(sa + delta - (sb - delta));
          if (d < mejorDiff) {
            mejorDiff = d;
            par = [i, k];
          }
        }
      }
      if (par) {
        const [i, k] = par;
        const delta = b[k]!.nivel - a[i]!.nivel;
        [a[i], b[k]] = [b[k]!, a[i]!];
        sa += delta;
        sb -= delta;
        mejora = true;
      }
    }
    // Copias: el siguiente sorteo no puede modificar lo que quedó elegido.
    sel.ofrecer(Math.abs(sa - sb), () => ({ a: [...a], b: [...b], afuera }));
  }
}

export function armarEquipos(jugadores: Jugador[], opts: OpcionesArmado = {}): Armado {
  const rng = opts.rng ?? Math.random;
  if (jugadores.length < 2) throw new EquiposError('Elegí al menos 2 jugadores para armar los equipos.');
  if (new Set(jugadores.map((j) => j.id)).size !== jugadores.length) {
    throw new EquiposError('Un jugador aparece dos veces.');
  }

  const unoAfuera = opts.impar === 'uno-afuera' && jugadores.length % 2 === 1 && jugadores.length >= 3;
  const sel = new Selector(rng, opts.distintoDe);
  const enJuego = unoAfuera ? jugadores.length - 1 : jugadores.length;
  const esExacto = enJuego <= LIMITE_EXACTO;

  if (esExacto) {
    if (unoAfuera) {
      jugadores.forEach((j, i) => exacto(jugadores.filter((_, k) => k !== i), [j], sel));
    } else {
      exacto(jugadores, [], sel);
    }
  } else {
    heuristica(jugadores, unoAfuera, sel, rng);
  }

  const elegido = sel.elegido;
  if (!elegido) throw new EquiposError('No hay otra forma de armar los equipos.');

  // Al azar cuál se muestra primero, así el primero de la lista no queda siempre en el equipo 1.
  const [a, b] = rng() < 0.5 ? [elegido.a, elegido.b] : [elegido.b, elegido.a];
  const sumaA = sumar(a);
  const sumaB = sumar(b);
  const diferencia = Math.abs(sumaA - sumaB);
  return {
    a: ordenarParaMostrar(a),
    b: ordenarParaMostrar(b),
    afuera: elegido.afuera,
    sumaA,
    sumaB,
    diferencia,
    clave: elegido.clave,
    igualDePareja: diferencia === sel.mejorGlobal,
    exacto: esExacto,
  };
}
