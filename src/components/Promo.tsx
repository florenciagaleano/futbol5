'use client';
import { Capacitor } from '@capacitor/core';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { abrirLink, cerrarPromoGrande, promoGrandeActual, suscribirAnuncios } from '@/lib/anuncios';
import { APP_ACTUAL, fondoPromo, linkPromo, type Promo } from '@/lib/promos';

function abrir(e: React.MouseEvent, url: string) {
  e.preventDefault();
  void abrirLink(url);
}

function Gratis({ className }: { className: string }) {
  return <span className={`rounded-full px-2 py-0.5 font-semibold ${className}`}>Gratis</span>;
}

/** Anuncio propio chico, al final de Jugadores: franja oscura (foto difuminada o liso), texto blanco, botón ámbar (diseño final, Flor 18/12). */
export function PromoChica({ promo }: { promo: Promo }) {
  const url = linkPromo(promo, APP_ACTUAL);
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => abrir(e, url)}
      style={{ backgroundImage: fondoPromo(promo, 0.55) }}
      className="flex items-center gap-3 rounded-2xl bg-slate-900 bg-cover bg-center p-3 text-white shadow-lg"
    >
      {/* Ícono sin fondo ni círculo (diseño final). */}
      <img src={promo.marca} alt="" width={48} height={48} className="h-10 w-10 shrink-0 object-contain" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-lg font-bold leading-tight">
          {promo.nombre}
          {promo.gratis && <Gratis className="bg-emerald-100 text-xs text-emerald-800" />}
        </span>
        <span className="block text-sm leading-snug text-white/85">{promo.textoChico}</span>
      </span>
      <span className="flex shrink-0 flex-col items-center gap-1">
        <span className="text-[11px] text-white/70">Nuestras apps</span>
        <span className="whitespace-nowrap rounded-full bg-amber-400 px-4 py-2 text-sm font-bold text-[#1e3a5f]">{promo.accion}</span>
      </span>
    </a>
  );
}

/** Anuncio propio grande: aparece después de armar los equipos (ver alArmarEquipos). Va en el layout. */
export function PromoGrande() {
  const promo = useSyncExternalStore(suscribirAnuncios, promoGrandeActual, () => null);
  const cerrar = useRef<HTMLButtonElement>(null);
  // Aparece justo después de tocar "Armar equipos": el botón del anuncio no responde el primer medio segundo (doble toque).
  const [armado, setArmado] = useState(false);
  useEffect(() => {
    setArmado(false);
    if (!promo) return;
    const t = setTimeout(() => setArmado(true), 500);
    cerrar.current?.focus();
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && cerrarPromoGrande();
    window.addEventListener('keydown', tecla);
    // En Android, el botón atrás cierra el anuncio (si no, navegaría por debajo del cartel).
    // Con el cartel cerrado no hay listener y atrás vuelve a funcionar como siempre.
    let quitarAtras: (() => void) | null = null;
    let desmontado = false;
    if (Capacitor.isNativePlatform()) {
      void import('@capacitor/app')
        .then(({ App }) => App.addListener('backButton', () => cerrarPromoGrande()))
        .then((h) => {
          if (desmontado) void h.remove();
          else quitarAtras = () => void h.remove();
        })
        .catch(() => undefined);
    }
    return () => {
      desmontado = true;
      clearTimeout(t);
      window.removeEventListener('keydown', tecla);
      quitarAtras?.();
    };
  }, [promo]);
  if (!promo) return null;
  const url = linkPromo(promo, APP_ACTUAL);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-nombre"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/80 p-5 pt-[max(1.25rem,env(safe-area-inset-top))]"
    >
      <button
        ref={cerrar}
        onClick={cerrarPromoGrande}
        className="self-end rounded-full bg-white px-5 py-3 text-lg font-bold text-slate-900 shadow-lg active:scale-95"
      >
        ✕ Cerrar
      </button>
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl bg-slate-900 bg-cover bg-center px-5 py-8 text-white shadow-2xl"
        style={{ backgroundImage: fondoPromo(promo, 0.35) }}
      >
        <span className="absolute left-4 top-4 rounded-full bg-black/80 px-3 py-1 text-sm">Nuestras apps</span>
        {/* Como la maqueta: ícono suelto (sin fondo ni círculo) a la izquierda y el texto alineado a su lado. */}
        <div className="mt-10 flex items-center gap-4">
          <img src={promo.marca} alt="" width={80} height={80} className="h-20 w-20 shrink-0 object-contain drop-shadow" />
          <div className="min-w-0 text-left">
            <p className="flex flex-wrap items-center gap-2">
              <span id="promo-nombre" className="text-3xl font-bold leading-tight drop-shadow">{promo.nombre}</span>
              {promo.gratis && <Gratis className="bg-emerald-100 text-sm text-emerald-800" />}
            </p>
            <p className="mt-1 text-lg leading-snug drop-shadow">{promo.textoGrande}</p>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (!armado) {
                  e.preventDefault();
                  return;
                }
                abrir(e, url);
                cerrarPromoGrande();
              }}
              className="mt-4 inline-block rounded-full bg-amber-400 px-8 py-3 text-xl font-bold text-[#1e3a5f] active:scale-95"
            >
              {promo.accion}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
