'use client';

import { Capacitor } from '@capacitor/core';
import { linkWhatsApp } from './compartir';

/**
 * Abre el menú de compartir del teléfono (elegís WhatsApp o el grupo que quieras).
 * - En la app (Android): el menú nativo de Capacitor.
 * - En el navegador: Web Share si existe; si no, WhatsApp con el texto cargado.
 * Devuelve true si se compartió (o se abrió WhatsApp) y false si la persona canceló.
 */
export async function compartirTexto(texto: string): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      const { Share } = await import('@capacitor/share');
      await Share.share({ text: texto, dialogTitle: 'Compartir' });
      return true;
    } catch {
      return false; // Canceló (el plugin rechaza al cerrar el menú sin elegir).
    }
  }
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ text: texto });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false;
      // Cualquier otro error: probamos con el link de WhatsApp.
    }
  }
  window.open(linkWhatsApp(texto), '_blank', 'noopener,noreferrer');
  return true;
}
