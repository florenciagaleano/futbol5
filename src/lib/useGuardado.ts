'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Estado que se guarda en el teléfono. `listo` es false hasta leer lo guardado
 * (el HTML estático se arma sin datos, así que no hay desfasajes al hidratar).
 */
export function useGuardado<T>(clave: string, leer: (raw: string | null) => T) {
  const [valor, setValor] = useState<T>(() => leer(null));
  const [listo, setListo] = useState(false);

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(clave);
    } catch {
      // Sin acceso al almacenamiento (modo privado): la app anda igual, sin guardar.
    }
    setValor(leer(raw));
    setListo(true);
    // `leer` es una función pura importada: no cambia entre renders.
  }, [clave]);

  const guardar = useCallback(
    (nuevo: T | ((prev: T) => T)) => {
      setValor((prev) => {
        const v = typeof nuevo === 'function' ? (nuevo as (p: T) => T)(prev) : nuevo;
        try {
          window.localStorage.setItem(clave, JSON.stringify(v));
        } catch {
          // Lleno o bloqueado: se mantiene en memoria.
        }
        return v;
      });
    },
    [clave],
  );

  return [valor, guardar, listo] as const;
}
