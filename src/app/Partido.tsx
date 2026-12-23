'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Aviso, Boton, Tarjeta, Titulo } from '@/components/ui';
import { CLAVES, leerCancha, leerJugadores, leerPartido, type ArmadoGuardado } from '@/lib/almacen';
import { textoEquipos } from '@/lib/compartir';
import { compartirTexto } from '@/lib/compartirTexto';
import { armarEquipos, EquiposError, type Armado, type Jugador } from '@/lib/equipos/equipos';
import { alArmarEquipos } from '@/lib/anuncios';
import { useGuardado } from '@/lib/useGuardado';

/** Rearma la vista del armado guardado con los datos actuales de cada jugador. */
function reconstruir(g: ArmadoGuardado, porId: Map<string, Jugador>): Armado | null {
  const buscar = (ids: string[]) => ids.map((id) => porId.get(id)).filter((j): j is Jugador => !!j);
  const a = buscar(g.a);
  const b = buscar(g.b);
  const afuera = buscar(g.afuera);
  if (a.length !== g.a.length || b.length !== g.b.length || afuera.length !== g.afuera.length) return null;
  return { a, b, afuera, clave: g.clave };
}

function Equipo({ titulo, color, jugadores }: { titulo: string; color: string; jugadores: Jugador[] }) {
  return (
    <Tarjeta className={`border-t-8 ${color}`}>
      <h3 className="whitespace-nowrap font-bold">{titulo}</h3>
      <ul className="mt-2 space-y-1">
        {jugadores.map((j) => (
          <li key={j.id}>{j.nombre}</li>
        ))}
      </ul>
    </Tarjeta>
  );
}

export function Partido() {
  const router = useRouter();
  const [jugadores, , listoJ] = useGuardado(CLAVES.jugadores, leerJugadores);
  const [partido, setPartido, listoP] = useGuardado(CLAVES.partido, leerPartido);
  const [, setCancha] = useGuardado(CLAVES.cancha, leerCancha);
  const [error, setError] = useState<string | null>(null);

  const porId = useMemo(() => new Map(jugadores.map((j) => [j.id, j])), [jugadores]);
  const ordenados = useMemo(() => [...jugadores].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')), [jugadores]);
  const presentes = partido.presentes.filter((id) => porId.has(id));
  const armado = partido.armado ? reconstruir(partido.armado, porId) : null;
  const impar = presentes.length % 2 === 1;

  function marcar(id: string, juega: boolean) {
    setPartido((p) => ({
      ...p,
      presentes: juega ? [...p.presentes.filter((x) => porId.has(x)), id] : p.presentes.filter((x) => x !== id && porId.has(x)),
      armado: null, // cambió la lista: hay que volver a armar
    }));
  }

  function todos(juegan: boolean) {
    setPartido((p) => ({ ...p, presentes: juegan ? ordenados.map((j) => j.id) : [], armado: null }));
  }

  function armar(otra: boolean) {
    setError(null);
    try {
      const r = armarEquipos(
        presentes.map((id) => porId.get(id)!),
        { impar: partido.impar, distintoDe: otra ? partido.armado?.clave : undefined },
      );
      setPartido((p) => ({
        ...p,
        armado: { a: r.a.map((j) => j.id), b: r.b.map((j) => j.id), afuera: r.afuera.map((j) => j.id), clave: r.clave },
      }));
      // Anuncio grande: solo al armar (no al re-sortear), cada 3 veces y como mucho uno cada 10 minutos.
      if (!otra) void alArmarEquipos();
    } catch (e) {
      setError(e instanceof EquiposError ? e.message : 'No se pudieron armar los equipos.');
    }
  }

  async function compartir() {
    if (!armado) return;
    await compartirTexto(textoEquipos(armado));
  }

  function irACancha() {
    setCancha((c) => ({
      ...c,
      jugadores: presentes,
      pagoId: c.pagoId && presentes.includes(c.pagoId) ? c.pagoId : null,
      saldadas: [],
    }));
    router.push('/cancha/');
  }

  if (listoJ && jugadores.length === 0) {
    return (
      <>
        <Titulo sub="Armá los equipos y dividí la cancha.">Fulpago</Titulo>
        <Tarjeta className="text-center">
          <p className="text-stone-700">Primero cargá a los jugadores del grupo.</p>
          <Link href="/jugadores/" className="mt-4 inline-block rounded-xl bg-cancha px-4 py-3 font-semibold text-white">
            Cargar jugadores
          </Link>
        </Tarjeta>
      </>
    );
  }

  return (
    <>
      <Titulo sub="Elegí quiénes juegan hoy y sorteamos los dos equipos.">Partido</Titulo>

      <Tarjeta>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">
            ¿Quiénes juegan? <span className="text-cancha">{listoP ? presentes.length : ''}</span>
          </h2>
          <div className="flex gap-3 text-sm font-medium text-cancha">
            <button type="button" className="min-h-10" onClick={() => todos(true)}>
              Todos
            </button>
            <button type="button" className="min-h-10" onClick={() => todos(false)}>
              Ninguno
            </button>
          </div>
        </div>
        <ul className="mt-2 grid grid-cols-2 gap-x-3">
          {ordenados.map((j) => (
            <li key={j.id}>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  className="size-5 shrink-0"
                  checked={presentes.includes(j.id)}
                  onChange={(e) => marcar(j.id, e.target.checked)}
                />
                <span className="truncate">{j.nombre}</span>
              </label>
            </li>
          ))}
        </ul>

        {impar && presentes.length >= 3 && (
          <fieldset className="mt-3 rounded-xl bg-fondo p-3 text-sm">
            <legend className="sr-only">Son impares</legend>
            <p className="mb-1 font-medium">Son {presentes.length}: ¿qué hacemos?</p>
            {(
              [
                ['equipo-de-mas', 'Un equipo juega con uno más'],
                ['uno-afuera', 'Uno espera afuera (se rota al re-sortear)'],
              ] as const
            ).map(([valor, texto]) => (
              <label key={valor} className="flex min-h-10 items-center gap-2">
                <input
                  type="radio"
                  name="impar"
                  className="size-5"
                  checked={partido.impar === valor}
                  onChange={() => setPartido((p) => ({ ...p, impar: valor, armado: null }))}
                />
                {texto}
              </label>
            ))}
          </fieldset>
        )}

        <Boton className="mt-4 w-full" disabled={presentes.length < 2} onClick={() => armar(false)}>
          ⚽ Armar equipos
        </Boton>
        {error && (
          <div className="mt-3">
            <Aviso tipo="error">{error}</Aviso>
          </div>
        )}
      </Tarjeta>

      {armado && (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Equipo titulo="🟠 Equipo 1" color="border-t-pechera" jugadores={armado.a} />
            <Equipo titulo="⚪ Equipo 2" color="border-t-stone-300" jugadores={armado.b} />
          </div>
          {armado.afuera.length > 0 && (
            <p className="text-center text-sm text-stone-600">
              ⏳ Espera: <strong>{armado.afuera.map((j) => j.nombre).join(', ')}</strong>
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Boton variante="secundario" onClick={() => armar(true)}>
              🔀 Re-sortear
            </Boton>
            <Boton onClick={compartir}>📲 Compartir</Boton>
          </div>
          <Boton variante="secundario" className="w-full" onClick={irACancha}>
            💸 Dividir la cancha entre los {presentes.length}
          </Boton>
        </div>
      )}
    </>
  );
}
