// Web push vía Firebase Cloud Messaging (sin Capacitor, funciona en el navegador).
// Pide permiso, obtiene el token FCM y lo registra en el backend (/device-tokens).
// Los mismos endpoints y el mismo envío sirven luego para las apps nativas.
import { initializeApp, getApps } from 'firebase/app'
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging'
import { firebaseConfig, vapidKey } from '~/utils/firebase.config'

export function useWebPush() {
  const api = useApi()
  const { fetchCount } = useNotifications()
  const toast = useToast()

  // 'unsupported' | 'default' | 'granted' | 'denied'
  const status = useState<string>('webpush-status', () => 'default')

  function currentToken() {
    return useState<string>('webpush-token', () => '')
  }

  async function supported() {
    if (!process.client) return false
    // Sin proyecto de Firebase configurado no hay push: se pinta como no disponible.
    if (!firebaseConfig.apiKey || !vapidKey) return false
    try { return await isSupported() } catch { return false }
  }

  function app() {
    return getApps().length ? getApps()[0] : initializeApp(firebaseConfig)
  }

  // Refresca solo el estado del permiso (para pintar el toggle).
  async function refreshStatus() {
    if (!process.client) return
    if (!(await supported()) || !('Notification' in window)) { status.value = 'unsupported'; return }
    status.value = Notification.permission // default | granted | denied
  }

  // Pide permiso (requiere gesto del usuario), obtiene token y lo registra.
  async function enable(): Promise<boolean> {
    if (!(await supported())) { status.value = 'unsupported'; return false }

    const perm = await Notification.requestPermission()
    status.value = perm
    if (perm !== 'granted') return false

    // Registrar el SW y ESPERAR a que quede activo antes de pedir el token
    // (getToken/PushManager.subscribe falla si el SW aún no está activo).
    let reg: ServiceWorkerRegistration
    let token: string
    let messaging: ReturnType<typeof getMessaging>
    try {
      await navigator.serviceWorker.register('/firebase-messaging-sw.js')
      reg = await navigator.serviceWorker.ready
      messaging = getMessaging(app())
      token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: reg })
    } catch (e) {
      console.error('[FCM] getToken falló', e)
      return false
    }
    if (!token) return false

    currentToken().value = token
    try {
      await api.post('/api/v1/device-tokens', { data: { token, platform: 'web' } })
    } catch { /* reintentará en el próximo enable/login */ }

    // Push con la app abierta (primer plano): refresca el badge Y muestra la
    // notificación del sistema (en background la muestra el service worker).
    onMessage(messaging, (payload) => {
      console.log('[FCM] onMessage (primer plano)', payload)
      fetchCount()
      const d = payload.data || {}
      const title = d.title || payload.notification?.title || MARCA.nombre
      const body = d.body || payload.notification?.body || ''
      toast.info(`${title}${body ? ' — ' + body : ''}`)  // señal visible en la app
      reg.showNotification(title, { body, data: { url: d.action_url || '/' } })
    })
    return true
  }

  // Si ya se concedió permiso antes, re-registra el token en silencio (al abrir).
  async function autoRegister() {
    await refreshStatus()
    if (status.value === 'granted') { try { await enable() } catch { /* noop */ } }
  }

  async function disable() {
    const token = currentToken().value
    if (token) {
      try { await api.del(`/api/v1/device-tokens/${encodeURIComponent(token)}`) } catch { /* noop */ }
    }
  }

  return { status, supported, refreshStatus, enable, autoRegister, disable }
}
