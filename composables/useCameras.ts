// ¿Qué dispositivo cuenta como cámara?
//
// El criterio estaba escrito a mano dentro de la pantalla de Cámaras. Ahora lo
// necesita también la barra de navegación —que oculta el tab cuando no hay
// ninguna— y dos copias de la misma regla se desincronizan en cuanto se agrega
// una marca nueva.
export function esCamara(d: any): boolean {
  if (!d) return false
  return d.type === 'camera'
    || (d.integration_type === 'akuvox_api' && d.type === 'intercom')
    || (d.integration_type === 'hikvision_api' && ['camera', 'intercom'].includes(d.type))
    || d.integration_type === 'hik_connect'
}

// ¿Esta persona tiene alguna cámara que mirar?
//
// Basta UNA para mostrar el tab. Lo que decide no es el módulo de la comunidad
// sino lo que el backend le deja ver a este usuario: un residente alcanza las
// cámaras comunes y las de su unidad, nunca las de otras casas.
//
// El resultado se guarda en el estado de la app, así que la consulta se hace
// una vez por sesión y no en cada cambio de pantalla. Ante la duda —error de
// red, sesión a medio cargar— se muestra el tab: esconderle a alguien una
// función que sí tiene es peor que mostrar una pantalla vacía.
export function useCameras() {
  const api = useApi()
  const authStore = useAuthStore()
  const tieneCamaras = useState<boolean>('tiene-camaras', () => true)
  const yaConsultado = useState<boolean>('tiene-camaras-listo', () => false)

  async function revisar(force = false) {
    if (yaConsultado.value && !force) return
    const communityId = authStore.currentMembership?.community_id
    if (!communityId) return

    try {
      const res = await api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/devices`)
      tieneCamaras.value = (res.data || []).some(esCamara)
      yaConsultado.value = true
    } catch {
      // Sin dato, el tab se queda visible.
    }
  }

  return { tieneCamaras, revisar }
}
