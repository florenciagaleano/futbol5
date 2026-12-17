/**
 * Plata en centavos enteros. Adaptado de Garpa Amigo (`src/lib/calc/money.ts` y `split.ts`),
 * solo pesos: la cancha se paga en pesos.
 */

/** Entero en centavos ($ 25.000,50 → 2500050). Nunca decimales. */
export type Cents = number;

/** Monto máximo aceptado: $ 1.000.000.000.000 (evita salir de los enteros seguros). */
export const MAX_AMOUNT_CENTS = 100_000_000_000_000;

/** Error de validación con mensaje listo para mostrar. */
export class CalcError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'CalcError';
  }
}

export function assertCents(value: number, label = 'monto'): void {
  if (!Number.isSafeInteger(value)) {
    throw new CalcError('NOT_INTEGER', `El ${label} tiene que ser un número entero de centavos.`);
  }
  if (Math.abs(value) > MAX_AMOUNT_CENTS) {
    throw new CalcError('TOO_LARGE', `El ${label} es demasiado grande.`);
  }
}

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Formato argentino: $ 25.000,50 · $ 1.500 · -$ 1.500 (decimales solo si no son cero). */
export function formatPesos(cents: Cents): string {
  assertCents(cents);
  const negative = cents < 0;
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  let text = `$ ${groupThousands(String(whole))}`;
  if (frac !== 0) text += `,${String(frac).padStart(2, '0')}`;
  return negative ? `-${text}` : text;
}

/**
 * Convierte lo que escribe la persona a centavos.
 * - Con coma: la coma es decimal y los puntos son miles ("25.000,50" → 2500050).
 * - Sin coma: los puntos son miles ("1.500" → 150000), salvo un único punto
 *   seguido de 1 o 2 dígitos al final ("12.5" → 1250): hay teclados que solo tienen punto.
 * Devuelve null si no es un monto válido.
 */
export function parsePesos(input: string): Cents | null {
  const s = input.trim().replace(/^\$/, '').replace(/\s/g, '');
  if (s === '') return null;

  let intPart: string;
  let fracPart = '';

  if (s.includes(',')) {
    const parts = s.split(',');
    if (parts.length !== 2) return null;
    intPart = parts[0]!;
    fracPart = parts[1]!;
    if (!/^\d{1,3}(\.\d{3})*$|^\d*$/.test(intPart)) return null;
    intPart = intPart.replace(/\./g, '');
    if (intPart === '' && fracPart === '') return null;
  } else {
    const decimalDot = /^(\d+)\.(\d{1,2})$/.exec(s);
    if (decimalDot) {
      intPart = decimalDot[1]!;
      fracPart = decimalDot[2]!;
    } else {
      if (!/^\d{1,3}(\.\d{3})*$|^\d+$/.test(s)) return null;
      intPart = s.replace(/\./g, '');
    }
  }

  if (!/^\d*$/.test(fracPart) || fracPart.length > 2) return null;
  if (intPart === '') intPart = '0';

  const cents = Number(intPart) * 100 + Number(fracPart.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents > MAX_AMOUNT_CENTS) return null;
  return cents;
}

/**
 * Reparte `total` en proporción a `weights` con el método del mayor resto:
 * cada uno recibe la parte entera y las unidades sobrantes van a quienes tienen
 * mayor resto (empate → el que aparece primero). La suma da EXACTAMENTE `total`.
 */
export function allocate(total: number, weights: number[]): number[] {
  assertCents(total);
  if (weights.length === 0) throw new CalcError('NO_WEIGHTS', 'No hay a quién repartir.');
  for (const w of weights) {
    if (!Number.isSafeInteger(w) || w < 0) {
      throw new CalcError('BAD_WEIGHT', 'Los valores para dividir tienen que ser enteros positivos.');
    }
  }
  const sumW = weights.reduce((a, b) => a + b, 0);
  if (sumW === 0) throw new CalcError('ZERO_WEIGHTS', 'Al menos una persona tiene que participar.');

  // BigInt para que total × peso nunca pierda precisión.
  const T = BigInt(total);
  const S = BigInt(sumW);
  const sign = T < 0n ? -1n : 1n;
  const absT = T * sign;

  const base: bigint[] = [];
  const rema: { i: number; r: bigint }[] = [];
  let assigned = 0n;
  weights.forEach((w, i) => {
    const num = absT * BigInt(w);
    const q = num / S;
    base.push(q);
    assigned += q;
    rema.push({ i, r: num % S });
  });

  let leftover = absT - assigned;
  rema.sort((a, b) => (a.r === b.r ? a.i - b.i : a.r > b.r ? -1 : 1));
  for (const { i } of rema) {
    if (leftover === 0n) break;
    base[i]! += 1n;
    leftover -= 1n;
  }
  return base.map((v) => Number(v * sign));
}
