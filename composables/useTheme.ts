// useTheme — global Light/Night theme state, compartido por la app del
// residente y el portal admin (ambos leen <html data-theme>).
// Persists to localStorage and reflects the choice on <html data-theme>.
// SPA (ssr:false) so we can touch localStorage/document directly on client.
export type ThemeMode = 'light' | 'night'

const STORAGE_KEY = 'acc-theme'

export function useTheme() {
  // useState makes it a shared singleton across every component.
  const mode = useState<ThemeMode>('theme-mode', () => 'light')

  // `persist: false` pinta el tema sin guardarlo: sirve para valores por
  // omisión de una pantalla, que no deben contar como decisión del usuario.
  function apply(next: ThemeMode, persist = true) {
    mode.value = next
    if (import.meta.client) {
      document.documentElement.dataset.theme = next === 'night' ? 'night' : ''
      if (persist) {
        try { localStorage.setItem(STORAGE_KEY, next) } catch { /* private mode */ }
      }
    }
  }

  function setMode(next: ThemeMode) { apply(next) }
  function toggle() { apply(mode.value === 'night' ? 'light' : 'night') }

  function stored(): ThemeMode | null {
    if (!import.meta.client) return null
    try {
      const v = localStorage.getItem(STORAGE_KEY)
      return v === 'night' || v === 'light' ? v : null
    } catch { return null }
  }

  // Hydrate from storage once on the client. Si no hay nada guardado NO se
  // persiste el valor de arranque: hacerlo convertía "todavía no eligió" en
  // "eligió claro" en la primera carga, y el portal admin nunca llegaba a
  // aplicar su propio valor por omisión.
  function init() {
    if (!import.meta.client) return
    apply(stored() ?? 'light', false)
  }

  // Arranque con otro valor por omisión, SIN pisar lo que el usuario ya eligió
  // ni guardarlo como si lo hubiera elegido. El portal admin lo usa para abrir
  // en oscuro (es su diseño de origen) compartiendo interruptor con la app.
  // Devuelve true si el fallback llegó a aplicarse (no había preferencia).
  function initDefault(fallback: ThemeMode) {
    if (!import.meta.client) return false
    const saved = stored()
    apply(saved ?? fallback, false)
    return saved === null
  }

  // ¿El usuario ya eligió tema alguna vez?
  const hasPreference = () => stored() !== null

  const isNight = computed(() => mode.value === 'night')

  return { mode, isNight, setMode, toggle, init, initDefault, hasPreference }
}
