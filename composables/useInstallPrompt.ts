// Invitación a instalar la app nativa desde la web.
//
// Antes esto instalaba la web como PWA ("Compartir → Añadir a inicio"). Pero
// la app de verdad está en las tiendas, y a la web se llega casi siempre por
// accidente: el residente crea su contraseña desde el correo de bienvenida, la
// liga abre el navegador y ahí se queda, creyendo que eso es la app (
// 2026-10-12). Lo que necesita es la tienda de SU teléfono:
//
//   iPhone / iPad → App Store
//   Android       → Google Play
//   computadora   → las dos, para que la busque en el celular
//
// Se puede cerrar, y al cerrarla se calla un rato.
import { isNativeApp } from '~/utils/storage'
import { MARCA } from '~/utils/marca'

export const APP_STORE_URL  = MARCA.appStoreUrl
export const PLAY_STORE_URL = MARCA.playStoreUrl
// Mientras la app no esté publicada no se invita a nada: sin enlaces rotos.
export const HAY_TIENDAS = Boolean(APP_STORE_URL || PLAY_STORE_URL)

// Cuánto callarse después de un "ahora no". Suficiente para no ser plaga,
// poco para volver a intentarlo si la persona sigue usando la web.
const SNOOZE_DAYS = 14
const SNOOZE_KEY  = 'acc_install_snooze'

export type Plataforma = 'ios' | 'android' | 'otra'

export function detectarPlataforma(): Plataforma {
  if (!process.client) return 'otra'
  const ua = navigator.userAgent
  // iPadOS 13+ se anuncia como Mac: se distingue por el táctil.
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  return 'otra'
}

// La tienda de este teléfono, o null en computadora.
export function tiendaDePlataforma(p: Plataforma = detectarPlataforma()): string | null {
  if (p === 'ios') return APP_STORE_URL
  if (p === 'android') return PLAY_STORE_URL
  return null
}

export function useInstallPrompt() {
  const visible    = useState<boolean>('install-visible', () => false)
  const plataforma = useState<Plataforma>('install-plataforma', () => 'otra')

  function snoozed(): boolean {
    try {
      const until = Number(localStorage.getItem(SNOOZE_KEY) || 0)
      return Date.now() < until
    } catch {
      return false // modo privado: mejor mostrarlo que romperse
    }
  }

  function init() {
    if (!process.client) return
    if (!HAY_TIENDAS) return // aún sin app publicada
    if (isNativeApp()) return // dentro de la app nativa no hay nada que instalar
    if (snoozed()) return

    plataforma.value = detectarPlataforma()
    // Un respiro para no saltar encima de alguien que acaba de abrir la página.
    setTimeout(() => { if (!snoozed()) visible.value = true }, 1200)
  }

  function snooze() {
    try {
      localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_DAYS * 86400_000))
    } catch { /* modo privado */ }
  }

  function dismiss() {
    visible.value = false
    snooze()
  }

  return { visible, plataforma, init, dismiss }
}
