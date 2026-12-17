// Anuncios propios ("Nuestras apps"): cada app promociona a las otras, nunca a sí misma.
// Especificación y recursos: taller/brain/promos/README.md. Sin SDK ni datos: solo un link.

export type AppId = 'anotador' | 'garpa-amigo' | 'futbol5';

/** Esta app. */
export const APP_ACTUAL: AppId = 'futbol5';

export interface Promo {
  /** App que se promociona. */
  app: AppId;
  nombre: string;
  /** Texto del anuncio chico (lugar del banner). */
  textoChico: string;
  /** Texto del anuncio grande. */
  textoGrande: string;
  /** Texto del botón, igual en los dos tamaños: "Abrir" mientras apunta a la web; "Instalar" cuando apunte a Play. */
  accion: 'Abrir' | 'Instalar';
  /** Muestra la etiqueta chica "Gratis" al lado del nombre. */
  gratis: boolean;
  /** Link sin UTM; los UTM los agrega linkPromo. Solo https. */
  url: string;
  /** Símbolo con fondo transparente (servido desde public/). */
  marca: string;
  /** Fondo del anuncio grande, ya difuminado (servido desde public/). null: fondo de color. */
  foto: string | null;
}

/** Solo apps que ya se pueden instalar o abrir. Anotador y Fútbol 5 esperan ícono y foto (AN-02, F5-04). */
export const PROMOS: readonly Promo[] = [
  {
    app: 'garpa-amigo',
    nombre: 'Garpa Amigo',
    textoChico: 'Dividí gastos con amigos, sin cuentas raras',
    textoGrande: 'Dividí los gastos del viaje sin peleas',
    accion: 'Abrir',
    gratis: true,
    // Cuando esté en Play: https://play.google.com/store/apps/details?id=com.garpaamigo.app&referrer=...
    url: 'https://garpa-amigo.netlify.app/',
    marca: '/promos/garpa-amigo-marca.webp',
    // La foto (taller/brain/promos/garpa-amigo-foto.webp) entra cuando Flor cierre GA-15 (permiso de las amigas).
    foto: null,
  },
];

export function promosPara(app: AppId, catalogo: readonly Promo[] = PROMOS): Promo[] {
  return catalogo.filter((p) => p.app !== app);
}

/** Elige una promo de otra app, rotando según `indice`. null si no hay ninguna. */
export function elegirPromo(app: AppId, indice: number, catalogo: readonly Promo[] = PROMOS): Promo | null {
  const lista = promosPara(app, catalogo);
  if (lista.length === 0) return null;
  const i = Number.isFinite(indice) ? Math.abs(Math.trunc(indice)) % lista.length : 0;
  return lista[i] ?? null;
}

/** Link con UTM para saber desde qué app llegó la gente. */
export function linkPromo(p: Promo, origen: AppId): string {
  const u = new URL(p.url);
  if (u.protocol !== 'https:') throw new Error(`La promo de ${p.app} tiene que usar https`);
  u.searchParams.set('utm_source', origen);
  u.searchParams.set('utm_medium', 'promo');
  return u.toString();
}
