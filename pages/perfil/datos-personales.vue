<template>
  <div class="screen--narrow">
    <AppPageHeader title="Datos personales" back-to="/perfil" />

    <main class="screen-body">
      <section class="t-block">
        <div class="t-section">
          <div class="t-section__title">Tus datos</div>
          <!-- En lectura la acción es "Editar"; en edición desaparece, porque
               los botones de abajo ya son los que mandan. -->
          <button v-if="!editing" class="t-section__action" @click="startEdit">Editar</button>
        </div>

        <div class="t-card t-list">
          <div class="t-field" :class="{ 't-field--edit': editing }">
            <label class="t-field__label" for="dp-nombre">Nombre completo</label>
            <div v-if="editing" class="t-field__row">
              <input id="dp-nombre" v-model="form.name" type="text" class="t-field__input" placeholder="Tu nombre">
            </div>
            <div v-else class="t-field__static" :class="{ 't-field__static--empty': !savedName }">
              {{ savedName || 'Sin nombre' }}
            </div>
          </div>

          <div class="t-field" :class="{ 't-field--edit': editing }">
            <label class="t-field__label" for="dp-correo">Correo electrónico</label>
            <div v-if="editing" class="t-field__row">
              <input id="dp-correo" v-model="form.email" type="email" class="t-field__input" placeholder="tu@correo.com">
            </div>
            <div v-else class="t-field__static">{{ savedEmail }}</div>
            <p v-if="editing && emailChanged" class="t-field__hint">
              <span class="material-symbols-outlined">info</span>
              Al guardar, deberás verificar el nuevo correo antes de continuar.
            </p>
          </div>

          <div class="t-field" :class="{ 't-field--edit': editing }">
            <label class="t-field__label" for="dp-tel">Teléfono</label>
            <div v-if="editing" class="t-field__row">
              <input id="dp-tel" v-model="form.phone" type="tel" class="t-field__input" placeholder="+52 555 000 0000">
            </div>
            <div v-else class="t-field__static" :class="{ 't-field__static--empty': !savedPhone }">
              {{ savedPhone || 'Sin teléfono' }}
            </div>
          </div>
        </div>
      </section>

      <section class="t-block t-block--last">
        <div v-if="error" class="t-alert t-alert--danger dp__alert">
          <span class="material-symbols-outlined">error</span>
          <div>{{ error }}</div>
        </div>

        <div v-if="saved" class="t-alert t-alert--ok dp__alert">
          <span class="material-symbols-outlined">check_circle</span>
          <div>Datos guardados correctamente</div>
        </div>

        <div v-if="editing" class="t-btnrow">
          <button class="t-btn t-btn--ghost" :disabled="loading" @click="cancelEdit">
            Cancelar
          </button>
          <button class="t-btn t-btn--primary" :disabled="loading || !hasChanges" @click="handleSave">
            <span class="material-symbols-outlined" :class="{ 't-spin': loading }">
              {{ loading ? 'progress_activity' : 'save' }}
            </span>
            {{ loading ? 'Guardando…' : 'Guardar' }}
          </button>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'resident', middleware: 'auth' })

const authStore = useAuthStore()
const api = useApi()
const router = useRouter()
const route = useRoute()

const editing = ref(false)
const loading = ref(false)
const saved   = ref(false)
const error   = ref('')

// Lo guardado vive en el store; `form` es solo el borrador de la edición. Al
// separarlos, Cancelar es tan simple como tirar el borrador.
const savedName  = computed(() => authStore.user?.name  || '')
const savedEmail = computed(() => authStore.user?.email || '')
const savedPhone = computed(() => authStore.user?.phone || '')

const form = reactive({ name: '', email: '', phone: '' })

function startEdit() {
  form.name  = savedName.value
  form.email = savedEmail.value
  form.phone = savedPhone.value
  error.value = ''
  saved.value = false
  editing.value = true
}

function cancelEdit() {
  editing.value = false
  error.value = ''
}

const emailChanged = computed(() => form.email.trim().toLowerCase() !== savedEmail.value)
const hasChanges   = computed(() =>
  form.name.trim()  !== savedName.value ||
  form.phone.trim() !== savedPhone.value ||
  emailChanged.value
)

// El lápiz del perfil entra con ?editar=1 y abre directo en edición.
onMounted(() => { if (route.query.editar) startEdit() })

async function handleSave() {
  error.value = ''
  if (!form.name.trim()) { error.value = 'El nombre es requerido'; return }
  loading.value = true
  try {
    const res = await api.patch<{ data: { user: any }; email_changed?: boolean }>(
      '/api/v1/auth/me',
      { data: { name: form.name.trim(), phone: form.phone.trim() || null, email: form.email.trim().toLowerCase() || undefined } }
    )
    // OJO: pasar por setUser, no mutar authStore.user directo — setUser es
    // quien sincroniza la copia persistida en localStorage. Mutando el objeto
    // el cambio se veía en pantalla pero se perdía al recargar.
    if (authStore.user) {
      await authStore.setUser({ ...authStore.user, ...res.data.user })
    }
    if (res.email_changed) {
      if (authStore.user) authStore.user.email_verified = false
      router.push('/verificar-correo-pendiente')
    } else {
      editing.value = false
      saved.value = true
      setTimeout(() => { saved.value = false }, 3000)
    }
  } catch (e: any) {
    error.value = e.message || 'Error al guardar'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* Todo lo visual sale de los primitivos t-* de main.scss. Aquí solo queda lo
   que es propio de esta pantalla. */
.dp__alert { margin-bottom: 12px; }
</style>
