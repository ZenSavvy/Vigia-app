<template>
  <div class="page-content--auth">
    <!-- Success state -->
    <template v-if="success">
      <div style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 1rem; padding: 2rem 0;">
        <div class="success-icon">
          <span class="material-symbols-outlined">check_circle</span>
        </div>
        <h1 style="font-size: 1.375rem; color: var(--text-dark);">¡Bienvenido!</h1>
        <p style="color: var(--text-muted); font-size: 0.9rem;">
          <template v-if="joinedAsOwner">
            Tu unidad <strong>{{ claimedUnit }}</strong> fue activada exitosamente.
          </template>
          <template v-else>
            Te uniste al hogar <strong>{{ claimedUnit }}</strong> como residente.
          </template>
        </p>
        <button class="btn-primary" style="margin-top: 1rem;" @click="goToApp">
          <span class="material-symbols-outlined">home</span>
          Ir al inicio
        </button>
      </div>
    </template>

    <!-- Claim form -->
    <template v-else>
      <div class="auth-header" style="margin-top: 2.5rem;">
        <div class="logo-circle">
          <span class="material-symbols-outlined">qr_code</span>
        </div>
        <h1>Ingresar con código</h1>
        <p>Usa el código de tu administrador para activar una unidad, o el código que te compartió un familiar para unirte a su hogar</p>
      </div>

      <div class="login-form">
        <div v-if="error" class="error-banner">
          <span class="material-symbols-outlined">error</span>
          {{ error }}
        </div>

        <div class="form-group">
          <label>Código de activación</label>
          <div class="input-wrapper">
            <div class="input-icon"><span class="material-symbols-outlined">pin</span></div>
            <input
              v-model="code"
              class="form-input code-input"
              type="text"
              inputmode="numeric"
              pattern="[0-9]*"
              placeholder="Ej. 382917463"
              maxlength="9"
              autocomplete="off"
              :disabled="loading"
              @input="code = code.replace(/\D/g, '')"
              @keyup.enter="handleClaim"
            />
          </div>
          <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 4px;">
            9 dígitos — Lo genera tu admin o te lo comparte tu familiar desde la app.
          </div>
        </div>

        <button class="btn-primary" style="margin-top: 1.5rem;" :disabled="loading || !code.trim()" @click="handleClaim">
          <span v-if="loading" class="material-symbols-outlined spinning">sync</span>
          <span v-else class="material-symbols-outlined">qr_code_scanner</span>
          {{ loading ? 'Verificando...' : 'Activar unidad' }}
        </button>

        <button class="btn-ghost" style="width: 100%; justify-content: center; margin-top: 1rem;" @click="router.push('/')">
          Saltar por ahora
        </button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'auth', middleware: 'auth' })

const router = useRouter()
const authStore = useAuthStore()
const api = useApi()

const code = ref('')
const loading = ref(false)
const error = ref('')
const success = ref(false)
const claimedUnit = ref('')
const joinedAsOwner = ref(false)

async function handleClaim() {
  error.value = ''
  loading.value = true
  try {
    const res = await api.post<{ data: { unit: any; member: any } }>('/api/v1/claim', {
      claim_code: code.value.trim()
    })
    const unit = res.data.unit
    const member = res.data.member
    claimedUnit.value = [unit.building, `Unidad ${unit.unit_number}`].filter(Boolean).join(' · ')
    joinedAsOwner.value = member.role === 'owner'
    authStore.setMemberships([{
      id:           member.id,
      community_id: member.community_id,
      unit_id:      member.unit_id,
      role:         member.role,
      unit_number:  unit.unit_number,
      building:     unit.building,
    }])
    success.value = true
  } catch (e: any) {
    if (e?.error_code === 'email_not_verified') {
      error.value = 'Debes verificar tu correo antes de activar una unidad.'
    } else {
      error.value = e.message || 'Código inválido o ya utilizado.'
    }
  } finally {
    loading.value = false
  }
}

function goToApp() {
  router.push('/')
}
</script>

<style scoped>
.success-icon {
  width: 80px; height: 80px; border-radius: 50%;
  background: rgba(52,199,89,0.12);
  display: flex; align-items: center; justify-content: center;
  .material-symbols-outlined { font-size: 44px; color: var(--success); font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24; }
}
.login-form { width: 100%; }
.code-input { font-family: 'Courier New', monospace; font-size: 1.1rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; }
.error-banner {
  display: flex; align-items: center; gap: 0.5rem;
  background: rgba(255,59,48,0.1); color: var(--danger);
  border: 1px solid rgba(255,59,48,0.2); border-radius: 0.75rem;
  padding: 0.75rem 1rem; font-size: 0.85rem; margin-bottom: 1rem;
  .material-symbols-outlined { font-size: 18px; }
}
.spinning { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
