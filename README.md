<p align="center">
  <img src="docs/portada.png" alt="Fulpago" width="720">
</p>

<h1 align="center">Fulpago</h1>

<p align="center">Armá los equipos para el partido y dividí la cancha sin vueltas.</p>

<p align="center">
  <a href="https://github.com/florenciagaleano/futbol5/actions/workflows/ci.yml"><img src="https://github.com/florenciagaleano/futbol5/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="https://github.com/florenciagaleano/futbol5/actions/workflows/android.yml"><img src="https://github.com/florenciagaleano/futbol5/actions/workflows/android.yml/badge.svg?branch=main" alt="Android"></a>
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs" alt="Next.js 16">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5">
  <img src="https://img.shields.io/badge/Capacitor-9-119EFF?logo=capacitor&logoColor=white" alt="Capacitor 9">
</p>

<p align="center">
  <a href="https://github.com/florenciagaleano/futbol5/releases/latest"><b>📲 Descargar el APK para Android</b></a><br>
  <sub>Próximamente en Google Play</sub>
</p>

> **In English:** an offline Android app for casual football matches. It draws two random teams, splits the pitch fee and tracks who still has to pay. Built with Next.js, TypeScript and Capacitor, with unit-tested logic and no backend.

## Capturas

| Quiénes juegan | Equipos | La cancha | El cobro |
|:---:|:---:|:---:|:---:|
| <img src="docs/capturas/1-partido.png" alt="Lista de jugadores para marcar quiénes juegan" width="190"> | <img src="docs/capturas/2-equipos.png" alt="Dos equipos sorteados, con botones para re-sortear y compartir" width="190"> | <img src="docs/capturas/3-cancha.png" alt="Total de la cancha, quién la pagó y quiénes ponen" width="190"> | <img src="docs/capturas/4-cobro.png" alt="Lista de quién pagó y quién falta, con botón para mandar por WhatsApp" width="190"> |

## Qué hace

**Equipos**
- Marcás quiénes juegan y la app sortea dos equipos.
- Si son impares, elegís: un equipo juega con uno más o alguien espera afuera.
- Si no te convence, volvés a sortear y nunca sale el mismo armado dos veces seguidas.
- Compartís los equipos por WhatsApp.

**La cancha**
- Cargás cuánto salió y quién la pagó, y la app calcula cuánto pone cada uno.
- Vas marcando quién ya pagó y ves cuánto falta cobrar.
- Mandás el cobro al grupo por WhatsApp.

Los jugadores y el último partido quedan guardados en el teléfono. No hay que registrarse.

## Instalar el APK

1. Entrá a [la última versión](https://github.com/florenciagaleano/futbol5/releases/latest) desde un teléfono Android y bajá el archivo `.apk`.
2. Abrilo y, si Android lo pide, permití instalar apps de esa fuente.

Es una versión de prueba. Cuando la app esté en Google Play, puede que tengas que desinstalar esta antes de instalar la de la tienda.

## Cómo está hecha

- **La plata, siempre en centavos enteros.** [`cancha.ts`](src/lib/cancha/cancha.ts) no usa decimales, así las partes suman siempre el total. Lo que sobra del redondeo va primero a quien pagó la cancha, para no cobrarle de más a nadie.
- **Un pago marcado vale por ese monto.** Si después cambia el total o se baja alguien, esa deuda vuelve a figurar como pendiente.
- **Sorteo fácil de testear.** [`equipos.ts`](src/lib/equipos/equipos.ts) es una función pura que recibe el generador de números al azar, y así los tests pueden repetir un mismo sorteo.
- **Sin backend.** Todo se guarda en el dispositivo. [`almacen.ts`](src/lib/almacen.ts) valida lo que lee y descarta lo que está roto.
- **Compilación automática.** GitHub Actions corre tipos, tests, auditoría de dependencias y build. Otro workflow genera el APK de prueba y el `.aab` para Google Play.

**Stack:** Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Capacitor 9 · Vitest · GitHub Actions

## Correr en local

Necesitás Node.js 24, la misma versión que usa el workflow de Android.

```bash
git clone https://github.com/florenciagaleano/futbol5.git
cd futbol5
npm ci
npm run dev        # http://localhost:3000
```

| Comando | Qué hace |
|---|---|
| `npm test` | Corre los tests |
| `npm run typecheck` | Revisa los tipos |
| `npm run build` | Genera la app estática en `out/` |

La carpeta `android/` no está en el repo: la genera el workflow [`android.yml`](.github/workflows/android.yml). El repo se llama `futbol5` porque fue el nombre de trabajo.

## Mis otras apps

- [**Garpa Amigo**](https://github.com/florenciagaleano/garpa-amigo): dividí los gastos de un viaje, una salida o la casa. [Probala en la web](https://garpa-amigo.netlify.app).
- [**Anotador**](https://github.com/florenciagaleano/anotador): los puntos del Truco y la Generala. [Probalo en la web](https://anotador-truco-generala.netlify.app).

---

Hecho por [Flor Galeano](https://github.com/florenciagaleano). Todos los derechos reservados.
