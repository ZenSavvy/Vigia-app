export class ApiError extends Error {
  error_code?: string
  retry_after?: number
  /** Segundos que faltan para poder reintentar (429 de /my-pin). */
  cooldown_secs?: number
  status: number
  /** Estado de la suscripción cuando el backend responde 402. */
  subscription?: string

  constructor(json: Record<string, any>, status: number) {
    super(json.message || `API error ${status}`)
    this.error_code = json.error_code
    this.retry_after = json.retry_after
    this.cooldown_secs = json.cooldown_secs
    this.subscription = json.subscription
    this.status = status
  }

  /** 402 = muro de suscripción. Ver SubscriptionRequired en el backend. */
  get isPaymentRequired() {
    return this.status === 402
  }
}

// Rutas donde NO tiene sentido redirigir al muro: o son la propia pantalla de
// suscripción, o el onboarding previo. Redirigir desde aquí causaría un bucle.
//
// `/perfil/eliminar-cuenta` está aquí por el mismo motivo por el que el backend
// exime ese endpoint del muro: quien ya no quiere pagar tiene que poder darse
// de baja. Cualquier 402 de fondo (el sondeo de avisos, los datos de la
// comunidad) lo sacaba de la pantalla justo cuando iba a usarla. Las páginas
// legales también: se abren sin sesión y sin nada que cobrar.
const PAYWALL_EXEMPT_ROUTES = ['/perfil/suscripcion', '/perfil/eliminar-cuenta',
                               '/privacidad', '/terminos',
                               '/login', '/registro', '/reclamar',
                               '/verificar-correo', '/verificar-correo-pendiente',
                               '/recuperar-contrasena']

// Un backend que no responde NO es lo mismo que uno caído: el navegador espera
// indefinidamente. Sin este tope, `plugins/auth.client.ts` se quedaba colgado
// en `await /auth/me`, Nuxt nunca terminaba `applyPlugins` y la app no montaba
// nunca: pantalla en blanco, sin un solo error en consola.
const REQUEST_TIMEOUT_MS = 15_000

/** El backend no contestó a tiempo. Se distingue de un error de red normal. */
export class ApiTimeoutError extends Error {
  status = 0
  constructor(path: string) {
    super('El servidor no respondió. Revisa tu conexión e inténtalo de nuevo.')
    this.name = 'ApiTimeoutError'
    this.path = path
  }
  path: string
}

export function useApi() {
  const config = useRuntimeConfig()
  const authStore = useAuthStore()
  // Se resuelve aquí (mismo contexto que useRuntimeConfig) y no dentro del
  // handler del 402, donde ya no habría instancia de Nuxt garantizada.
  const router = useRouter()

  async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    }

    if (authStore.token) {
      headers['Authorization'] = `Bearer ${authStore.token}`
    }

    // `timeout` se pasa por opciones para que un caso lento a propósito (subir
    // un archivo, exportar un video) pueda pedir más margen sin aflojar el
    // default para todos.
    const { timeout, ...fetchOptions } = options as RequestInit & { timeout?: number }
    const ms = timeout ?? REQUEST_TIMEOUT_MS

    const abort = new AbortController()
    const timer = setTimeout(() => abort.abort(), ms)

    let res: Response
    try {
      res = await fetch(`${config.public.apiBase}${path}`, {
        ...fetchOptions,
        headers,
        signal: abort.signal,
      })
    } catch (e: any) {
      // Solo el abort propio se traduce a timeout; un cancel del llamador o un
      // fallo de red se dejan pasar tal cual.
      if (e?.name === 'AbortError' && abort.signal.aborted) throw new ApiTimeoutError(path)
      throw e
    } finally {
      clearTimeout(timer)
    }

    // Una respuesta sin cuerpo JSON (204, o un 402 de `live` que responde
    // head) reventaría en res.json(). No dejar que eso enmascare el status.
    const json = await res.json().catch(() => ({}))

    if (!res.ok) {
      const error = new ApiError(json, res.status)

      // Muro de suscripción: mandar a la pantalla de pago en vez de dejar que
      // cada pantalla muestre un error genérico. Sin esto, con Stripe activo
      // la app se ve rota en lugar de mostrar el cobro.
      if (error.isPaymentRequired) redirectToPaywall()

      throw error
    }

    return json
  }

  function redirectToPaywall() {
    if (import.meta.server) return

    try {
      const current = router.currentRoute.value.path
      if (PAYWALL_EXEMPT_ROUTES.some(r => current.startsWith(r))) return

      router.push('/perfil/suscripcion')
    } catch {
      // Nunca dejar que un fallo al redirigir se coma el ApiError original:
      // la pantalla que llamó sigue necesitando enterarse del 402.
    }
  }

  function get<T>(path: string, options: RequestInit & { timeout?: number } = {}) {
    return request<T>(path, options)
  }

  type Opts = RequestInit & { timeout?: number }

  function post<T>(path: string, body: unknown, options: Opts = {}) {
    return request<T>(path, { ...options, method: 'POST', body: JSON.stringify(body) })
  }

  function put<T>(path: string, body: unknown, options: Opts = {}) {
    return request<T>(path, { ...options, method: 'PUT', body: JSON.stringify(body) })
  }

  function patch<T>(path: string, body: unknown, options: Opts = {}) {
    return request<T>(path, { ...options, method: 'PATCH', body: JSON.stringify(body) })
  }

  // El body es opcional porque casi ningún DELETE lo necesita, pero la baja de
  // cuenta sí manda la contraseña actual y un DELETE sin cuerpo no serviría.
  function del<T>(path: string, body?: unknown, options: Opts = {}) {
    return request<T>(path, {
      ...options,
      method: 'DELETE',
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  }

  return { get, post, put, patch, del }
}
