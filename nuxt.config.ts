import { MARCA } from './utils/marca'

export default defineNuxtConfig({
  devtools: { enabled: true },

  ssr: false,

  modules: [
    '@pinia/nuxt',
  ],

  // Todo lo visual se empaqueta: dentro del webview de Capacitor no hay CDN
  // que valga. Un arranque sin red debe verse igual que uno con red — antes
  // las fuentes y Tailwind venían de internet y la app abría sin estilos.
  // Solo el subconjunto latino: los cirílicos y griegos pesaban de más en un
  // binario que se descarga de la tienda.
  css: [
    'material-symbols/outlined.css',
    // Manrope, tipografía de la app del residente
    '@fontsource/manrope/latin-300.css',
    '@fontsource/manrope/latin-400.css',
    '@fontsource/manrope/latin-500.css',
    '@fontsource/manrope/latin-600.css',
    '@fontsource/manrope/latin-700.css',
    '@fontsource/manrope/latin-800.css',
    '@fontsource/sora/latin-600.css',
    '@fontsource/sora/latin-700.css',
    '~/assets/style/main.scss',
  ],

  app: {
    head: {
      title: MARCA.appName,
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: `${MARCA.nombre}, control de accesos y seguridad` },
        { name: 'theme-color', content: MARCA.colorTema },
      ],
      link: [
        // Rutas absolutas: dentro del webview de Capacitor la app no siempre
        // se sirve desde la raíz que espera un enlace relativo.
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
      ],
    },
  },

  runtimeConfig: {
    public: {
      // EJEMPLO: backend local por omisión. En producción se hornea con
      // NUXT_PUBLIC_API_BASE (ver build:mobile y cloudbuild.yaml).
      apiBase: 'http://localhost:3001',
      // Login social. Vacíos = el botón no se dibuja, en vez de aparecer y
      // fallar. Se llenan con NUXT_PUBLIC_GOOGLE_CLIENT_ID y
      // NUXT_PUBLIC_APPLE_CLIENT_ID.
      //   google → OAuth Client ID (tipo Web) de Google Cloud Console
      //   apple  → Services ID de Apple Developer (NO el Bundle ID; ese es
      //            para la app nativa y va en el backend, en APPLE_CLIENT_IDS)
      googleClientId: '',
      appleClientId: '',
      // A dónde regresa Google con el código de autorización. Es una URL WEB
      // (no un esquema propio) porque Google ya no acepta esquemas custom como
      // redirect_uri, y porque tiene que estar dada de alta en el mismo OAuth
      // Client. En la app, esa página rebota a MARCA.appId:// para cerrar
      // el navegador y devolver el control — ver pages/oauth/callback.vue.
      // Se llena con NUXT_PUBLIC_GOOGLE_REDIRECT_URL.
      googleRedirectUrl: `${MARCA.app}/oauth/callback`,
      // Versión que se enseña en Perfil. Tiene que ser LA MISMA que la del
      // binario (versionName de Android / MARKETING_VERSION de iOS): quien
      // reporta un problema cita este número. check-mobile-build.mjs aborta el
      // build nativo si se desincronizan. En la app nativa se pregunta al
      // sistema y esto queda solo como respaldo — ver useAppVersion.
      appVersion: '1.0.1',
    },
  },

  // Las páginas legales tienen que existir como HTML propio en el build: las
  // tiendas abren la URL directo, sin pasar por el router del SPA, y el
  // servidor estático necesita un `privacidad/index.html` que entregar.
  nitro: {
    prerender: {
      routes: ['/privacidad', '/terminos'],
    },
  },

  compatibilityDate: '2025-04-22',
})
