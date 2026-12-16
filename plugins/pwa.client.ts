// Registro del service worker para la web.
//
// Antes solo se registraba dentro de useWebPush, o sea únicamente si el
// usuario aceptaba notificaciones. Quien nunca las activaba no tenía SW, y
// sin SW Chrome no ofrece instalar la app: el banner no aparecía nunca por
// más manifest que hubiera.
//
// En la app nativa NO se registra: ahí el contenido lo sirve Capacitor desde
// el propio binario (capacitor://localhost), no hay nada que cachear y el
// scope del SW no aplica.
import { isNativeApp } from '~/utils/storage'

export default defineNuxtPlugin(() => {
  if (isNativeApp()) return
  if (!('serviceWorker' in navigator)) return

  function registrar() {
    navigator.serviceWorker.register('/firebase-messaging-sw.js').catch((e) => {
      // Que falle el SW no puede tumbar la app: sin él se pierde la
      // instalación y el modo offline, no el uso normal.
      console.warn('[PWA] no se pudo registrar el service worker', e)
    })
  }

  // Se espera al load para no competir por ancho de banda con el primer
  // render, que es lo único que el usuario está esperando.
  //
  // Pero OJO con el caso de siempre: con `ssr: false` los plugins corren
  // cuando la página YA cargó, así que `load` no vuelve a dispararse y el
  // listener se queda esperando un evento que nunca llega. Sin este `if` el
  // service worker no se registraba nunca y no había PWA.
  if (document.readyState === 'complete') registrar()
  else window.addEventListener('load', registrar)
})
