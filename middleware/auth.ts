export default defineNuxtRouteMiddleware((to) => {
  const authStore = useAuthStore()
  if (!authStore.isAuthenticated) {
    // Se conserva el destino: sin esto, abrir un enlace de invitación sin
    // sesión te mandaba al login y ahí se perdía la invitación para siempre.
    return navigateTo(`/login?next=${encodeURIComponent(to.fullPath)}`)
  }
  // El super_admin no tiene casa: su lugar es el portal admin, que ya es otro
  // sitio (admin.example.com). Navegación externa a su login, porque
  // la sesión de aquí no viaja a otro origen.
  if (authStore.user?.platform_role === 'super_admin') {
    return navigateTo(ADMIN_LOGIN_URL, { external: true })
  }
  // Bloquear acceso si el correo no está verificado
  const verificationRoutes = ['/verificar-correo-pendiente', '/verificar-correo']
  if (!authStore.user?.email_verified && !verificationRoutes.includes(to.path)) {
    return navigateTo('/verificar-correo-pendiente')
  }
})
