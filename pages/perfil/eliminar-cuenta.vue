<template>
  <div class="screen--narrow">
    <AppPageHeader title="Eliminar cuenta" back-to="/perfil" />

    <main class="screen-body">
      <section class="t-block">
        <div class="t-state">
          <span class="material-symbols-outlined t-state__icon del__icon">heart_broken</span>
          <h1 class="t-state__title">¿Seguro que quieres irte?</h1>
          <p class="t-state__text">
            Esta acción no se puede deshacer desde la app. Antes de continuar,
            lee qué pasa con tu cuenta.
          </p>
        </div>
      </section>

      <!-- Consecuencias explícitas. Una baja de cuenta que solo dice
           "¿estás seguro?" no es consentimiento informado. -->
      <section class="t-block">
        <div class="t-section"><div class="t-section__title">Qué va a pasar</div></div>

        <div class="t-card t-list">
          <div class="t-row t-row--top">
            <span class="t-row__icon"><span class="material-symbols-outlined">key_off</span></span>
            <span class="t-row__text">
              <span class="t-row__label">Pierdes el acceso</span>
              <span class="t-row__sub">Tu QR deja de servir y ya no podrás abrir puertas ni invitar visitas.</span>
            </span>
          </div>
          <div v-if="hasSubscription" class="t-row t-row--top">
            <span class="t-row__icon"><span class="material-symbols-outlined">credit_card_off</span></span>
            <span class="t-row__text">
              <span class="t-row__label">Se cancela tu suscripción</span>
              <span class="t-row__sub">No se te vuelve a cobrar. Los pagos ya hechos no se reembolsan.</span>
            </span>
          </div>
          <div class="t-row t-row--top">
            <span class="t-row__icon"><span class="material-symbols-outlined">person_off</span></span>
            <span class="t-row__text">
              <span class="t-row__label">Tus datos personales se anonimizan</span>
              <span class="t-row__sub">Tu nombre, correo y teléfono dejan de estar asociados a la cuenta.</span>
            </span>
          </div>
          <div class="t-row t-row--top">
            <span class="t-row__icon"><span class="material-symbols-outlined">history</span></span>
            <span class="t-row__text">
              <span class="t-row__label">El historial de accesos se conserva</span>
              <span class="t-row__sub">
                La comunidad lo necesita como registro de seguridad, pero queda sin tus datos personales.
              </span>
            </span>
          </div>
          <div v-if="isOwner" class="t-row t-row--top">
            <span class="t-row__icon t-row__icon--danger"><span class="material-symbols-outlined">home</span></span>
            <span class="t-row__text">
              <span class="t-row__label">Eres propietario de tu unidad</span>
              <span class="t-row__sub">
                Al darte de baja, la administración tendrá que reasignar la unidad. Avísales antes.
              </span>
            </span>
          </div>
        </div>
      </section>

      <!-- Alternativas antes del botón rojo: mucha gente llega aquí queriendo
           dejar de pagar, no desaparecer. -->
      <section v-if="hasSubscription || contactEmail" class="t-block">
        <div class="t-section"><div class="t-section__title">¿Solo quieres una pausa?</div></div>

        <div class="t-card t-list">
          <NuxtLink v-if="hasSubscription" class="t-row t-row--btn" to="/perfil/suscripcion">
            <span class="t-row__icon t-row__icon--accent"><span class="material-symbols-outlined">pause_circle</span></span>
            <span class="t-row__text">
              <span class="t-row__label">Cancelar solo la suscripción</span>
              <span class="t-row__sub">Conservas tu cuenta y tu historial</span>
            </span>
            <span class="material-symbols-outlined t-row__chevron">chevron_right</span>
          </NuxtLink>
          <a v-if="contactEmail" class="t-row t-row--btn" :href="`mailto:${contactEmail}`">
            <span class="t-row__icon t-row__icon--accent"><span class="material-symbols-outlined">forum</span></span>
            <span class="t-row__text">
              <span class="t-row__label">Hablar con administración</span>
              <span class="t-row__sub">Quizá puedan resolver el problema</span>
            </span>
            <span class="material-symbols-outlined t-row__chevron">chevron_right</span>
          </a>
        </div>
      </section>

      <!-- Confirmación con fricción a propósito: escribir la palabra y algo
           que solo la persona sepa. El backend valida lo mismo; aquí solo se
           evita el clic accidental.
           Quien entró con Google o Apple nunca eligió una contraseña —la suya
           la generó el alta y nadie la conoce—, así que a esas cuentas se les
           pide teclear su correo. Pedirles la contraseña las dejaba sin poder
           darse de baja jamás. -->
      <section class="t-block t-block--last">
        <div class="t-section"><div class="t-section__title">Confirmación</div></div>

        <div class="t-card t-list">
          <div class="t-field">
            <label class="t-field__label" for="del-word">Escribe ELIMINAR para confirmar</label>
            <div class="t-field__row">
              <input
                id="del-word"
                v-model="word"
                class="t-field__input"
                autocomplete="off"
                autocapitalize="characters"
                :placeholder="CONFIRM_WORD"
              >
            </div>
          </div>

          <div v-if="socialOnly" class="t-field">
            <label class="t-field__label" for="del-mail">Escribe tu correo</label>
            <div class="t-field__row">
              <input
                id="del-mail"
                v-model="emailTyped"
                type="email"
                class="t-field__input"
                autocomplete="off"
                autocapitalize="none"
                :placeholder="userEmail"
              >
            </div>
            <p class="t-field__hint">
              Entraste con {{ providerLabel }}, así que no tienes contraseña que
              escribir. Teclea tu correo para confirmar que eres tú.
            </p>
          </div>

          <div v-else class="t-field">
            <label class="t-field__label" for="del-pwd">Tu contraseña</label>
            <div class="t-field__row">
              <input
                id="del-pwd"
                v-model="password"
                :type="showPwd ? 'text' : 'password'"
                class="t-field__input"
                autocomplete="current-password"
                placeholder="Para verificar que eres tú"
              >
              <button type="button" class="t-field__btn" :aria-label="showPwd ? 'Ocultar' : 'Mostrar'" @click="showPwd = !showPwd">
                <span class="material-symbols-outlined">{{ showPwd ? 'visibility_off' : 'visibility' }}</span>
              </button>
            </div>
          </div>
        </div>

        <div v-if="error" class="t-alert t-alert--danger del__alert">
          <span class="material-symbols-outlined">error</span>
          <div>{{ error }}</div>
        </div>

        <button class="t-btn t-btn--danger del__btn" :disabled="!canSubmit || loading" @click="confirmDelete">
          <span class="material-symbols-outlined" :class="{ 't-spin': loading }">
            {{ loading ? 'progress_activity' : 'delete_forever' }}
          </span>
          {{ loading ? 'Dando de baja…' : 'Eliminar mi cuenta' }}
        </button>

        <NuxtLink class="t-btn t-btn--link" to="/perfil">Mejor no, volver a mi perfil</NuxtLink>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'resident', middleware: 'auth' })

const CONFIRM_WORD = 'ELIMINAR'

const api = useApi()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

const word = ref('')
const password = ref('')
const emailTyped = ref('')
const showPwd = ref(false)
const loading = ref(false)
const error = ref('')

const hasSubscription = ref(false)
const contactEmail = ref('')

const isOwner = computed(() => authStore.currentMembership?.role === 'owner')

// `social_only` lo manda el backend: es cierto solo mientras la persona no
// haya establecido una contraseña propia.
const socialOnly = computed(() => !!authStore.user?.social_only)
const userEmail = computed(() => authStore.user?.email || '')
const providerLabel = computed(() => (authStore.user?.oauth_provider === 'apple' ? 'Apple' : 'Google'))

const wordOk = computed(() => word.value.trim().toUpperCase() === CONFIRM_WORD)
const canSubmit = computed(() => {
  if (!wordOk.value) return false
  if (socialOnly.value) {
    return emailTyped.value.trim().toLowerCase() === userEmail.value.toLowerCase()
  }
  return password.value.length > 0
})

async function confirmDelete() {
  if (!canSubmit.value || loading.value) return
  error.value = ''
  loading.value = true
  try {
    await api.del('/api/v1/auth/me', socialOnly.value
      ? { email_confirmation: emailTyped.value.trim() }
      : { password: password.value })
    // La sesión ya no vale nada del lado del servidor: limpiar la local antes
    // de navegar, o el middleware de auth reintentaría con un token muerto.
    await authStore.logout()
    toast.info('Tu cuenta fue dada de baja.')
    router.push('/login')
  } catch (e: any) {
    error.value = e.message || 'No pudimos dar de baja tu cuenta'
    loading.value = false
  }
}

onMounted(async () => {
  // Ambas consultas son para adaptar el texto, no para bloquear la pantalla:
  // si fallan, la baja sigue disponible con el copy genérico.
  api.get<{ data: any }>('/api/v1/billing')
    .then((res) => { hasSubscription.value = !!res.data?.entitled })
    .catch(() => { /* sin dato, no se menciona la suscripción */ })

  const m = authStore.currentMembership
  if (!m) return
  api.get<{ data: any }>(`/api/v1/communities/${m.community_id}`)
    .then((res) => { contactEmail.value = res.data?.contact_email || '' })
    .catch(() => { /* sin contacto, no se ofrece esa alternativa */ })
})
</script>

<style scoped>
/* Solo lo propio de esta pantalla; el resto sale de los t-* de main.scss. */
.del__icon { color: var(--c-danger); opacity: 0.85; }
.del__alert { margin-top: 14px; }
.del__btn { margin-top: 14px; }
</style>
