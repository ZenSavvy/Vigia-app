// A dónde va alguien que acaba de autenticarse.
//
// Vive aquí y no en la página porque hay cuatro caminos que terminan en el
// mismo lugar: correo y contraseña desde /login, Google y Apple desde /login, y
// esos mismos dos desde /registro. Duplicarlo dejaría que un arreglo en un
// camino olvidara los otros — que es justo lo que pasó cuando /registro no
// tenía login social.
export function usePostAuth() {
  const router = useRouter()
  const route = useRoute()
  const authStore = useAuthStore()
  const api = useApi()

  async function afterAuth(isNewUser = false) {
    // El portal admin vive en otro dominio (ver utils/admin.ts).
    if (authStore.user?.platform_role === 'super_admin') {
      await navigateTo(ADMIN_LOGIN_URL, { external: true })
      return
    }

    const membRes = await api.get<{ data: any[] }>('/api/v1/memberships')
    authStore.setMemberships(membRes.data)

    // `next` gana sobre el destino por omisión: si venías de una invitación,
    // ahí es donde tienes que aterrizar.
    const next = route.query.next as string | undefined
    if (next?.startsWith('/')) { router.push(next); return }

    // Quien acaba de crear su cuenta con Google o Apple no tiene unidad
    // todavía: mandarlo a la home le mostraría una pantalla vacía sin decirle
    // qué hacer.
    if (isNewUser || membRes.data.length === 0) { router.push('/reclamar'); return }

    router.push('/')
  }

  return { afterAuth }
}
