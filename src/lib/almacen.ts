/**
 * Guardado local (en el teléfono, `localStorage`). Sin servidor (F5-01 a).
 * Todo lo que se lee se valida: si algo está roto se descarta en vez de romper la app.
 */
import { MAX_AMOUNT_CENTS } from './cancha/plata';
import { NIVELES, type Jugador, type ModoImpar, type Nivel } from './equipos/equipos';

export const CLAVES = {
  jugadores: 'f5:v1:jugadores',
  partido: 'f5:v1:partido',
  cancha: 'f5:v1:cancha',
} as const;

export const MAX_NOMBRE = 30;
export const MAX_JUGADORES = 200;

export interface ArmadoGuardado {
  a: string[];
  b: string[];
  afuera: string[];
  clave: string;
}

export interface Partido {
  presentes: string[];
  impar: ModoImpar;
  armado: ArmadoGuardado | null;
}

export interface CanchaGuardada {
  totalCents: number;
  jugadores: string[];
  pagoId: string | null;
  saldadas: string[];
}

function parsear(raw: string | null): unknown {
  if (raw == null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const textos = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

export function normalizarNombre(nombre: string): string {
  return nombre.replace(/\s+/g, ' ').trim().slice(0, MAX_NOMBRE);
}

export function nuevoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function leerJugadores(raw: string | null): Jugador[] {
  const data = parsear(raw);
  if (!Array.isArray(data)) return [];
  const vistos = new Set<string>();
  const out: Jugador[] = [];
  for (const x of data) {
    if (!esObjeto(x) || typeof x.id !== 'string' || typeof x.nombre !== 'string') continue;
    const nombre = normalizarNombre(x.nombre);
    if (!nombre || vistos.has(x.id) || !NIVELES.includes(x.nivel as Nivel)) continue;
    vistos.add(x.id);
    out.push({ id: x.id, nombre, nivel: x.nivel as Nivel, arquero: x.arquero === true });
    if (out.length >= MAX_JUGADORES) break;
  }
  return out;
}

export function leerPartido(raw: string | null): Partido {
  const data = parsear(raw);
  if (!esObjeto(data)) return { presentes: [], impar: 'equipo-de-mas', armado: null };
  const a = esObjeto(data.armado) ? data.armado : null;
  return {
    presentes: textos(data.presentes),
    impar: data.impar === 'uno-afuera' ? 'uno-afuera' : 'equipo-de-mas',
    armado:
      a && typeof a.clave === 'string'
        ? { a: textos(a.a), b: textos(a.b), afuera: textos(a.afuera), clave: a.clave }
        : null,
  };
}

export function leerCancha(raw: string | null): CanchaGuardada {
  const data = parsear(raw);
  if (!esObjeto(data)) return { totalCents: 0, jugadores: [], pagoId: null, saldadas: [] };
  const total = data.totalCents;
  return {
    totalCents:
      typeof total === 'number' && Number.isSafeInteger(total) && total > 0 && total <= MAX_AMOUNT_CENTS ? total : 0,
    jugadores: textos(data.jugadores),
    pagoId: typeof data.pagoId === 'string' ? data.pagoId : null,
    saldadas: textos(data.saldadas),
  };
}
