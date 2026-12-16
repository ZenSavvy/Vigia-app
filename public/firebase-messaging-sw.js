/* Service worker de Firebase Cloud Messaging — recibe push con la pestaña
   cerrada o en background y muestra la notificación del sistema.
   Config PÚBLICA (misma que utils/firebase.config.ts). */
const FIREBASE_CONFIG = {
  apiKey:            '',
  authDomain:        '',
  projectId:         '',
  storageBucket:     '',
  messagingSenderId: '',
  appId:             '',
}

// Aplicar el SW nuevo de inmediato (sin esperar a cerrar pestañas).
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

// Sin proyecto de Firebase configurado no hay push, pero el SW tiene que
// seguir vivo para la PWA (caché del shell, abajo). Inicializar Firebase con
// la config vacía truena al evaluar el script y tumba el registro completo.
if (FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId) {
  importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js')
  importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js')
  firebase.initializeApp(FIREBASE_CONFIG)
  const messaging = firebase.messaging()

  // Mensaje data-only: el título/cuerpo vienen en payload.data.
  messaging.onBackgroundMessage((payload) => {
    const data = payload.data || {}
    const title = data.title || (payload.notification && payload.notification.title) || 'Notificación'
    const body  = data.body  || (payload.notification && payload.notification.body)  || ''
    return self.registration.showNotification(title, {
      body,
      data: { url: data.action_url || '/' },
      tag: data.tag || undefined,
    })
  })
}

// Al tocar la notificación, abrir/enfocar la app en la ruta del deep-link.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) { c.navigate(url); return c.focus() }
      }
      if (clients.openWindow) return clients.openWindow(url)
    })
  )
})

// ─────────────────────────────────────────────────────────────────────────
// PWA: caché del shell y respuesta offline.
//
// Este archivo no es solo el SW de Firebase: es el ÚNICO service worker de
// la app. No puede haber dos en el mismo scope —el segundo registro pisa al
// primero— así que registrar un `/sw.js` aparte dejaría a la web sin push.
//
// Chrome solo ofrece instalar la app si el SW tiene un handler de `fetch`.
// Sin esto no aparece el banner de instalación por más manifest que haya.
const SHELL_CACHE = 'acc-shell-v1'
const SHELL_URL   = '/200.html'   // el shell que genera `nuxt generate`

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((c) => c.addAll([SHELL_URL, '/manifest.webmanifest']))
      .catch(() => { /* sin red en la primera visita: se cachea en la siguiente */ })
  )
})

// Las versiones viejas del shell se tiran al activar, o un despliegue nuevo
// quedaría servido desde una caché de hace semanas.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== SHELL_CACHE).map((k) => caches.delete(k)))
    )
  )
})

// Primero la red, SIEMPRE. La caché es solo el paracaídas de cuando no hay
// señal: una app de control de accesos que muestre datos viejos —una visita
// que ya venció, un acceso que ya se revocó— es peor que uno que dice "sin
// conexión". Por eso no se cachea nada de /api/.
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  if (new URL(req.url).pathname.startsWith('/api/')) return

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(SHELL_CACHE).then((c) => c.put(SHELL_URL, copy)).catch(() => {})
          return res
        })
        .catch(() => caches.match(SHELL_URL).then((r) => r || Response.error()))
    )
  }
})
