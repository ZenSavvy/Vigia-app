<template>
  <div class="screen--narrow">
    <AppPageHeader title="Cambiar contraseña" back-to="/perfil" />

    <main class="screen-body">
      <section class="t-block">
        <div class="t-section"><div class="t-section__title">Nueva contraseña</div></div>

        <div class="t-card t-list">
          <div class="t-field">
            <label class="t-field__label" for="cp-actual">Contraseña actual</label>
            <div class="t-field__row">
              <input
                id="cp-actual"
                v-model="form.current"
                :type="show.current ? 'text' : 'password'"
                class="t-field__input"
                autocomplete="current-password"
                placeholder="La que usas hoy"
              >
              <button type="button" class="t-field__btn" :aria-label="show.current ? 'Ocultar' : 'Mostrar'" @click="show.current = !show.current">
                <span class="material-symbols-outlined">{{ show.current ? 'visibility_off' : 'visibility' }}</span>
              </button>
            </div>
          </div>

          <div class="t-field">
            <label class="t-field__label" for="cp-nueva">Nueva contraseña</label>
            <div class="t-field__row">
              <input
                id="cp-nueva"
                v-model="form.next"
                :type="show.next ? 'text' : 'password'"
                class="t-field__input"
                autocomplete="new-password"
                placeholder="Mínimo 8 caracteres"
              >
              <button type="button" class="t-field__btn" :aria-label="show.next ? 'Ocultar' : 'Mostrar'" @click="show.next = !show.next">
                <span class="material-symbols-outlined">{{ show.next ? 'visibility_off' : 'visibility' }}</span>
              </button>
            </div>
            <div v-if="form.next" class="cpwd__meter">
              <span class="cpwd__meterbar" :class="`cpwd__meterbar--${strength.level}`" :style="{ width: strength.pct + '%' }" />
              <span class="cpwd__meterlabel">{{ strength.label }}</span>
            </div>
          </div>

          <div class="t-field">
            <label class="t-field__label" for="cp-confirm">Confirmar nueva contraseña</label>
            <div class="t-field__row">
              <input
                id="cp-confirm"
                v-model="form.confirm"
                :type="show.next ? 'text' : 'password'"
                class="t-field__input"
                autocomplete="new-password"
                placeholder="Repítela"
                @keyup.enter="submit"
              >
            </div>
            <p v-if="form.confirm && !matches" class="t-field__error">Las contraseñas no coinciden</p>
          </div>
        </div>
      </section>

      <section class="t-block t-block--last">
        <!-- Cambiar la contraseña rota el token actual en el backend (rota el
             jti), así que hay que decirlo antes y no dejar que la app se caiga
             sola a la pantalla de login sin explicación. -->
        <div class="t-alert t-alert--info cpwd__alert">
          <span class="material-symbols-outlined">info</span>
          <div>Al cambiarla se cerrará la sesión en todos tus dispositivos y tendrás que entrar de nuevo.</div>
        </div>

        <div v-if="error" class="t-alert t-alert--danger cpwd__alert">
          <span class="material-symbols-outlined">error</span>
          <div>{{ error }}</div>
        </div>

        <button class="t-btn t-btn--primary" :disabled="loading || !canSubmit" @click="submit">
          <span class="material-symbols-outlined" :class="{ 't-spin': loading }">
            {{ loading ? 'progress_activity' : 'lock_reset' }}
          </span>
          {{ loading ? 'Guardando…' : 'Cambiar contraseña' }}
        </button>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'resident', middleware: 'auth' })

const api = useApi()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

const form = reactive({ current: '', next: '', confirm: '' })
const show = reactive({ current: false, next: false })
const loading = ref(false)
const error = ref('')

const matches = computed(() => form.next === form.confirm)
const canSubmit = computed(() =>
  form.current.length > 0 && form.next.length >= 8 && matches.value && form.next !== form.current
)

// Medidor informativo, no una regla: la única exigencia dura son 8 caracteres.
// Sirve para empujar hacia algo mejor sin bloquear a nadie.
const strength = computed(() => {
  const v = form.next
  let score = 0
  if (v.length >= 8) score++
  if (v.length >= 12) score++
  if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++
  if (/\d/.test(v)) score++
  if (/[^A-Za-z0-9]/.test(v)) score++
  if (score <= 2) return { level: 'weak', label: 'Débil', pct: 33 }
  if (score === 3) return { level: 'ok', label: 'Aceptable', pct: 66 }
  return { level: 'strong', label: 'Fuerte', pct: 100 }
})

async function submit() {
  if (!canSubmit.value || loading.value) return
  error.value = ''

  if (form.next.length < 8) { error.value = 'La contraseña debe tener al menos 8 caracteres'; return }
  if (!matches.value) { error.value = 'Las contraseñas no coinciden'; return }
  if (form.next === form.current) { error.value = 'La nueva contraseña debe ser distinta de la actual'; return }

  loading.value = true
  try {
    await api.post('/api/v1/auth/update-password', {
      data: {
        current_password: form.current,
        password: form.next,
        confirm_password: form.confirm,
      },
    })
    // El backend ya invalidó el token con el que veníamos: no hay forma de
    // seguir navegando, hay que volver a entrar.
    toast.success('Contraseña actualizada. Entra de nuevo.')
    await authStore.logout()
    router.push('/login')
  } catch (e: any) {
    error.value = e.message || 'No pudimos cambiar la contraseña'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
/* Solo el medidor de fuerza: no existe como primitivo porque es propio de
   esta pantalla. Todo lo demás sale de los t-* de main.scss. */
.cpwd__alert { margin-bottom: 12px; }

.cpwd__meter { display: flex; align-items: center; gap: 9px; margin-top: 9px; height: 5px; }
.cpwd__meterbar {
  height: 5px; border-radius: 999px; flex-shrink: 0;
  transition: width 0.25s ease, background 0.25s ease;
  &--weak { background: var(--c-danger); }
  &--ok { background: #c77b1f; }
  &--strong { background: var(--c-success); }
}
.cpwd__meterlabel { font-size: 11.5px; font-weight: 700; color: var(--c-text-sec); white-space: nowrap; }
</style>
