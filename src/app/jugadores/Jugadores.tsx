'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Banner, OpcionesPrivacidad } from '@/components/Banner';
import { Aviso, Boton, Tarjeta, Titulo } from '@/components/ui';
import { CLAVES, leerJugadores, MAX_JUGADORES, MAX_NOMBRE, normalizarNombre, nuevoId } from '@/lib/almacen';
import type { Jugador } from '@/lib/equipos/equipos';
import { useGuardado } from '@/lib/useGuardado';

export function Jugadores() {
  const [jugadores, setJugadores, listo] = useGuardado(CLAVES.jugadores, leerJugadores);
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | null>(null);

  const ordenados = [...jugadores].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

  function agregar(e: React.FormEvent) {
    e.preventDefault();
    const limpio = normalizarNombre(nombre);
    if (!limpio) return setError('Poné un nombre.');
    if (jugadores.some((j) => j.nombre.toLocaleLowerCase('es') === limpio.toLocaleLowerCase('es'))) {
      return setError(`Ya hay un jugador que se llama ${limpio}.`);
    }
    if (jugadores.length >= MAX_JUGADORES) return setError('Llegaste al máximo de jugadores.');
    setJugadores((prev) => [...prev, { id: nuevoId(), nombre: limpio }]);
    setNombre('');
    setError(null);
  }

  function borrar(j: Jugador) {
    if (!window.confirm(`¿Borrar a ${j.nombre}?`)) return;
    setJugadores((prev) => prev.filter((x) => x.id !== j.id));
  }

  return (
    <>
      <Titulo sub="Los del grupo. Después marcás quiénes juegan.">Jugadores</Titulo>

      <Tarjeta>
        <form onSubmit={agregar} className="space-y-3">
          <label className="block">
            <span className="text-sm font-medium text-stone-700">Nombre</span>
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              maxLength={MAX_NOMBRE}
              autoComplete="off"
              enterKeyHint="done"
              placeholder="Ej: Tomi"
              className="mt-1 block min-h-12 w-full rounded-xl border border-stone-300 px-3 text-base"
            />
          </label>
          {error && <Aviso tipo="error">{error}</Aviso>}
          <Boton type="submit" className="w-full">
            Agregar jugador
          </Boton>
        </form>
      </Tarjeta>

      {listo && ordenados.length === 0 && (
        <p className="mt-6 text-center text-stone-500">Todavía no hay jugadores. Sumá a los del grupo.</p>
      )}

      {ordenados.length > 0 && (
        <ul className="mt-4 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
          {ordenados.map((j) => (
            <li key={j.id} className="flex min-h-12 items-center justify-between gap-2 py-1 pl-3">
              <span className="min-w-0 break-words font-medium">{j.nombre}</span>
              <button
                type="button"
                className="min-h-11 shrink-0 px-3 text-sm font-medium text-debe"
                aria-label={`Borrar a ${j.nombre}`}
                onClick={() => borrar(j)}
              >
                Borrar
              </button>
            </li>
          ))}
        </ul>
      )}
      {ordenados.length > 0 && (
        <p className="mt-2 text-center text-xs text-stone-500">{ordenados.length === 1 ? '1 jugador' : `${ordenados.length} jugadores`}</p>
      )}
      <div className="mt-6">
        <Banner />
      </div>
      <p className="mt-4 flex flex-col items-center gap-2 text-center text-xs text-stone-500">
        <Link href="/privacidad/" className="underline">
          Política de privacidad
        </Link>
        <OpcionesPrivacidad />
      </p>
    </>
  );
}
