import { defineStore } from 'pinia'

interface User {
  id: string
  email: string
  name: string
  phone: string | null
  avatar_url: string | null
  platform_role: string | null
  status: string
  email_verified: boolean
  verified_at: string | null
  // Cuenta creada por Google o Apple que todavía no tiene contraseña propia:
  // la del alta es aleatoria y nadie la conoce. Manda en cualquier flujo que
  // diga "tu contraseña actual".
  social_only?: boolean
  oauth_provider?: string | null
}

interface Membership {
  id: string
  unit_id: string
  community_id: string
  role: string
  unit_number: string | null
  building: string | null
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(null)
  const user = ref<User | null>(null)
  const memberships = ref<Membership[]>([])
  const currentMembership = ref<Membership | null>(null)
  const currentUnit = computed(() => currentMembership.value ? {
    id: currentMembership.value.unit_id,
    unit_number: currentMembership.value.unit_number,
    building: currentMembership.value.building,
    community_id: currentMembership.value.community_id,
  } : null)

  const isAuthenticated = computed(() => !!token.value && !!user.value)
  const isSuperAdmin = computed(() => user.value?.platform_role === 'super_admin')

  // Las funciones que persisten son async porque en la app nativa el
  // almacenamiento lo es (Preferences → Keychain/SharedPreferences). El estado
  // en memoria se actualiza ANTES del await: lo que la UI lee es reactivo y no
  // debe esperar al disco. Ver utils/storage.
  async function setSession(sessionToken: string, userData: User) {
    token.value = sessionToken
    user.value = userData
    await storageSet('acc_token', sessionToken)
    // El usuario también se persiste: `isAuthenticated` exige token Y user,
    // así que guardar solo el token dejaba la sesión a medias tras una carga
    // completa de página (volver de Stripe, un F5). Si /auth/me falla por
    // algo pasajero, esta copia evita el rebote al login.
    await storageSet('acc_user', JSON.stringify(userData))
  }

  // Refresca el usuario manteniendo sincronizada la copia persistida.
  // Asignar `authStore.user` directamente dejaría la copia desactualizada.
  async function setUser(userData: User) {
    user.value = userData
    await storageSet('acc_user', JSON.stringify(userData))
  }

  function setMemberships(data: Membership[]) {
    memberships.value = data
    currentMembership.value = data[0] || null
  }

  // El plugin de auth la espera ANTES de que monte la app: si el middleware
  // corriera con el token todavía sin leer, cualquier ruta protegida rebotaría
  // al login en cada arranque.
  async function loadFromStorage() {
    if (!process.client) return

    const stored = await storageGet('acc_token')
    if (stored) token.value = stored

    // El plugin de auth refresca esto con /auth/me enseguida; esta copia solo
    // cubre el hueco entre la carga de página y esa respuesta.
    const storedUser = await storageGet('acc_user')
    if (storedUser) {
      try {
        user.value = JSON.parse(storedUser)
      } catch {
        await storageRemove('acc_user')
      }
    }
  }

  async function logout() {
    token.value = null
    user.value = null
    memberships.value = []
    currentMembership.value = null
    await storageRemove('acc_token')
    await storageRemove('acc_user')
  }

  return {
    token, user, memberships, currentMembership, currentUnit,
    isAuthenticated, isSuperAdmin,
    setSession, setUser, setMemberships, loadFromStorage, logout,
  }
})
