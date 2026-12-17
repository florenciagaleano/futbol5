'use client';

import { useEffect, useMemo, useState } from 'react';
import { Aviso, Boton, Tarjeta, Titulo } from '@/components/ui';
import { CLAVES, leerCancha, leerJugadores } from '@/lib/almacen';
import { calcularCancha, type ResultadoCancha } from '@/lib/cancha/cancha';
import { CalcError, formatPesos, parsePesos } from '@/lib/cancha/plata';
import { textoCobro } from '@/lib/compartir';
import { compartirTexto } from '@/lib/compartirTexto';
import { useGuardado } from '@/lib/useGuardado';

export function Cancha() {
  const [jugadores, , listoJ] = useGuardado(CLAVES.jugadores, leerJugadores);
  const [cancha, setCancha, listoC] = useGuardado(CLAVES.cancha, leerCancha);
  const [totalTexto, setTotalTexto] = useState('');

  // Al abrir, mostramos el total guardado (solo una vez, cuando termina de leer).
  const [totalCargado, setTotalCargado] = useState(false);
  useEffect(() => {
    if (!listoC || totalCargado) return;
    setTotalCargado(true);
    if (cancha.totalCents > 0) setTotalTexto(formatPesos(cancha.totalCents).replace('$ ', ''));
  }, [listoC, totalCargado, cancha.totalCents]);

  const nombres = useMemo(() => new Map(jugadores.map((j) => [j.id, j.nombre])), [jugadores]);
  const ordenados = useMemo(() => [...jugadores].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')), [jugadores]);
  const ponen = cancha.jugadores.filter((id) => nombres.has(id));
  const pagoId = cancha.pagoId && nombres.has(cancha.pagoId) ? cancha.pagoId : null;
  const totalValido = parsePesos(totalTexto);

  let resultado: ResultadoCancha | null = null;
  let error: string | null = null;
  if (cancha.totalCents > 0 && ponen.length > 0 && pagoId) {
    try {
      resultado = calcularCancha({
        totalCents: cancha.totalCents,
        jugadores: ponen,
        pagos: [{ id: pagoId, cents: cancha.totalCents }],
        saldadas: cancha.saldadas,
      });
    } catch (e) {
      error = e instanceof CalcError ? e.message : 'No se pudo calcular.';
    }
  }

  function cambiarTotal(texto: string) {
    setTotalTexto(texto);
    const cents = parsePesos(texto);
    setCancha((c) => ({ ...c, totalCents: cents && cents > 0 ? cents : 0, saldadas: [] }));
  }

  function marcarPone(id: string, pone: boolean) {
    setCancha((c) => ({
      ...c,
      jugadores: pone ? [...c.jugadores.filter((x) => x !== id), id] : c.jugadores.filter((x) => x !== id),
    }));
  }

  function marcarSaldada(clave: string, pago: boolean) {
    setCancha((c) => ({
      ...c,
      saldadas: pago ? [...new Set([...c.saldadas, clave])] : c.saldadas.filter((x) => x !== clave),
    }));
  }

  function reiniciar() {
    if (!window.confirm('¿Empezar una cancha nueva? Se borra lo de esta.')) return;
    setCancha({ totalCents: 0, jugadores: [], pagoId: null, saldadas: [] });
    setTotalTexto('');
  }

  async function cobrar() {
    if (!resultado) return;
    await compartirTexto(textoCobro(cancha.totalCents, resultado, nombres));
  }

  const montos = resultado ? [...new Set(resultado.partes.map((p) => p.cents))].sort((a, b) => a - b) : [];

  return (
    <>
      <Titulo sub="Cuánto pone cada uno y quién falta pagar.">Cancha</Titulo>

      {listoJ && jugadores.length === 0 ? (
        <Aviso>Primero cargá a los jugadores en la pestaña Jugadores.</Aviso>
      ) : (
        <div className="space-y-4">
          <Tarjeta className="space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-stone-700">¿Cuánto salió la cancha?</span>
              <div className="mt-1 flex items-center rounded-xl border border-stone-300 bg-white px-3">
                <span className="text-stone-500">$</span>
                <input
                  value={totalTexto}
                  onChange={(e) => cambiarTotal(e.target.value)}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="60.000"
                  className="min-h-12 w-full bg-transparent px-2 text-lg"
                  aria-invalid={totalTexto !== '' && totalValido === null}
                />
              </div>
              {totalTexto !== '' && totalValido === null && (
                <span className="mt-1 block text-sm text-debe">Ese monto no se entiende. Ej: 60.000 o 60000,50</span>
              )}
            </label>

            <label className="block">
              <span className="text-sm font-medium text-stone-700">¿Quién la pagó?</span>
              <select
                value={pagoId ?? ''}
                onChange={(e) => setCancha((c) => ({ ...c, pagoId: e.target.value || null, saldadas: [] }))}
                className="mt-1 block min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
              >
                <option value="">Elegí…</option>
                {ordenados.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.nombre}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <span className="text-sm font-medium text-stone-700">¿Quiénes ponen? ({ponen.length})</span>
              <ul className="mt-1 grid grid-cols-2 gap-x-3">
                {ordenados.map((j) => (
                  <li key={j.id}>
                    <label className="flex min-h-11 items-center gap-2">
                      <input
                        type="checkbox"
                        className="size-5 shrink-0"
                        checked={ponen.includes(j.id)}
                        onChange={(e) => marcarPone(j.id, e.target.checked)}
                      />
                      <span className="truncate">{j.nombre}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          </Tarjeta>

          {error && <Aviso tipo="error">{error}</Aviso>}

          {resultado && (
            <Tarjeta className="space-y-3">
              <p className="text-center text-lg">
                Cada uno pone <strong className="text-cancha-oscuro">{montos.map(formatPesos).join(' o ')}</strong>
              </p>
              {montos.length > 1 && (
                <p className="text-center text-xs text-stone-500">
                  Para no andar con centavos, el peso que sobra lo pone quien pagó.
                </p>
              )}
              {resultado.deudas.length > 0 ? (
                <ul className="divide-y divide-stone-200">
                  {resultado.deudas.map((d) => (
                    <li key={d.clave}>
                      <label className="flex min-h-12 items-center gap-3">
                        <input
                          type="checkbox"
                          className="size-5 shrink-0"
                          checked={d.saldada}
                          onChange={(e) => marcarSaldada(d.clave, e.target.checked)}
                        />
                        <span className={`flex-1 ${d.saldada ? 'text-stone-400 line-through' : ''}`}>
                          {nombres.get(d.deId)} → {nombres.get(d.aId)}
                        </span>
                        <span className={d.saldada ? 'text-stone-400' : 'font-semibold text-debe'}>
                          {formatPesos(d.cents)}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-center text-sm text-stone-600">Nadie le debe nada a nadie.</p>
              )}
              <p className="text-center text-sm">
                {resultado.pendienteCents === 0 ? (
                  <strong className="text-cancha">✅ Ya pagaron todos</strong>
                ) : (
                  <>
                    Falta cobrar <strong className="text-debe">{formatPesos(resultado.pendienteCents)}</strong>
                    {resultado.cobradoCents > 0 && <> · cobrado {formatPesos(resultado.cobradoCents)}</>}
                  </>
                )}
              </p>
              <Boton className="w-full" onClick={cobrar}>
                📲 Mandar el cobro por WhatsApp
              </Boton>
            </Tarjeta>
          )}

          {(cancha.totalCents > 0 || ponen.length > 0) && (
            <Boton variante="peligro" className="w-full" onClick={reiniciar}>
              Empezar una cancha nueva
            </Boton>
          )}
        </div>
      )}
    </>
  );
}
