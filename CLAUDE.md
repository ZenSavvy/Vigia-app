# CLAUDE.md: control-acceso-app

App del residente de control de acceso para fraccionamientos: Nuxt 3 SPA
(`ssr: false`) + Pinia + SCSS, empaquetable con Capacitor. Proyectos hermanos:
`../control-acceso-web` (landing) y `../control-acceso-admin` (portal admin).

## Estado

- **Marca provisional.** Nombre, ids, dominios y tiendas viven en
  `utils/marca.ts` (EJEMPLO). El cliente aún no define nombre ni colores.
- **Colores:** cobalto `#1d4eed` sobre azul noche `#0b1330`. Los colores de
  estado (éxito, peligro, advertencia) y los del logo de Google son aparte.
- **Sin backend propio todavía.** `apiBase` apunta a `http://localhost:3001`.
- **Sin `ios/` ni `android/`.** Se generan con `npx cap add ios|android` cuando el
  `appId` sea definitivo (es permanente una vez publicado).
- **Sin Firebase.** `utils/firebase.config.ts` y `public/firebase-messaging-sw.js`
  van vacíos; el push web se pinta como no disponible hasta llenarlos.
- Textos legales (`pages/privacidad.vue`, `pages/terminos.vue`): revisarlos con
  el cliente antes de publicar.

## Reglas

1. La URL de la API se hornea en el build; `scripts/check-mobile-build.mjs`
   aborta si es local. No quitar ese guard.
2. Builds móviles con Node 22.
3. `<style scoped lang="scss">` siempre con `lang`.
4. Diferencias por plataforma en runtime (`isNativeApp()`), no en el build.
5. Solo un 401 cierra sesión; 402 manda al muro de suscripción.

## Comandos

```bash
yarn install
yarn dev                     # puerto 4350, contra http://localhost:3001
NUXT_PUBLIC_API_BASE=https://api.cliente.com yarn build:mobile
```
