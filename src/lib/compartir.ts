/** Textos listos para mandar por WhatsApp. Sin niveles: nadie quiere leer que es "nivel 1". */
import type { ResultadoCancha } from './cancha/cancha';
import { formatPesos, type Cents } from './cancha/plata';
import type { Armado, Jugador } from './equipos/equipos';

const linea = (j: Jugador) => `• ${j.nombre}${j.arquero ? ' 🧤' : ''}`;

export function textoEquipos(armado: Armado): string {
  const partes = [
    '⚽ *Equipos de hoy*',
    '',
    '🟠 *Equipo 1*',
    ...armado.a.map(linea),
    '',
    '⚪ *Equipo 2*',
    ...armado.b.map(linea),
  ];
  if (armado.afuera.length) {
    partes.push('', `⏳ Espera: ${armado.afuera.map((j) => j.nombre).join(', ')}`);
  }
  return partes.join('\n');
}

export function textoCobro(totalCents: Cents, r: ResultadoCancha, nombres: Map<string, string>): string {
  const nombre = (id: string) => nombres.get(id) ?? '¿?';
  const montos = [...new Set(r.partes.map((p) => p.cents))].sort((x, y) => x - y);
  const cadaUno = montos.map(formatPesos).join(' o ');
  const partes = [`💸 *Cancha: ${formatPesos(totalCents)}* → ${cadaUno} cada uno`];

  const pendientes = r.deudas.filter((d) => !d.saldada);
  const pagaron = r.deudas.filter((d) => d.saldada);
  if (pendientes.length === 0) {
    partes.push('', '✅ Ya pagaron todos. ¡Gracias!');
  } else {
    partes.push('', 'Falta pagar:', ...pendientes.map((d) => `• ${nombre(d.deId)} → ${nombre(d.aId)}: ${formatPesos(d.cents)}`));
    if (pagaron.length) partes.push('', `✅ ${[...new Set(pagaron.map((d) => nombre(d.deId)))].join(', ')}`);
  }
  return partes.join('\n');
}

export function linkWhatsApp(texto: string): string {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}
