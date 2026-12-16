// Login con Google y Apple.
//
// Los dos SDK se cargan bajo demanda, no en el arranque: son scripts de
// terceros y meterlos en el head hace más lenta la carga de toda la app para
// una función que la mayoría no usa en cada visita.
//
// Ambos terminan en el mismo sitio: un id_token que el backend verifica contra
// las llaves públicas del proveedor. El frontend nunca decide quién eres.
//
// GOOGLE EN LA WEB va por FLUJO DE CÓDIGO en popup, no por One Tap.
// One Tap (`google.accounts.id.prompt`) se saltaba sin decir por qué — devolvía
// un "skipped moment" con `unknown_reason` y el botón se quedaba mudo — y
// además Google está migrando ese prompt a FedCM: el propio SDK avisa en
// consola que `isNotDisplayed()`/`isSkippedMoment()`, justo de lo que dependía
// este código, dejarán de funcionar. El flujo de código no depende de One Tap,
// ni de FedCM, ni de cookies de terceros, y reusa el canje del backend que ya
// existía para la app.
//
// DENTRO DE LA APP NATIVA hay dos caminos distintos, y no por gusto:
//
//   Apple → hoja nativa del sistema. Devuelve el id_token en el momento y sigue
//           por `exchange`, igual que la web. El `aud` es el Bundle ID.
//
//   Google → navegador del sistema (SFSafariViewController / Custom Tabs).
//           Google BLOQUEA su OAuth en webviews embebidos, así que el SDK web
//           de arriba fallaría con "disallowed_useragent". Es el mismo flujo de
//           código que la web, pero armado a mano y con redirect: el popup no
//           existe fuera del navegador. No devuelve sesión de inmediato: la app
//           se sale al navegador y vuelve por un enlace profundo.
//
// GOOGLE_CLIENT_ID y APPLE_CLIENT_IDS del backend son LISTAS. Apple necesita
// que se le sume el Bundle ID `MARCA.appId`, porque el token nativo llega
// con ese `aud`; Google no, porque la app usa la misma audiencia que la web.
import { SocialLogin } from '@capgo/capacitor-social-login'

type Provider = 'google' | 'apple'

const SDKS: Record<Provider, string> = {
  google: 'https://accounts.google.com/gsi/client',
  apple: 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/es_ES/appleid.auth.js',
}

// Un script cargado dos veces vuelve a registrar globales y rompe el SDK de
// Google, así que se memoriza la promesa, no el resultado.
const loaders: Partial<Record<Provider, Promise<void>>> = {}

function loadSdk(provider: Provider): Promise<void> {
  if (loaders[provider]) return loaders[provider]!

  loaders[provider] = new Promise<void>((resolve, reject) => {
    const src = SDKS[provider]
    const existing = document.querySelector(`script[src="${src}"]`)
    if (existing) { resolve(); return }

    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      // Si el SDK no carga, hay que poder reintentar: dejar la promesa
      // rechazada en caché condenaría el botón por el resto de la sesión.
      delete loaders[provider]
      reject(new Error('No pudimos cargar el inicio de sesión. Revisa tu conexión.'))
    }
    document.head.appendChild(script)
  })

  return loaders[provider]!
}

// El cliente de código de Google se construye UNA vez y se reusa. No es una
// optimización: `requestCode()` abre un popup, y el navegador solo lo permite
// si sale del clic sin ningún `await` de por medio. Construirlo dentro del
// manejador obligaría a esperar al SDK y el popup quedaría bloqueado.
//
// El callback del SDK es único y global, así que el resultado se enruta a la
// llamada en curso a través de `pendingCode`.
let googleCodeClient: any = null
let pendingCode: { resolve: (code: string) => void; reject: (e: Error) => void } | null = null

function settleCode(fn: 'resolve' | 'reject', value: any) {
  const p = pendingCode
  pendingCode = null
  if (!p) return
  fn === 'resolve' ? p.resolve(value) : p.reject(value)
}

function ensureGoogleCodeClient(clientId: string) {
  if (googleCodeClient) return googleCodeClient

  const google = (window as any).google
  if (!google?.accounts?.oauth2) return null

  googleCodeClient = google.accounts.oauth2.initCodeClient({
    client_id: clientId,
    // `openid` es lo que hace que el canje devuelva un id_token; sin él Google
    // solo daría un access_token, y este login se sostiene sobre el token
    // firmado que el backend verifica.
    scope: 'openid email profile',
    ux_mode: 'popup',
    // Sin esto, quien ya tiene sesión de Google entra directo con esa cuenta
    // sin poder elegir otra.
    select_account: true,
    callback: (res: any) => {
      if (res?.code) settleCode('resolve', res.code)
      else settleCode('reject', new Error(res?.error_description || 'No recibimos respuesta de Google'))
    },
    // Errores que no son de OAuth: el popup no abrió (bloqueador) o el usuario
    // lo cerró antes de elegir cuenta.
    error_callback: (err: any) => {
      if (err?.type === 'popup_closed') settleCode('reject', new Error('cancelado'))
      else settleCode('reject', new Error('Tu navegador bloqueó la ventana de Google. Permite las ventanas emergentes de este sitio.'))
    },
  })

  return googleCodeClient
}

export function useSocialAuth() {
  const config = useRuntimeConfig()
  const api = useApi()
  const authStore = useAuthStore()

  const googleClientId = computed(() => String(config.public.googleClientId || ''))
  const appleClientId = computed(() => String(config.public.appleClientId || ''))
  const googleRedirectUrl = computed(() => String(config.public.googleRedirectUrl || ''))

  // Sin credenciales configuradas el botón no se dibuja. Un botón de "Google"
  // que suelta un error de configuración es peor que no ofrecerlo.
  //
  // Web y app usan EL MISMO client id (el de tipo Web): en la app, quien pide
  // el token es una página de Google abierta en el navegador del sistema, no el
  // binario, así que Google la identifica por el redirect_uri y no por el
  // Bundle ID. Apple no necesita client id en nativo porque ahí sí es el
  // sistema quien firma, con el Bundle ID.
  const googleEnabled = computed(() =>
    isNativeApp()
      ? !!(googleClientId.value && googleRedirectUrl.value)
      : !!googleClientId.value,
  )
  const appleEnabled = computed(() => (isNativeApp() ? true : !!appleClientId.value))

  // La inicialización del plugin nativo es una sola vez por arranque de app.
  let nativeReady: Promise<void> | null = null
  function initNative() {
    if (!nativeReady) {
      // Solo Apple. Google en nativo va por el navegador del sistema y no toca
      // este plugin — ver signInWithGoogleNative.
      nativeReady = SocialLogin.initialize({
        // En iOS el login de Apple es nativo y no redirige a ningún lado; la
        // cadena vacía es lo que el plugin espera para no armar un redirect.
        apple: { clientId: appleClientId.value || undefined, redirectUrl: '' },
      }).catch((e) => {
        // Que falle la init no debe dejar la promesa cacheada: sin esto, un
        // arranque con mala red condenaba el botón por el resto de la sesión.
        nativeReady = null
        throw e
      })
    }
    return nativeReady
  }

  // El plugin reporta la cancelación del usuario como error. Es la misma
  // convención que ya usa el camino web: 'cancelado' no se pinta en rojo.
  function isCancellation(e: any): boolean {
    const msg = String(e?.message || e?.code || e || '').toLowerCase()
    return msg.includes('cancel') || msg.includes('1001') || msg.includes('12501')
  }

  // Solo Apple llega aquí: Google en nativo no usa el plugin.
  async function signInNative(provider: Provider): Promise<any> {
    await initNative()
    let res: any
    try {
      res = await SocialLogin.login({ provider, options: { scopes: ['email', 'profile'] } } as any)
    } catch (e: any) {
      if (isCancellation(e)) throw new Error('cancelado')
      throw new Error('No pudimos completar el inicio con Apple')
    }

    const idToken = res?.result?.idToken
    if (!idToken) throw new Error('No recibimos un token válido')

    // Mismo cuidado que en el camino web: Apple entrega el nombre UNA sola vez,
    // en la primera autorización y fuera del token. Si no se manda ahora, la
    // cuenta se queda para siempre con el nombre derivado del correo.
    const p = res?.result?.profile
    const name = [p?.givenName, p?.familyName].filter(Boolean).join(' ') || undefined

    return exchange(provider, idToken, name)
  }

  // Google dentro de la app: navegador del sistema, no hoja nativa.
  //
  // La hoja nativa exigiría un OAuth Client de tipo iOS aparte, atado al Bundle
  // ID. Esto reusa el client id WEB que ya existe, a cambio de un rebote: se
  // abre SFSafariViewController (Custom Tabs en Android) sobre la pantalla de
  // Google, Google regresa a `googleRedirectUrl`, y esa página salta al esquema
  // MARCA.appId:// para cerrar el navegador y devolver el control aquí.
  //
  // No devuelve sesión: termina cuando el sistema abre la app con el código, y
  // el canje ocurre en pages/oauth/callback.vue. Por eso la promesa se resuelve
  // sin `is_new_user` — quien la llama no debe navegar después.
  async function signInWithGoogleNative(): Promise<void> {
    if (!googleClientId.value || !googleRedirectUrl.value) {
      throw new Error('Google no está configurado en esta versión')
    }

    const params = new URLSearchParams({
      client_id:     googleClientId.value,
      redirect_uri:  googleRedirectUrl.value,
      response_type: 'code',
      scope:         'openid email profile',
      // Sin esto, quien ya tiene sesión de Google en el teléfono entra directo
      // con esa cuenta sin poder elegir otra.
      prompt:        'select_account',
      // Lo lee la página de rebote para saber que viene de la app y no del
      // navegador de escritorio.
      state:         'google-mobile',
    })

    const { Browser } = await import('@capacitor/browser')
    await Browser.open({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params}` })
  }

  // Google en la web: popup con flujo de código.
  //
  // Devuelve un `code`, no un id_token, así que termina en el MISMO canje del
  // backend que usa la app. El popup lo abre el SDK; para que el navegador no
  // lo bloquee, el cliente ya viene precargado (ver `preloadGoogle`) y
  // `requestCode()` se llama sin esperar nada antes.
  async function signInWithGoogle(): Promise<any> {
    if (isNativeApp()) return signInWithGoogleNative()

    await loadSdk('google')
    const client = ensureGoogleCodeClient(googleClientId.value)
    if (!client) throw new Error('Google no está disponible ahora mismo')

    // Un flujo a la vez: si quedó uno colgado (popup abandonado sin cerrar),
    // se descarta para que el nuevo no herede su promesa.
    settleCode('reject', new Error('cancelado'))

    const code = await new Promise<string>((resolve, reject) => {
      pendingCode = { resolve, reject }
      try {
        client.requestCode()
      } catch (e: any) {
        settleCode('reject', new Error(e?.message || 'No pudimos abrir el inicio con Google'))
      }
    })

    // En popup, Google exige que el canje declare como redirect_uri el ORIGEN
    // de la página que abrió el flujo — no la página de callback, que aquí ni
    // siquiera se visita.
    return exchangeGoogleCode(code, window.location.origin)
  }

  async function signInWithApple(): Promise<any> {
    if (isNativeApp()) return signInNative('apple')

    await loadSdk('apple')
    const AppleID = (window as any).AppleID
    if (!AppleID?.auth) throw new Error('Apple no está disponible ahora mismo')

    AppleID.auth.init({
      clientId: appleClientId.value,
      scope: 'name email',
      redirectURI: `${window.location.origin}/login`,
      usePopup: true,
    })

    let response: any
    try {
      response = await AppleID.auth.signIn()
    } catch (e: any) {
      // Apple reporta el cierre del popup como error; no es un fallo que
      // merezca mensaje rojo.
      if (e?.error === 'popup_closed_by_user' || e?.error === 'user_cancelled_authorize') {
        throw new Error('cancelado')
      }
      throw new Error('No pudimos completar el inicio con Apple')
    }

    const idToken = response?.authorization?.id_token
    if (!idToken) throw new Error('Apple no devolvió un token válido')

    // OJO: Apple manda el nombre UNA SOLA VEZ, en la primera autorización, y
    // fuera del token. Si no se manda al backend ahora, no se vuelve a obtener
    // nunca y la cuenta queda con el nombre derivado del correo.
    const u = response?.user
    const name = [u?.name?.firstName, u?.name?.lastName].filter(Boolean).join(' ') || undefined

    return exchange('apple', idToken, name)
  }

  // Canje del código que Google devolvió al navegador. El secreto vive en el
  // backend — aquí solo viaja un código de un solo uso.
  //
  // Timeout largo a propósito. Esta llamada rebota contra Google, y con el
  // backend frío se midieron 21 s contra los 15 del tope normal. Rendirse antes
  // de tiempo aquí es caro de verdad: el código es de un solo uso, así que
  // reintentar no sirve y el usuario tendría que rehacer todo el login.
  // `redirectUri` tiene que ser EXACTAMENTE el que se usó al pedir el código, o
  // Google contesta invalid_grant: la página de callback cuando el flujo vino
  // por redirect (la app), el origen de la página cuando vino por popup (web).
  async function exchangeGoogleCode(code: string, redirectUri = googleRedirectUrl.value) {
    const res = await api.post<{
      data: any
      session_token: string
      is_new_user: boolean
    }>('/api/v1/auth/oauth/google/code',
       { code, redirect_uri: redirectUri },
       { timeout: 45_000 })

    await authStore.setSession(res.session_token, res.data)
    return res
  }

  async function exchange(provider: Provider, idToken: string, name?: string) {
    const res = await api.post<{
      data: any
      session_token: string
      is_new_user: boolean
    }>(`/api/v1/auth/oauth/${provider}`, { id_token: idToken, name })

    await authStore.setSession(res.session_token, res.data)
    return res
  }

  // El SDK de Google se adelanta en cuanto alguien monta este composable —o
  // sea, al entrar a /login o /registro, no al arrancar la app. Es lo que
  // permite que `requestCode()` corra dentro del clic: si el script llegara
  // después, el popup nacería fuera del gesto del usuario y el navegador lo
  // bloquearía. Que falle no importa aquí; el clic lo reintenta y ahí sí avisa.
  if (import.meta.client && !isNativeApp() && googleClientId.value) {
    loadSdk('google')
      .then(() => ensureGoogleCodeClient(googleClientId.value))
      .catch(() => {})
  }

  return {
    googleEnabled,
    appleEnabled,
    signInWithGoogle,
    signInWithApple,
    exchangeGoogleCode,
  }
}
