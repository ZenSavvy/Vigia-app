// Almacenamiento persistente de la sesión, con dos implementaciones.
//
// NATIVO (Capacitor): Preferences → UserDefaults en iOS y SharedPreferences en
// Android. El localStorage del WKWebView/WebView NO sirve para la sesión: el
// sistema lo trata como caché y puede vaciarlo cuando anda escaso de espacio.
// Al usuario eso se le vería como "la app me sacó sola".
//
// WEB: localStorage directo, con las MISMAS llaves de siempre. La versión web
// de Preferences también guarda en localStorage, pero con el prefijo
// `CapacitorStorage.`, y cambiarle el nombre a la llave habría deslogueado a
// todos los usuarios web el día del despliegue.
import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform()
}

export async function storageGet(key: string): Promise<string | null> {
  if (!process.client) return null
  if (isNativeApp()) {
    const { value } = await Preferences.get({ key })
    return value ?? null
  }
  return localStorage.getItem(key)
}

export async function storageSet(key: string, value: string): Promise<void> {
  if (!process.client) return
  if (isNativeApp()) {
    await Preferences.set({ key, value })
    return
  }
  localStorage.setItem(key, value)
}

export async function storageRemove(key: string): Promise<void> {
  if (!process.client) return
  if (isNativeApp()) {
    await Preferences.remove({ key })
    return
  }
  localStorage.removeItem(key)
}
