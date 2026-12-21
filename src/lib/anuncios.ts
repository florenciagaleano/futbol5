'use client';
// Anuncios. Dos lugares: chico (lugar del banner, solo en la lista de jugadores) y grande (después de armar
// los equipos, con la frecuencia de anuncios-config.ts). En cada lugar elegirFuente decide:
//  - sin IDs reales de AdMob → anuncio propio ("Nuestras apps", promos.ts); ni se carga el SDK;
//  - con IDs reales → AdMob primero (con consentimiento UMP) y el propio de respaldo si no hay anuncio.
import { Capacitor } from '@capacitor/core';

import { elegirFuente, idsAnuncios, leerFrecuencia, registrarUso, type Fuente } from './anuncios-config';
import { APP_ACTUAL, elegirPromo, type Promo } from './promos';

const ids = idsAnuncios({
  banner: process.env.NEXT_PUBLIC_ADMOB_BANNER_ID,
  intersticial: process.env.NEXT_PUBLIC_ADMOB_INTERSTITIAL_ID,
});
const CLAVE_FRECUENCIA = 'f5:v1:anuncio-grande';

type AdMobModulo = typeof import('@capacitor-community/admob');
let modulo: Promise<AdMobModulo | null> | null = null;
let intersticialListo = false;
let opcionesPrivacidad = false;
/** Si la pantalla con banner sigue abierta. Evita que un banner pendiente aparezca en otra pantalla. */
let bannerPedido = false;
/**
 * 'pendiente' = con IDs reales, esperando a AdMob: el lugar queda reservado y VACÍO. Así el banner de AdMob nunca
 * aparece de golpe donde había un anuncio propio que se podía tocar (clics accidentales).
 */
export type EstadoBanner = Fuente | 'pendiente';
/** Estado al abrir la lista de jugadores: con IDs reales arranca vacío (también en el HTML estático), sin IDs reales, el propio. */
export function estadoBannerInicial(): EstadoBanner {
  return ids.prueba ? 'propio' : 'pendiente';
}
let fuenteBanner: EstadoBanner = estadoBannerInicial();
/** Si AdMob no responde en este tiempo, el lugar pasa al anuncio propio. */
const ESPERA_BANNER_MS = 10_000;
let promoGrande: Promo | null = null;
let vecesGrande = 0;
const avisos = new Set<() => void>();

function avisar() {
  avisos.forEach((f) => f());
}

/** Suscripción para los componentes (useSyncExternalStore). */
export function suscribirAnuncios(f: () => void): () => void {
  avisos.add(f);
  return () => avisos.delete(f);
}

function nativo(): boolean {
  return typeof window !== 'undefined' && Capacitor.isNativePlatform();
}

function setFuenteBanner(f: EstadoBanner) {
  if (fuenteBanner === f) return;
  fuenteBanner = f;
  if (f === 'propio') document.documentElement.style.setProperty('--alto-banner', '0px');
  avisar();
}

async function preparar(m: AdMobModulo) {
  try {
    await m.AdMob.prepareInterstitial({ adId: ids.intersticial, isTesting: ids.prueba });
    intersticialListo = true;
  } catch {
    intersticialListo = false;
  }
}

/** Pide consentimiento (si hace falta) e inicia el SDK. Solo con IDs reales y en Android. Se llama una sola vez. */
export function iniciarAnuncios(): Promise<AdMobModulo | null> {
  if (!nativo() || ids.prueba) return Promise.resolve(null);
  modulo ??= (async () => {
    try {
      const m = await import('@capacitor-community/admob');
      const { AdMob, AdmobConsentStatus, BannerAdPluginEvents, InterstitialAdPluginEvents } = m;
      let info = await AdMob.requestConsentInfo();
      if (info.status === AdmobConsentStatus.REQUIRED && info.isConsentFormAvailable) {
        info = await AdMob.showConsentForm();
      }
      opcionesPrivacidad = String(info.privacyOptionsRequirementStatus) === 'REQUIRED';
      avisar();
      if (!info.canRequestAds) return null;
      await AdMob.initialize();
      await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (t) => {
        document.documentElement.style.setProperty('--alto-banner', `${Math.ceil(t.height)}px`);
      });
      await AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
        if (!bannerPedido) return;
        if (fuenteBanner === 'pendiente') setFuenteBanner(elegirFuente({ idsReales: true, admobListo: true }));
        // Llegó tarde y ya se ve el propio: no lo dibujamos encima.
        else if (fuenteBanner === 'propio') void AdMob.removeBanner().catch(() => undefined);
      });
      await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => {
        setFuenteBanner(elegirFuente({ idsReales: true, admobListo: false }));
        void AdMob.removeBanner().catch(() => undefined);
      });
      await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => void preparar(m));
      await preparar(m);
      return m;
    } catch {
      return null; // Sin AdMob queda el anuncio propio.
    }
  })();
  return modulo;
}

/** Qué se ve en el lugar del banner: el de AdMob (dibujado encima del WebView), el propio o nada todavía. */
export function fuenteDelBanner(): EstadoBanner {
  return fuenteBanner;
}

export async function mostrarBanner(): Promise<void> {
  bannerPedido = true;
  if (nativo() && !ids.prueba) setFuenteBanner('pendiente');
  const m = await iniciarAnuncios();
  if (!bannerPedido) return;
  if (!m) {
    setFuenteBanner('propio');
    return;
  }
  try {
    await m.AdMob.showBanner({
      adId: ids.banner,
      isTesting: ids.prueba,
      adSize: m.BannerAdSize.ADAPTIVE_BANNER,
      position: m.BannerAdPosition.BOTTOM_CENTER,
    });
    // Si mientras cargaba la persona ya se fue de la lista de jugadores, lo sacamos.
    if (!bannerPedido) {
      await m.AdMob.removeBanner();
      return;
    }
    setTimeout(() => {
      if (bannerPedido && fuenteBanner === 'pendiente') {
        setFuenteBanner('propio');
        void m.AdMob.removeBanner().catch(() => undefined);
      }
    }, ESPERA_BANNER_MS);
  } catch {
    setFuenteBanner('propio');
  }
}

export async function ocultarBanner(): Promise<void> {
  bannerPedido = false;
  if (!modulo) return;
  const m = await modulo;
  try {
    await m?.AdMob.removeBanner();
  } catch {
    // nada
  }
  // Si mientras tanto la persona volvió a la lista de jugadores, no pisamos el estado del banner nuevo.
  if (bannerPedido) return;
  fuenteBanner = estadoBannerInicial();
  document.documentElement.style.setProperty('--alto-banner', '0px');
}

function contarUso(): boolean {
  try {
    const r = registrarUso(leerFrecuencia(localStorage.getItem(CLAVE_FRECUENCIA)), Date.now());
    localStorage.setItem(CLAVE_FRECUENCIA, JSON.stringify(r.frecuencia));
    return r.mostrar;
  } catch {
    return false; // Sin almacenamiento no mostramos nada: mejor de menos que de más.
  }
}

/**
 * Llamalo después de armar los equipos (no al re-sortear).
 * Cada 3 usos y como mucho uno cada 10 minutos muestra el anuncio grande.
 */
export async function alArmarEquipos(): Promise<void> {
  if (!contarUso()) return;
  const m = await iniciarAnuncios();
  if (elegirFuente({ idsReales: !ids.prueba, admobListo: !!m && intersticialListo }) === 'admob' && m) {
    try {
      intersticialListo = false;
      await m.AdMob.showInterstitial();
      return;
    } catch {
      void preparar(m); // y cae al propio
    }
  }
  promoGrande = elegirPromo(APP_ACTUAL, vecesGrande++);
  avisar();
}

/** El anuncio grande propio que hay que mostrar ahora, o null. */
export function promoGrandeActual(): Promo | null {
  return promoGrande;
}

export function cerrarPromoGrande(): void {
  promoGrande = null;
  avisar();
}

/** Abre el link afuera de la app: en Android con el navegador del sistema (Custom Tabs), en la web en otra pestaña. */
export async function abrirLink(url: string): Promise<void> {
  if (!url.startsWith('https://')) return;
  if (nativo()) {
    try {
      const { Browser } = await import('@capacitor/browser');
      await Browser.open({ url });
      return;
    } catch {
      // cae a window.open
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

/** Si la persona está en una región donde tiene que poder cambiar su consentimiento (UE/RU), true. */
export function hayOpcionesPrivacidad(): boolean {
  return opcionesPrivacidad;
}

export async function abrirOpcionesPrivacidad(): Promise<void> {
  if (!nativo() || ids.prueba) return;
  try {
    // Aunque no se puedan pedir anuncios (canRequestAds false), el formulario tiene que abrir.
    const m = (await iniciarAnuncios()) ?? (await import('@capacitor-community/admob'));
    await m.AdMob.showPrivacyOptionsForm();
  } catch {
    // nada
  }
}
