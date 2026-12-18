/**
 * Cancha: cuánto pone cada uno, quién pagó y quién le debe a quién.
 * Todo en centavos enteros; la lógica de reparto viene de Garpa Amigo.
 */
import { allocate, assertCents, CalcError, type Cents } from './plata';
import { minimizeTransfers, type PersonaId, type Transferencia } from './saldar';

export interface Parte {
  id: PersonaId;
  cents: Cents;
}

export interface DatosCancha {
  totalCents: Cents;
  /** Los que ponen (en el orden de la lista). */
  jugadores: PersonaId[];
  /** Quién pagó la cancha y cuánto. Tiene que sumar el total. Puede ser alguien que no juega. */
  pagos: Parte[];
  /** Deudas ya pagadas (ver `claveDeuda`). Las claves que ya no existen se ignoran. */
  saldadas?: string[];
  /** Por defecto true: si el total es en pesos redondos, nadie pone centavos. */
  redondearAPesos?: boolean;
}

export interface Deuda extends Transferencia {
  clave: string;
  saldada: boolean;
}

export interface ResultadoCancha {
  partes: Parte[];
  deudas: Deuda[];
  pendienteCents: Cents;
  cobradoCents: Cents;
}

/**
 * Identifica un pago hecho: quién, a quién y CUÁNTO. Si después cambia el monto (se baja alguien,
 * cambia el total), la clave vieja deja de coincidir y esa deuda vuelve a figurar como pendiente.
 */
export const claveDeuda = (deId: PersonaId, aId: PersonaId, cents: Cents) => `${deId}>${aId}:${cents}`;

function sinRepetidos(ids: PersonaId[], label: string) {
  if (new Set(ids).size !== ids.length) {
    throw new CalcError('DUPLICATE', `Una persona aparece dos veces en ${label}.`);
  }
}

/**
 * Divide el total en partes iguales. Si `redondearAPesos` (por defecto) y el total
 * no tiene centavos, se reparte en pesos enteros. Lo que sobra del redondeo va de a
 * una unidad: primero a `primeros` (quien pagó la cancha, así no se le cobra de más
 * a nadie) y después en el orden de la lista. Devuelve las partes en el orden de `jugadores`.
 */
export function dividirCancha(
  totalCents: Cents,
  jugadores: PersonaId[],
  opts: { redondearAPesos?: boolean; primeros?: PersonaId[] } = {},
): Parte[] {
  assertCents(totalCents, 'total');
  if (totalCents <= 0) throw new CalcError('NON_POSITIVE', 'El total de la cancha tiene que ser mayor a cero.');
  if (jugadores.length === 0) throw new CalcError('NO_PLAYERS', 'Elegí quiénes ponen para la cancha.');
  sinRepetidos(jugadores, 'la lista');

  const primeros = (opts.primeros ?? []).filter((id) => jugadores.includes(id));
  const orden = [...new Set([...primeros, ...jugadores])];
  const enPesos = (opts.redondearAPesos ?? true) && totalCents % 100 === 0;
  const unidad = enPesos ? 100 : 1;
  const montos = allocate(totalCents / unidad, orden.map(() => 1));

  const porId = new Map(orden.map((id, i) => [id, montos[i]! * unidad]));
  return jugadores.map((id) => ({ id, cents: porId.get(id)! }));
}

/** Partes, deudas (quién le paga a quién, con la menor cantidad de pagos) y cuánto falta cobrar. */
export function calcularCancha(datos: DatosCancha): ResultadoCancha {
  const { totalCents, jugadores, pagos } = datos;
  if (pagos.length === 0) throw new CalcError('NO_PAYERS', 'Indicá quién pagó la cancha.');
  sinRepetidos(
    pagos.map((p) => p.id),
    'quienes pagaron',
  );
  let suma = 0;
  for (const p of pagos) {
    assertCents(p.cents);
    if (p.cents <= 0) throw new CalcError('NON_POSITIVE', 'Lo que pagó cada uno tiene que ser mayor a cero.');
    suma += p.cents;
  }
  if (suma !== totalCents) throw new CalcError('PAYERS_MISMATCH', 'Lo que pagó cada uno no suma el total de la cancha.');

  const partes = dividirCancha(totalCents, jugadores, {
    redondearAPesos: datos.redondearAPesos,
    primeros: pagos.map((p) => p.id),
  });

  const saldo = new Map<PersonaId, Cents>();
  for (const p of pagos) saldo.set(p.id, (saldo.get(p.id) ?? 0) + p.cents);
  for (const p of partes) saldo.set(p.id, (saldo.get(p.id) ?? 0) - p.cents);

  // Orden estable: los que deben, en el orden de la lista de jugadores.
  const posicion = new Map(jugadores.map((id, i) => [id, i]));
  const saldadas = new Set(datos.saldadas ?? []);
  const deudas: Deuda[] = minimizeTransfers([...saldo].map(([id, s]) => ({ id, saldo: s })))
    .map((t) => {
      const clave = claveDeuda(t.deId, t.aId, t.cents);
      return { ...t, clave, saldada: saldadas.has(clave) };
    })
    .sort((a, b) => (posicion.get(a.deId) ?? 0) - (posicion.get(b.deId) ?? 0) || (a.aId < b.aId ? -1 : 1));

  const cobradoCents = deudas.filter((d) => d.saldada).reduce((a, d) => a + d.cents, 0);
  const pendienteCents = deudas.filter((d) => !d.saldada).reduce((a, d) => a + d.cents, 0);
  return { partes, deudas, pendienteCents, cobradoCents };
}
