<template>
  <div class="screen--narrow">
    <AppPageHeader title="Mi hogar" :subtitle="unitLabel" back-to="/perfil" />

    <main class="screen-body">
      <div v-if="loading" class="t-loading">
        <span class="material-symbols-outlined t-spin">progress_activity</span>
        Cargando tu hogar…
      </div>

      <template v-else>
        <!-- ── Miembros ───────────────────────────────── -->
        <section class="t-block">
          <div class="t-section">
            <span class="t-section__title">
              Quién vive aquí
              <span v-if="members.length" class="t-section__count">{{ members.length }}</span>
            </span>
          </div>

          <div class="t-card t-list">
            <div v-for="m in members" :key="m.id" class="t-row">
              <span class="t-row__icon hogar__initials">{{ initials(m.name) }}</span>
              <span class="t-row__text">
                <span class="t-row__label">{{ m.name }}</span>
                <span class="t-row__sub">{{ m.role === 'owner' ? 'Propietario' : 'Residente' }}</span>
              </span>

              <span v-if="m.role === 'owner'" class="t-chip t-chip--muted">Dueño</span>

              <!-- Quitar: solo el dueño, solo sobre residentes, nunca sobre sí
                   mismo. Dos toques a propósito — sacar a alguien le corta el
                   acceso al instante y no se deshace solo. -->
              <template v-else-if="isOwner">
                <button
                  v-if="confirmingId !== m.id"
                  class="hogar__remove"
                  aria-label="Quitar del hogar"
                  @click="confirmingId = m.id"
                >
                  <span class="material-symbols-outlined">person_remove</span>
                </button>
                <span v-else class="hogar__confirm">
                  <button class="hogar__confirmno" @click="confirmingId = null">Cancelar</button>
                  <button class="hogar__confirmyes" :disabled="removing === m.id" @click="removeMember(m)">
                    {{ removing === m.id ? '…' : 'Quitar' }}
                  </button>
                </span>
              </template>
            </div>
          </div>
        </section>

        <!-- ── Invitaciones pendientes ────────────────── -->
        <section v-if="isOwner && pending.length" class="t-block">
          <div class="t-section">
            <span class="t-section__title">
              Invitaciones enviadas
              <span class="t-section__count">{{ pending.length }}</span>
            </span>
          </div>

          <div class="t-card t-list">
            <div v-for="i in pending" :key="i.id" class="t-row">
              <span class="t-row__icon"><span class="material-symbols-outlined">outgoing_mail</span></span>
              <span class="t-row__text">
                <span class="t-row__label">{{ i.email }}</span>
                <span class="t-row__sub">
                  {{ i.relationship ? `${i.relationship} · ` : '' }}Expira el {{ formatDateLong(i.expires_at) }}
                </span>
              </span>
              <button class="hogar__cancel" :disabled="cancelling === i.id" @click="cancelInvite(i)">
                {{ cancelling === i.id ? '…' : 'Cancelar' }}
              </button>
            </div>
          </div>
        </section>

        <!-- ── Invitar ────────────────────────────────── -->
        <!-- Solo el dueño. Si cualquier residente pudiera invitar, el hogar
             crecería sin que el dueño se entere. -->
        <section v-if="isOwner" class="t-block t-block--last">
          <div class="t-section"><div class="t-section__title">Invitar a alguien</div></div>

          <div class="t-card t-list">
            <div class="t-field t-field--edit">
              <label class="t-field__label" for="h-email">Correo electrónico</label>
              <div class="t-field__row">
                <input
                  id="h-email"
                  v-model="form.email"
                  type="email"
                  class="t-field__input"
                  autocomplete="off"
                  placeholder="correo@ejemplo.com"
                >
              </div>
            </div>
            <div class="t-field t-field--edit">
              <label class="t-field__label" for="h-rel">Parentesco (opcional)</label>
              <div class="t-field__row">
                <input
                  id="h-rel"
                  v-model="form.relationship"
                  type="text"
                  class="t-field__input"
                  placeholder="Esposa, hijo, inquilino…"
                  @keyup.enter="invite"
                >
              </div>
            </div>
          </div>

          <div class="t-alert t-alert--info hogar__alert">
            <span class="material-symbols-outlined">info</span>
            <div>
              Le llega un correo con un enlace válido 7 días. Al aceptarlo podrá
              abrir la puerta y tener su propio código de acceso. Puedes quitarlo
              cuando quieras.
            </div>
          </div>

          <div v-if="error" class="t-alert t-alert--danger hogar__alert">
            <span class="material-symbols-outlined">error</span>
            <div>{{ error }}</div>
          </div>

          <button class="t-btn t-btn--primary" :disabled="sending || !form.email.trim()" @click="invite">
            <span class="material-symbols-outlined" :class="{ 't-spin': sending }">
              {{ sending ? 'progress_activity' : 'send' }}
            </span>
            {{ sending ? 'Enviando…' : 'Enviar invitación' }}
          </button>
        </section>

        <!-- Un residente no ve el formulario, pero sí tiene que entender por
             qué no lo ve. Un espacio vacío parecería un error. -->
        <section v-else class="t-block t-block--last">
          <div class="t-alert t-alert--info">
            <span class="material-symbols-outlined">lock</span>
            <div>Solo el propietario del hogar puede invitar a más personas.</div>
          </div>
        </section>
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'resident', middleware: 'auth' })

const api = useApi()
const toast = useToast()
const authStore = useAuthStore()

const loading = ref(true)
const sending = ref(false)
const cancelling = ref<string | null>(null)
const confirmingId = ref<string | null>(null)
const removing = ref<string | null>(null)
const error = ref('')
const members = ref<any[]>([])
const invitations = ref<any[]>([])
const form = reactive({ email: '', relationship: '' })

const membership = computed(() => authStore.currentMembership)
const isOwner = computed(() => membership.value?.role === 'owner')
const pending = computed(() => invitations.value.filter(i => i.status === 'pending'))

const unitLabel = computed(() => {
  const u = authStore.currentUnit
  if (!u) return ''
  return u.building ? `${u.building} · Depto ${u.unit_number}` : `Depto ${u.unit_number}`
})

function basePath() {
  const m = membership.value
  return `/api/v1/communities/${m?.community_id}/units/${m?.unit_id}`
}

async function load() {
  const m = membership.value
  if (!m) { loading.value = false; return }
  try {
    const res = await api.get<{ data: any[] }>(`${basePath()}/members`)
    members.value = (res.data || []).map(normalizeUnitMember)
  } catch { /* se queda vacío */ }

  // Las invitaciones son cosa del dueño; a un residente el backend le
  // respondería 403 y no tiene caso pedirlas.
  if (isOwner.value) {
    try {
      const res = await api.get<{ data: any[] }>(`${basePath()}/household-invitations`)
      invitations.value = res.data || []
    } catch { /* sin listado */ }
  }
  loading.value = false
}

async function invite() {
  const email = form.email.trim().toLowerCase()
  if (!email || sending.value) return
  error.value = ''
  // Sin esto, "name@" viajaba al backend y volvía el resumen de validación de
  // Rails en inglés (QA PrimeTestLab Nº 6679, M-03/S-03).
  if (!isValidEmail(email)) {
    error.value = EMAIL_INVALID_MSG
    return
  }
  sending.value = true
  try {
    await api.post(`${basePath()}/household-invitations`, {
      data: { email, relationship: form.relationship.trim() || undefined },
    })
    toast.success(`Invitación enviada a ${email}`)
    form.email = ''
    form.relationship = ''
    await load()
  } catch (e: any) {
    error.value = e.message || 'No pudimos enviar la invitación'
  } finally {
    sending.value = false
  }
}

async function removeMember(m: any) {
  removing.value = m.id
  try {
    await api.del(`${basePath()}/members/${m.id}`)
    members.value = members.value.filter(x => x.id !== m.id)
    confirmingId.value = null
    toast.info(`${m.name} ya no forma parte de tu hogar`)
  } catch (e: any) {
    toast.error(e.message || 'No pudimos quitar a esta persona')
  } finally {
    removing.value = null
  }
}

async function cancelInvite(inv: any) {
  cancelling.value = inv.id
  try {
    await api.del(`${basePath()}/household-invitations/${inv.id}`)
    invitations.value = invitations.value.filter(i => i.id !== inv.id)
    toast.info('Invitación cancelada')
  } catch (e: any) {
    toast.error(e.message || 'No pudimos cancelarla')
  } finally {
    cancelling.value = null
  }
}

onMounted(load)
</script>

<style scoped>
.hogar__initials { font-size: 14px; font-weight: 800; color: var(--c-text-sec); }
.hogar__alert { margin-top: 12px; margin-bottom: 12px; }
.hogar__cancel {
  flex-shrink: 0; padding: 7px 13px; border-radius: 999px; cursor: pointer;
  background: var(--c-chip); border: none; color: var(--c-danger);
  font-family: var(--font-primary); font-size: 12.5px; font-weight: 700;
}
.hogar__cancel:disabled { opacity: 0.5; cursor: default; }

.hogar__remove {
  flex-shrink: 0; width: 34px; height: 34px; border-radius: 10px; cursor: pointer;
  background: var(--c-chip); border: none;
  display: flex; align-items: center; justify-content: center;
  .material-symbols-outlined { font-size: 18px; color: var(--c-text-sec); }
}
.hogar__confirm { display: flex; gap: 6px; flex-shrink: 0; }
.hogar__confirmno,
.hogar__confirmyes {
  padding: 7px 12px; border-radius: 999px; cursor: pointer; border: none;
  font-family: var(--font-primary); font-size: 12.5px; font-weight: 700;
}
.hogar__confirmno { background: var(--c-chip); color: var(--c-text-sec); }
.hogar__confirmyes { background: var(--c-danger); color: #fff; }
.hogar__confirmyes:disabled { opacity: 0.6; cursor: default; }
</style>
