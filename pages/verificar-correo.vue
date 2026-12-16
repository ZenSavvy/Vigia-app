<template>
  <div class="page-content--auth">
    <div style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 1rem; padding: 2rem 0;">

      <!-- Loading -->
      <template v-if="status === 'loading'">
        <div class="icon-circle">
          <span class="material-symbols-outlined spinning">sync</span>
        </div>
        <h1 style="font-size: 1.375rem; color: var(--text-dark);">Verificando...</h1>
      </template>

      <!-- Success -->
      <template v-else-if="status === 'success'">
        <div class="icon-circle icon-circle--success">
          <span class="material-symbols-outlined">verified</span>
        </div>
        <h1 style="font-size: 1.375rem; color: var(--text-dark);">¡Correo verificado!</h1>
        <p style="color: var(--text-muted); font-size: 0.9rem;">Tu cuenta está activa. Ya puedes ingresar el código de tu residencia.</p>
        <button class="btn-primary" style="margin-top: 1rem; width: 100%; max-width: 320px;" @click="continuar">
          <span class="material-symbols-outlined">qr_code_scanner</span>
          Continuar
        </button>
      </template>

      <!-- Error -->
      <template v-else>
        <div class="icon-circle icon-circle--error">
          <span class="material-symbols-outlined">error</span>
        </div>
        <h1 style="font-size: 1.375rem; color: var(--text-dark);">Enlace inválido</h1>
        <p style="color: var(--text-muted); font-size: 0.9rem; max-width: 280px; line-height: 1.5;">
          Este enlace ya fue usado o ha expirado (24 h). Puedes solicitar uno nuevo.
        </p>
        <button class="btn-primary" style="margin-top: 1rem; width: 100%; max-width: 320px;" @click="router.push('/verificar-correo-pendiente')">
          <span class="material-symbols-outlined">send</span>
          Solicitar nuevo enlace
        </button>
      </template>

    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'auth' })

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const api = useApi()

const status = ref<'loading' | 'success' | 'error'>('loading')

onMounted(async () => {
  const token = route.query.token as string
  if (!token) { status.value = 'error'; return }

  try {
    await api.post('/api/v1/auth/verify-email', { token })
    status.value = 'success'
    // Actualizar estado del usuario en el store si hay sesión activa
    if (authStore.user) {
      authStore.user.email_verified = true
      authStore.user.verified_at = new Date().toISOString()
    }
  } catch {
    status.value = 'error'
  }
})

function continuar() {
  if (authStore.isAuthenticated) {
    // Se consume una sola vez: dejarlo guardado haría que el siguiente
    // registro en ese mismo teléfono aterrizara en una invitación ajena.
    let stored: string | null = null
    try {
      stored = localStorage.getItem('acc_post_auth_next')
      localStorage.removeItem('acc_post_auth_next')
    } catch { /* modo privado */ }

    const next = (route.query.next as string | undefined) || stored
    router.push(next?.startsWith('/') ? next : '/reclamar')
  } else {
    router.push('/login')
  }
}
</script>

<style scoped>
.icon-circle {
  width: 80px; height: 80px; border-radius: 50%;
  background: rgba(29, 78, 237, 0.1);
  display: flex; align-items: center; justify-content: center;
  .material-symbols-outlined { font-size: 40px; color: var(--primary); }
  &--success { background: rgba(52,199,89,0.12); .material-symbols-outlined { color: var(--success); font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24; } }
  &--error   { background: rgba(255,59,48,0.1);  .material-symbols-outlined { color: var(--danger);  font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24; } }
}
.spinning { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
