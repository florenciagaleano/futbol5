# Fulpago (repo `futbol5`)

Armar 2 equipos al azar para el partido, compartirlos por WhatsApp y dividir lo que sale la cancha.
App Android: Next.js estático (`output: 'export'`) + TypeScript + Tailwind + Vitest, empaquetada con Capacitor + AdMob.
**Sin backend**: todo se guarda en el teléfono (`localStorage`). Decisiones: `taller/brain/decisiones/0003` y `taller/brain/pendientes/futbol5.md` (F5-01/F5-02).

## Antes de empezar
Leé el estado de las apps (sitios publicados, Netlify, Google Play, firma y qué falta). Puede que lo que vas a proponer ya exista:
```bash
gh api repos/florenciagaleano/taller/contents/brain/apps.md -H "Accept: application/vnd.github.raw"
```
Si cambiás algo de eso, actualizá `brain/apps.md` en `taller`.

**Second brain (`../taller`):** al empezar, `git -C ../taller pull --ff-only`. Al terminar, anotá en `../taller/brain/` lo decidido y lo pendiente, y hacé commit, `git pull --rebase` y push en `taller` (ahí sí se puede pushear a `main`; en este repo, nunca). Si `../taller` no existe, clonalo como carpeta hermana.

## Comandos
- `npm run dev` · `npm test` · `npm run typecheck` · `npm run build` (genera `out/`)
- `npm run check:tests` (rechaza `.skip/.only/.todo`) · `node --test .claude/hooks/guard.test.mjs`

## Dónde está cada cosa
- `src/lib/equipos/` — sorteo de los dos equipos (puro, con tests); sin nivel ni arqueros por decisión de Flor (18/12).
- `src/lib/cancha/` — reparto de la cancha en centavos enteros (adaptado de Garpa Amigo `src/lib/calc/`).
- `src/lib/` — guardado local, textos para WhatsApp y anuncios. `anuncios-config.ts`: reglas puras (IDs, frecuencia del grande, `elegirFuente`). `promos.ts`: anuncios propios ("Nuestras apps"; una app nunca se promociona a sí misma).
- Sin IDs reales de AdMob se muestran solo los anuncios propios; con IDs reales, AdMob primero y el propio de respaldo. Chico: lista de jugadores. Grande: después de armar los equipos (cada 3 usos, como mucho uno cada 10 min).
- `src/app/` — pantallas (mobile-first, español rioplatense).

## Reglas
- **Nunca** commit ni push a `main`, nunca mergear PRs, nunca publicar. Todo va por rama + PR que aprueba Flor.
- Plata: siempre enteros en centavos. Nunca `number` con decimales.
- Test primero para toda lógica en `src/lib/`. CI: typecheck, tests, audit, build, sin tests salteados.
- AdMob: **solo IDs de prueba de Google** en el repo. Los IDs reales los carga Flor (ver pendientes), nunca se commitean.
- Nada de keystores, `.env`, `key.properties` ni `google-services.json` en el repo.
- Si cambia qué datos se guardan o se envían (anuncios incluidos), actualizar `/privacidad` y anotarlo en pendientes.
- `.claude/` se sincroniza desde `taller` (`npm run sync -- ../futbol5`); no se edita a mano acá.
- Español rioplatense en la app, commits y PRs.

## Android
- `android/` no está en el repo: lo genera el workflow `Android` (`npx cap add android` + `node scripts/android-config.ts`) y sube el APK de prueba y el .aab como artifact.
- Capacitor 9 pide Node 24, JDK 21 y SDK 37 para compilar local: en esta compu no están, por eso se compila en GitHub Actions.
- IDs reales de AdMob y firma: solo como secrets del repo (`ADMOB_APP_ID`, `ADMOB_BANNER_ID`, `ADMOB_INTERSTITIAL_ID`, `ANDROID_UPLOAD_*`). Ver `taller/brain/futbol5/publicar.md`.
