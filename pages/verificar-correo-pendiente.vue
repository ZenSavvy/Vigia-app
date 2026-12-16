<template>
  <div class="page-content--auth">
    <div style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 1rem; padding: 2rem 0;">
      <div class="icon-circle">
        <span class="material-symbols-outlined">mark_email_unread</span>
      </div>
      <h1 style="font-size: 1.375rem; color: var(--text-dark);">Revisa tu correo</h1>
      <p style="color: var(--text-muted); font-size: 0.9rem; max-width: 280px; line-height: 1.5;">
        Te enviamos un enlace de verificación a<br>
        <strong style="color: var(--text-dark);">{{ authStore.user?.email }}</strong>
      </p>
      <p style="color: var(--text-muted); font-size: 0.82rem; max-width: 280px; line-height: 1.5;">
        Abre el correo y haz clic en el botón para activar tu cuenta. El enlace expira en 24 horas.
      </p>

      <div v-if="successMsg" class="success-banner">
        <span class="material-symbols-outlined">check_circle</span>
        {{ successMsg }}
      </div>
      <div v-if="errorMsg" class="error-banner">
        <span class="material-symbols-outlined">error</span>
        {{ errorMsg }}
      </div>

      <button class="btn-primary" style="margin-top: 0.5rem; width: 100%; max-width: 320px;" :disabled="resendLoading || cooldown > 0" @click="resend">
        <span v-if="resendLoading" class="material-symbols-outlined spinning">sync</span>
        <span v-else class="material-symbols-outlined">send</span>
        {{ cooldown > 0 ? `Reenviar en ${cooldown}s` : (resendLoading ? 'Enviando...' : 'Reenviar correo') }}
      </button>

      <button class="btn-ghost" style="width: 100%; max-width: 320px; justify-content: center;" @click="authStore.logout(); router.push('/login')">
        Cerrar sesión
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'auth', middleware: 'auth' })

const authStore = useAuthStore()
const api = useApi()
const router = useRouter()

const resendLoading = ref(false)
const successMsg = ref('')
const errorMsg = ref('')
const cooldown = ref(0)

let cooldownTimer: ReturnType<typeof setInterval> | null = null

function startCooldown(seconds: number) {
  cooldown.value = seconds
  cooldownTimer = setInterval(() => {
    cooldown.value--
    if (cooldown.value <= 0 && cooldownTimer) {
      clearInterval(cooldownTimer)
      cooldownTimer = null
    }
  }, 1000)
}

async function resend() {
  successMsg.value = ''
  errorMsg.value = ''
  resendLoading.value = true
  try {
    await api.post('/api/v1/auth/resend-verification', {})
    successMsg.value = 'Correo reenviado exitosamente.'
    startCooldown(120)
  } catch (e: any) {
    if (e?.status === 429) {
      errorMsg.value = 'Espera un momento antes de solicitar otro correo.'
      startCooldown(120)
    } else {
      errorMsg.value = e.message || 'Error al reenviar el correo.'
    }
  } finally {
    resendLoading.value = false
  }
}

onUnmounted(() => {
  if (cooldownTimer) clearInterval(cooldownTimer)
})
</script>

<style scoped>
.icon-circle {
  width: 80px; height: 80px; border-radius: 50%;
  background: rgba(29, 78, 237, 0.1);
  display: flex; align-items: center; justify-content: center;
  .material-symbols-outlined { font-size: 40px; color: var(--primary); }
}
.success-banner {
  display: flex; align-items: center; gap: 0.5rem; width: 100%; max-width: 320px;
  background: rgba(52,199,89,0.1); color: var(--success);
  border: 1px solid rgba(52,199,89,0.2); border-radius: 0.75rem;
  padding: 0.75rem 1rem; font-size: 0.85rem;
  .material-symbols-outlined { font-size: 18px; }
}
.error-banner {
  display: flex; align-items: center; gap: 0.5rem; width: 100%; max-width: 320px;
  background: rgba(255,59,48,0.1); color: var(--danger);
  border: 1px solid rgba(255,59,48,0.2); border-radius: 0.75rem;
  padding: 0.75rem 1rem; font-size: 0.85rem;
  .material-symbols-outlined { font-size: 18px; }
}
.spinning { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
