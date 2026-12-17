'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Banner, OpcionesPrivacidad } from '@/components/Banner';
import { Aviso, Boton, Pelotitas, Tarjeta, Titulo } from '@/components/ui';
import { CLAVES, leerJugadores, MAX_JUGADORES, MAX_NOMBRE, normalizarNombre, nuevoId } from '@/lib/almacen';
import { NIVELES, type Jugador, type Nivel } from '@/lib/equipos/equipos';
import { useGuardado } from '@/lib/useGuardado';

export const NOMBRE_NIVEL: Record<Nivel, string> = {
  1: 'Recién arranca',
  2: 'Flojito',
  3: 'Normal',
  4: 'Bueno',
  5: 'Crack',
};

function SelectorNivel({ valor, onChange }: { valor: Nivel; onChange: (n: Nivel) => void }) {
  return (
    <div role="radiogroup" aria-label="Nivel" className="grid grid-cols-5 gap-1">
      {NIVELES.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={valor === n}
          onClick={() => onChange(n)}
          className={`min-h-12 rounded-lg border text-lg font-bold ${
            valor === n ? 'border-cancha bg-cancha text-white' : 'border-stone-300 bg-white text-stone-700'
          }`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

export function Jugadores() {
  const [jugadores, setJugadores, listo] = useGuardado(CLAVES.jugadores, leerJugadores);
  const [nombre, setNombre] = useState('');
  const [nivel, setNivel] = useState<Nivel>(3);
  const [arquero, setArquero] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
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
    setJugadores((prev) => [...prev, { id: nuevoId(), nombre: limpio, nivel, arquero }]);
    setNombre('');
    setNivel(3);
    setArquero(false);
    setError(null);
  }

  function actualizar(id: string, cambios: Partial<Jugador>) {
    setJugadores((prev) => prev.map((j) => (j.id === id ? { ...j, ...cambios } : j)));
  }

  function borrar(j: Jugador) {
    if (!window.confirm(`¿Borrar a ${j.nombre}?`)) return;
    setJugadores((prev) => prev.filter((x) => x.id !== j.id));
    setEditando(null);
  }

  return (
    <>
      <Titulo sub="El nivel lo ves solo vos: no aparece cuando compartís los equipos.">Jugadores</Titulo>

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
          <div>
            <span className="text-sm font-medium text-stone-700">
              Nivel: <strong>{NOMBRE_NIVEL[nivel]}</strong>
            </span>
            <div className="mt-1">
              <SelectorNivel valor={nivel} onChange={setNivel} />
            </div>
          </div>
          <label className="flex min-h-12 items-center gap-3">
            <input type="checkbox" checked={arquero} onChange={(e) => setArquero(e.target.checked)} className="size-5" />
            <span>🧤 Ataja (arquero)</span>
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
            <li key={j.id} className="p-3">
              <button
                type="button"
                className="flex min-h-10 w-full items-center justify-between gap-2 text-left"
                onClick={() => setEditando(editando === j.id ? null : j.id)}
                aria-expanded={editando === j.id}
              >
                <span className="font-medium">
                  {j.nombre} {j.arquero && <span aria-label="arquero">🧤</span>}
                </span>
                <Pelotitas nivel={j.nivel} />
              </button>
              {editando === j.id && (
                <div className="mt-3 space-y-3">
                  <SelectorNivel valor={j.nivel} onChange={(n) => actualizar(j.id, { nivel: n })} />
                  <label className="flex min-h-12 items-center gap-3">
                    <input
                      type="checkbox"
                      checked={j.arquero}
                      onChange={(e) => actualizar(j.id, { arquero: e.target.checked })}
                      className="size-5"
                    />
                    <span>🧤 Ataja (arquero)</span>
                  </label>
                  <Boton variante="peligro" className="w-full" onClick={() => borrar(j)}>
                    Borrar a {j.nombre}
                  </Boton>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {ordenados.length > 0 && (
        <p className="mt-2 text-center text-xs text-stone-500">{ordenados.length} jugadores · tocá uno para editarlo</p>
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
