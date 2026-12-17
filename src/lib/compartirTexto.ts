'use client';

import { linkWhatsApp } from './compartir';

/**
 * Abre el menú de compartir del teléfono (elegís WhatsApp o el grupo que quieras).
 * Si no hay, abre WhatsApp con el texto cargado.
 * Devuelve true si se compartió (o se abrió WhatsApp) y false si la persona canceló.
 */
export async function compartirTexto(texto: string): Promise<boolean> {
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
