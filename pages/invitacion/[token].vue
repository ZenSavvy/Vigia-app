<template>
  <div class="screen--narrow">
    <AppPageHeader title="Invitación" back-to="/" />

    <main class="screen-body">
      <div v-if="loading" class="t-loading">
        <span class="material-symbols-outlined t-spin">progress_activity</span>
        Buscando tu invitación…
      </div>

      <!-- Inválida, caducada, revocada o ya usada: el backend no distingue
           entre ellas a propósito, así que aquí tampoco se inventa un motivo. -->
      <section v-else-if="invalid" class="t-block t-block--last">
        <div class="t-state">
          <span class="material-symbols-outlined t-state__icon">link_off</span>
          <h1 class="t-state__title">Esta invitación ya no sirve</h1>
          <p class="t-state__text">
            Pudo haber expirado, haberse cancelado, o ya la usaste.
            Pídele a quien te invitó que te mande una nueva.
          </p>
        </div>
        <NuxtLink class="t-btn t-btn--ghost inv__btn" to="/">Ir al inicio</NuxtLink>
      </section>

      <template v-else>
        <section class="t-block">
          <div class="t-state">
            <span class="material-symbols-outlined t-state__icon inv__icon">home</span>
            <h1 class="t-state__title">{{ data.invited_by }} te invitó a su hogar</h1>
            <p class="t-state__text">
              {{ data.community }}<span v-if="data.unit"> · {{ data.unit }}</span>
            </p>
          </div>
        </section>

        <section class="t-block">
          <div class="t-section"><div class="t-section__title">Qué vas a poder hacer</div></div>
          <div class="t-card t-list">
            <div class="t-row t-row--top">
              <span class="t-row__icon t-row__icon--accent"><span class="material-symbols-outlined">key</span></span>
              <span class="t-row__text">
                <span class="t-row__label">Abrir la puerta</span>
                <span class="t-row__sub">Desde tu teléfono, sin llaves ni control</span>
              </span>
            </div>
            <div class="t-row t-row--top">
              <span class="t-row__icon t-row__icon--accent"><span class="material-symbols-outlined">qr_code_2</span></span>
              <span class="t-row__text">
                <span class="t-row__label">Tu código de acceso personal</span>
                <span class="t-row__sub">Un QR propio, distinto al de los demás</span>
              </span>
            </div>
            <div class="t-row t-row--top">
              <span class="t-row__icon t-row__icon--accent"><span class="material-symbols-outlined">person_add</span></span>
              <span class="t-row__text">
                <span class="t-row__label">Registrar tus visitas</span>
                <span class="t-row__sub">Con pase temporal para quien venga a verte</span>
              </span>
            </div>
          </div>
        </section>

        <section class="t-block t-block--last">
          <!-- La invitación está atada a un correo. Decirlo ANTES de que la
               persona se registre le evita crear una cuenta con otro correo y
               chocar con el error hasta el final. -->
          <div class="t-alert t-alert--info inv__alert">
            <span class="material-symbols-outlined">mail</span>
            <div>Esta invitación es solo para <strong>{{ data.email }}</strong>.</div>
          </div>

          <div v-if="error" class="t-alert t-alert--danger inv__alert">
            <span class="material-symbols-outlined">error</span>
            <div>{{ error }}</div>
          </div>

          <!-- Con sesión iniciada -->
          <template v-if="authStore.isAuthenticated">
            <div v-if="wrongAccount" class="t-alert t-alert--warn inv__alert">
              <span class="material-symbols-outlined">swap_horiz</span>
              <div>
                <div class="t-alert__title">Estás en otra cuenta</div>
                <div class="t-alert__text">
                  Entraste como {{ authStore.user?.email }}. Cambia a
                  {{ data.email }} para aceptar.
                </div>
              </div>
            </div>

            <button
              v-if="!wrongAccount"
              class="t-btn t-btn--primary"
              :disabled="accepting"
              @click="accept"
            >
              <span class="material-symbols-outlined" :class="{ 't-spin': accepting }">
                {{ accepting ? 'progress_activity' : 'check' }}
              </span>
              {{ accepting ? 'Uniéndote…' : 'Aceptar y unirme' }}
            </button>

            <button v-else class="t-btn t-btn--primary" @click="switchAccount">
              <span class="material-symbols-outlined">logout</span>
              Entrar con {{ data.email }}
            </button>
          </template>

          <!-- Sin sesión -->
          <template v-else>
            <NuxtLink class="t-btn t-btn--primary" :to="`/registro?next=${encodedPath}`">
              <span class="material-symbols-outlined">person_add</span>
              Crear mi cuenta
            </NuxtLink>
            <NuxtLink class="t-btn t-btn--ghost inv__btn" :to="`/login?next=${encodedPath}`">
              Ya tengo cuenta
            </NuxtLink>
          </template>
        </section>
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
// Sin `middleware: 'auth'` a propósito: hay que poder VER a qué te invitan
// antes de tener cuenta. Aceptar sí exige sesión, y de eso se encarga el
// backend.
definePageMeta({ layout: 'resident' })

const route = useRoute()
const router = useRouter()
const api = useApi()
const toast = useToast()
const authStore = useAuthStore()

const token = computed(() => String(route.params.token || ''))
const encodedPath = computed(() => encodeURIComponent(`/invitacion/${token.value}`))

const loading = ref(true)
const invalid = ref(false)
const accepting = ref(false)
const error = ref('')
const data = ref<any>({})

// El backend rechaza el correo que no coincide, pero avisarlo aquí evita que
// alguien llene el formulario de aceptación para chocar contra un 403.
const wrongAccount = computed(() =>
  authStore.isAuthenticated &&
  !!data.value.email &&
  authStore.user?.email?.toLowerCase() !== data.value.email.toLowerCase()
)

async function load() {
  try {
    const res = await api.get<{ data: any }>(`/api/v1/household-invitations/${token.value}`)
    data.value = res.data
  } catch {
    invalid.value = true
  } finally {
    loading.value = false
  }
}

async function accept() {
  accepting.value = true
  error.value = ''
  try {
    await api.post(`/api/v1/household-invitations/${token.value}/accept`, {})
    // La membresía cambió: recargarla antes de navegar, o la home se pintaría
    // como si la persona siguiera sin hogar.
    await refreshMemberships()
    toast.success('¡Bienvenido a tu nuevo hogar!')
    router.push('/')
  } catch (e: any) {
    error.value = e.message || 'No pudimos aceptar la invitación'
    accepting.value = false
  }
}

async function refreshMemberships() {
  try {
    const res = await api.get<{ data: any[] }>('/api/v1/memberships')
    authStore.setMemberships(res.data || [])
  } catch { /* si falla, la home la recarga por su cuenta */ }
}

async function switchAccount() {
  await authStore.logout()
  router.push(`/login?next=${encodedPath.value}`)
}

onMounted(load)
</script>

<style scoped>
.inv__icon { color: var(--accent); opacity: 1; }
.inv__alert { margin-bottom: 12px; }
.inv__btn { margin-top: 10px; }
</style>
