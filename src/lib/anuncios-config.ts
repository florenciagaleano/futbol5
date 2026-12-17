// Configuración pura de anuncios (sin SDK). Ver taller/brain/futbol5/publicar.md.

/** IDs de PRUEBA oficiales de Google: https://developers.google.com/admob/android/test-ads */
export const IDS_PRUEBA = {
  banner: 'ca-app-pub-3940256099942544/9214589741', // banner adaptable
  intersticial: 'ca-app-pub-3940256099942544/1033173712',
} as const;

/** Anuncio grande (después de armar los equipos): cada 3 usos y como mucho uno cada 10 minutos (Flor, 17/12; brain/promos). */
export const CADA_USOS = 3;
export const PAUSA_GRANDE_MS = 10 * 60 * 1000;

const ID_BLOQUE = /^ca-app-pub-\d{16}\/\d{10}$/;

export interface IdsAnuncios {
  banner: string;
  intersticial: string;
  /** true si se usan los IDs de prueba (y el SDK se inicia en modo prueba). */
  prueba: boolean;
}

/**
 * Los IDs reales NO están en el repo: llegan al compilar como
 * NEXT_PUBLIC_ADMOB_BANNER_ID y NEXT_PUBLIC_ADMOB_INTERSTITIAL_ID. Si falta alguno, todo queda en prueba.
 */
export function idsAnuncios(env: { banner?: string; intersticial?: string }): IdsAnuncios {
  const { banner, intersticial } = env;
  if (banner && intersticial && ID_BLOQUE.test(banner) && ID_BLOQUE.test(intersticial)) {
    return { banner, intersticial, prueba: false };
  }
  return { ...IDS_PRUEBA, prueba: true };
}

export type Fuente = 'admob' | 'propio';

/**
 * Qué anuncio va en cada lugar (banner chico o grande).
 * Sin IDs reales: siempre el propio ("Nuestras apps"), nunca los de prueba de AdMob.
 * Con IDs reales: AdMob primero; si no hay anuncio listo (sin relleno, sin consentimiento, error), el propio.
 */
export function elegirFuente({ idsReales, admobListo }: { idsReales: boolean; admobListo: boolean }): Fuente {
  return idsReales && admobListo ? 'admob' : 'propio';
}

/** Lo que se guarda en el teléfono para contar usos y espaciar el anuncio grande. */
export interface Frecuencia {
  /** Veces que se armaron equipos desde el último anuncio grande. */
  usos: number;
  /** Cuándo se mostró el último (ms), o null si nunca. */
  ultimo: number | null;
}

export const FRECUENCIA_INICIAL: Frecuencia = { usos: 0, ultimo: null };
const TOPE_USOS = 10_000;

/** Se llama después de armar los equipos. Dice si toca el anuncio grande y devuelve el nuevo estado. */
export function registrarUso(f: Frecuencia, ahora: number): { mostrar: boolean; frecuencia: Frecuencia } {
  const usos = Math.min(f.usos + 1, TOPE_USOS);
  // Si `ultimo` quedó en el futuro (el reloj estaba adelantado y se corrigió), no sirve como referencia:
  // cuenta como pausa cumplida, así no queda bloqueado. El "cada 3 usos" sigue limitando.
  const pasoLaPausa = f.ultimo === null || f.ultimo > ahora || ahora - f.ultimo >= PAUSA_GRANDE_MS;
  if (usos >= CADA_USOS && pasoLaPausa) {
    return { mostrar: true, frecuencia: { usos: 0, ultimo: ahora } };
  }
  return { mostrar: false, frecuencia: { usos, ultimo: f.ultimo } };
}

/** Lee lo guardado; cualquier cosa rara vuelve al estado inicial. */
export function leerFrecuencia(texto: string | null): Frecuencia {
  if (texto === null) return FRECUENCIA_INICIAL;
  try {
    const v: unknown = JSON.parse(texto);
    if (typeof v !== 'object' || v === null || Array.isArray(v)) return FRECUENCIA_INICIAL;
    const { usos, ultimo } = v as Record<string, unknown>;
    if (typeof usos !== 'number' || !Number.isInteger(usos) || usos < 0) return FRECUENCIA_INICIAL;
    if (ultimo !== null && (typeof ultimo !== 'number' || !Number.isFinite(ultimo))) return FRECUENCIA_INICIAL;
    return { usos: Math.min(usos, CADA_USOS), ultimo };
  } catch {
    return FRECUENCIA_INICIAL;
  }
}
