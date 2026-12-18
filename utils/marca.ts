/*
 * Datos de marca en un solo lugar (Nuxt los auto-importa en páginas y
 * componentes). EJEMPLO: nombre, ids y dominios son provisionales hasta que
 * el cliente mande los suyos. Mismo nombre que control-acceso-web.
 *
 * OJO con appId: es PERMANENTE una vez publicada la app en App Store / Play.
 * Definirlo con el cliente antes de generar ios/ y android/ (`npx cap add`).
 */
export const MARCA = {
  nombre: 'Vaivén', // EJEMPLO
  appName: 'Vaivén', // EJEMPLO
  appId: 'com.zensavvy.controlacceso', // EJEMPLO: bundle id / package name
  app: 'https://app.example.com', // EJEMPLO: dominio de esta app web
  admin: 'https://admin.example.com', // EJEMPLO: portal de administración
  appStoreUrl: '', // vacío hasta publicar en App Store
  playStoreUrl: '', // vacío hasta publicar en Google Play
  colorTema: '#1C1416',
  acento: '#7A1E3A',
}
