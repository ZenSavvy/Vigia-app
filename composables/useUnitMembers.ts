/**
 * Miembros de una unidad, normalizados.
 *
 * Existe porque este mapeo estaba DUPLICADO en el home y en el perfil, y el
 * mismo bug apareció en los dos: ambos leían `mm.user?.name`, pero
 * UnitMemberSerializer expone `user_name` PLANO. Ninguno acertaba y los dos
 * caían al literal 'Residente', así que la lista mostraba "Residente" para
 * todo el mundo.
 *
 * Cualquier pantalla nueva que liste miembros debe usar esto, no volver a
 * escribir el mapeo.
 */
export interface UnitMemberView {
  id: string
  name: string
  role: string
  roleLabel: string
  status: 'active' | 'pending'
}

// `roleLabel` vive en useFormat (fuente única de etiquetas).

/** Normaliza un miembro tal como lo entrega el API. */
export function normalizeUnitMember(raw: any): UnitMemberView {
  return {
    id: raw?.id,
    // `user_name` es el campo real del serializer. Los otros quedan como
    // respaldo por si algún endpoint devuelve otra forma.
    name: raw?.user_name || raw?.user?.name || raw?.name || 'Residente',
    role: raw?.role || 'resident',
    roleLabel: roleLabel(raw?.role),
    status: raw?.status === 'pending' ? 'pending' : 'active',
  }
}

export function useUnitMembers() {
  const api = useApi()
  const authStore = useAuthStore()

  const members = ref<UnitMemberView[]>([])
  const loading = ref(false)

  async function load(communityId?: string, unitId?: string) {
    const cid = communityId ?? authStore.currentMembership?.community_id
    const uid = unitId ?? authStore.currentMembership?.unit_id
    if (!cid || !uid) return

    loading.value = true
    try {
      const res = await api.get<{ data: any[] }>(
        `/api/v1/communities/${cid}/units/${uid}/members`
      )
      members.value = (res.data || []).map(normalizeUnitMember)
    } catch {
      // Respaldo: al menos el usuario actual, para no dejar la lista vacía.
      members.value = [{
        id: 'me',
        name: authStore.user?.name || 'Yo',
        role: authStore.currentMembership?.role || 'resident',
        roleLabel: roleLabel(authStore.currentMembership?.role),
        status: 'active',
      }]
    } finally {
      loading.value = false
    }
  }

  return { members, loading, load }
}
