import type { CapacitorConfig } from '@capacitor/cli'
import { MARCA } from './utils/marca'

// Empaquetado nativo de la MISMA app web. No hay código aparte para móvil:
// `nuxt generate` deja el sitio estático en `.output/public` y Capacitor lo
// mete dentro del binario. Por eso `ssr: false` en nuxt.config no es negociable.
//
// OJO con la URL de la API: se hornea en tiempo de build (NUXT_PUBLIC_API_BASE).
// Dentro del teléfono `localhost` es el teléfono, no tu Mac — usa los scripts
// `build:mobile` / `build:mobile:local` de package.json, nunca `yarn generate`
// a secas para un build que vaya a un dispositivo.
const config: CapacitorConfig = {
  // El appId es PERMANENTE una vez publicado en App Store / Play. Cambiarlo
  // después obliga a publicar una app nueva y perder las instalaciones.
  appId: MARCA.appId,
  appName: MARCA.appName,
  webDir: '.output/public',

  server: {
    // https en Android (en vez del esquema por defecto) para que el origen sea
    // `https://localhost`: sin esto el webview trata la app como origen
    // inseguro y se caen localStorage y las llamadas a la API.
    androidScheme: 'https',
  },

  ios: {
    // La app dibuja su propio safe area (viewport-fit=cover + env(safe-area-*)).
    contentInset: 'never',
  },

  plugins: {
    PushNotifications: {
      // Mostrar la notificación aunque la app esté abierta. El caso de uso es
      // "llegó una visita a la caseta": enterarte tarde no sirve de nada.
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    SplashScreen: {
      // Mismo color que el `theme-color` y que el fondo oscuro de la app, para
      // que no haya un flashazo blanco entre el splash y el primer render.
      backgroundColor: '#1C1416',
      launchAutoHide: false, // la oculta la app cuando ya montó — ver plugins/capacitor.client.ts
      androidSpinnerStyle: 'small',
      iosSpinnerStyle: 'small',
      spinnerColor: '#E9B8C2',
    },
  },
}

export default config
