export default defineNuxtPlugin(async () => {
  const authStore = useAuthStore()
  const router = useRouter()

  // Con await: en la app nativa la lectura es async (Preferences) y sin
  // esperarla el middleware corría con el token todavía vacío y mandaba al
  // login en cada arranque, con la sesión intacta.
  await authStore.loadFromStorage()

  if (authStore.token) {
    const api = useApi()

    try {
      // Nuxt hace `await applyPlugins()` ANTES de montar la app, así que este
      // await es lo único que separa al usuario de ver algo. Con un backend
      // que no responde (colgado, no caído) la espera era infinita y la app
      // no montaba nunca: pantalla en blanco y cero errores en consola.
      //
      // Tope corto y propio: si no contesta, se arranca con la sesión que ya
      // estaba en localStorage y se revalida al primer navegar. Ver
      // ApiTimeoutError en useApi.
      const res = await api.get<{ data: { user: any } }>('/api/v1/auth/me', { timeout: 5000 })
      await authStore.setUser(res.data.user)
    } catch (e: any) {
      // Solo un 401 significa que la sesión ya no sirve. Antes CUALQUIER
      // error cerraba la sesión: un 402, un backend reiniciándose o un
      // parpadeo de red te sacaban al login con el token todavía válido.
      // Un timeout tampoco: el token sigue siendo válido, el servidor no está.
      if (e?.status === 401) {
        await authStore.logout()
        router.push('/login')
      }
      return
    }

    // Las membresías son secundarias: si fallan, el usuario sigue autenticado.
    // Que no se pueda listar su unidad no es motivo para cerrarle la sesión.
    if (authStore.user?.platform_role !== 'super_admin') {
      try {
        const membRes = await api.get<{ data: any[] }>('/api/v1/memberships')
        authStore.setMemberships(membRes.data)
      } catch { /* se reintenta al navegar */ }
    }

    // Push (web o nativo, según dónde corra): si el permiso ya está concedido,
    // re-registra el token en silencio.
    usePush().autoRegister().catch(() => {})
  }
})
