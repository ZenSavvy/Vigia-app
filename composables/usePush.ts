// Punto único de entrada para las notificaciones push, con dos caminos.
//
// WEB: service worker + VAPID (useWebPush, sin cambios).
// NATIVO: @capacitor/push-notifications. Los service workers NO corren bajo el
// esquema `capacitor://` de iOS, así que el camino web simplemente no existe
// dentro de la app; hay que pedirle el token al sistema.
//
// La forma que devuelven ambos es la misma (status/refreshStatus/enable/
// autoRegister/disable) para que las pantallas no sepan en dónde están
// corriendo. El backend tampoco cambia: el token nativo se registra en el mismo
// POST /device-tokens y FcmPushService lo manda igual, solo cambia `platform`.
import { Capacitor } from '@capacitor/core'
import { PushNotifications, type Token } from '@capacitor/push-notifications'

export function usePush() {
  // Fuera de la app nativa, esto ES el web push de siempre.
  if (!isNativeApp()) return useWebPush()

  const api = useApi()
  const router = useRouter()
  const toast = useToast()
  const { fetchCount } = useNotifications()

  const status = useState<string>('webpush-status', () => 'default')
  const currentToken = useState<string>('webpush-token', () => '')
  const listenersReady = useState<boolean>('push-listeners', () => false)

  async function supported() {
    return true
  }

  // El vocabulario de permisos de Capacitor ('prompt', 'prompt-with-rationale')
  // se traduce al de la web para que el toggle del perfil no tenga que
  // distinguir plataformas.
  async function refreshStatus() {
    const { receive } = await PushNotifications.checkPermissions()
    status.value = receive === 'granted' ? 'granted' : receive === 'denied' ? 'denied' : 'default'
  }

  // Los listeners se registran UNA sola vez por sesión de app: `addListener`
  // acumula, y registrarlos en cada enable() dispararía el mismo toast tantas
  // veces como veces se hubiera entrado a la pantalla del perfil.
  async function ensureListeners() {
    if (listenersReady.value) return
    listenersReady.value = true

    await PushNotifications.addListener('pushNotificationReceived', (notification) => {
      // App en primer plano: el sistema no siempre dibuja el banner, así que
      // la señal visible la damos nosotros y refrescamos el contador.
      fetchCount()
      const title = notification.title || MARCA.appName
      const body = notification.body || ''
      toast.info(`${title}${body ? ' — ' + body : ''}`)
    })

    await PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
      // El usuario tocó la notificación: llevarlo a donde apunta. `action_url`
      // es una ruta interna, la manda el backend en `data` (ver NotificationService).
      const url = (notification.data?.action_url as string) || '/'
      if (url.startsWith('/')) router.push(url)
      fetchCount()
    })
  }

  // Pide permiso, registra contra APNs/FCM y manda el token al backend.
  // Requiere gesto del usuario, igual que en la web.
  async function enable(): Promise<boolean> {
    const perm = await PushNotifications.requestPermissions()
    status.value = perm.receive === 'granted' ? 'granted' : perm.receive === 'denied' ? 'denied' : 'default'
    if (perm.receive !== 'granted') return false

    await ensureListeners()

    // `register()` no devuelve el token: llega por el evento 'registration'.
    // Se envuelve en una promesa para poder await-earlo como cualquier otra
    // cosa, con tope de tiempo — si el registro falla en silencio (perfil de
    // aprovisionamiento mal firmado, por ejemplo) el usuario no se queda con
    // el switch girando para siempre.
    const token = await new Promise<string | null>((resolve) => {
      let done = false
      const finish = (value: string | null) => { if (!done) { done = true; resolve(value) } }

      PushNotifications.addListener('registration', (t: Token) => finish(t.value))
      PushNotifications.addListener('registrationError', (err) => {
        console.error('[Push] registro falló', err)
        finish(null)
      })
      PushNotifications.register()
      setTimeout(() => finish(null), 10000)
    })

    if (!token) return false

    currentToken.value = token
    try {
      await api.post('/api/v1/device-tokens', {
        data: { token, platform: Capacitor.getPlatform() }, // 'ios' | 'android'
      })
    } catch { /* reintentará en el próximo enable/login */ }

    return true
  }

  // Al abrir la app: si el permiso ya estaba dado, re-registra en silencio.
  // El token de FCM rota, así que esto no es redundante.
  async function autoRegister() {
    await refreshStatus()
    if (status.value === 'granted') { try { await enable() } catch { /* noop */ } }
  }

  async function disable() {
    const token = currentToken.value
    if (token) {
      try { await api.del(`/api/v1/device-tokens/${encodeURIComponent(token)}`) } catch { /* noop */ }
    }
  }

  return { status, supported, refreshStatus, enable, autoRegister, disable }
}
