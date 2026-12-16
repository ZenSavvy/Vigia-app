// Arranque de la app NATIVA: barra de estado, splash y enlaces profundos.
// En el navegador no hace absolutamente nada — cada bloque está detrás de
// `isNativeApp()` y los plugins ni se importan de más.
import { App as CapApp } from '@capacitor/app'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'

export default defineNuxtPlugin(async () => {
  if (!isNativeApp()) return

  const router = useRouter()

  // La barra de estado sigue al tema, no al revés. Fijarla en un solo estilo
  // deja la hora y la batería ilegibles en el otro: en claro se veían blancas
  // sobre fondo claro. `Dark` en Capacitor significa "fondo oscuro, texto
  // claro" — es el estilo del FONDO, no el del texto.
  //
  // Va con watch porque el tema se hidrata en el plugin de theme, que corre
  // después de este; `immediate` cubre el estado inicial.
  const { isNight } = useTheme()
  watch(isNight, async (night) => {
    try {
      await StatusBar.setStyle({ style: night ? Style.Dark : Style.Light })
    } catch { /* no todas las versiones de Android lo soportan */ }
  }, { immediate: true })

  // ── Enlaces profundos ────────────────────────────────────────────────
  //
  // Una invitación llega por correo o WhatsApp como https://app.example.com/invitacion/<token>.
  // Con Universal Links (iOS) y App Links (Android) el sistema abre ESTA app en
  // vez del navegador, y aquí la ruta se traduce a una navegación interna.
  //
  // Se conserva la query: el flujo de invitación la usa para volver al destino
  // después del login (?next=...).
  function routeFromUrl(url: string) {
    try {
      const parsed = new URL(url)

      // Regreso del login con Google. Viene por esquema propio
      // (MARCA.appId://oauth/callback?code=…) porque es lo único que cierra
      // el navegador que abrimos encima; una URL https lo dejaría abierto.
      //
      // En un esquema propio el primer segmento cae en `host`, no en `pathname`:
      // 'MARCA.appId://oauth/callback' da host 'oauth' y pathname
      // '/callback'. Por eso la ruta se rearma con los dos.
      if (parsed.protocol.startsWith(MARCA.appId)) {
        const path = `/${parsed.host}${parsed.pathname}`
        if (path.startsWith('/oauth/callback')) {
          // El navegador se cierra aquí y no en la página de callback: esa
          // corre dentro del webview de la app, y para entonces el
          // SFSafariViewController ya tapó la pantalla.
          import('@capacitor/browser').then(({ Browser }) => Browser.close()).catch(() => {})
        }
        router.push(`${path}${parsed.search}`)
        return
      }

      const path = `${parsed.pathname}${parsed.search}`
      // Un enlace a la raíz no debe sacar al usuario de donde está.
      if (path && path !== '/') router.push(path)
    } catch {
      // URL malformada: no hay nada que enrutar, pero tampoco hay por qué
      // tirar la app.
    }
  }

  // Con la app YA abierta.
  CapApp.addListener('appUrlOpen', ({ url }) => routeFromUrl(url))

  // Con la app CERRADA. El evento de arriba se registra hasta que Nuxt corre
  // los plugins, o sea después de que el sistema ya abrió la app con la URL:
  // sin esto, tocar una invitación con la app cerrada la abría en el home y el
  // enlace se perdía.
  //
  // Va en `app:mounted` y no aquí mismo porque los plugins corren ANTES de que
  // el router haga su navegación inicial: un push en este punto lo pisaba esa
  // navegación y se acababa en la ruta por omisión. El síntoma era justo el que
  // esto pretendía arreglar — abrir en el home— y por eso pasó desapercibido.
  try {
    const launch = await CapApp.getLaunchUrl()
    if (launch?.url) {
      useNuxtApp().hook('app:mounted', () => routeFromUrl(launch.url))
    }
  } catch { /* no venía de un enlace */ }

  // El splash lo ocultamos nosotros (launchAutoHide: false en capacitor.config).
  // Si lo ocultara el sistema, se vería un parpadeo en blanco entre que el
  // splash se va y el webview pinta el primer frame.
  await SplashScreen.hide()
})
