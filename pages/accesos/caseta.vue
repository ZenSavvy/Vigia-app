<template>
  <div>
    <Transition name="banner">
      <div v-if="notification" class="notif-banner">
        <span class="material-symbols-outlined">notifications_active</span>
        <span>{{ notification }}</span>
        <button class="notif-banner__close" @click="notification = ''">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>
    </Transition>

    <div class="category-cards">
      <div :class="['category-card', { 'category-card--active': activeSection === 'residentes' }]" @click="activeSection = 'residentes'">
        <div class="category-card__icon"><span class="material-symbols-outlined">home</span></div>
        <div class="category-card__text">
          <div class="category-card__title">Residentes</div>
          <div class="category-card__desc">Acceso vehicular habitual</div>
        </div>
        <div v-if="activeSection === 'residentes'" class="category-card__check">
          <span class="material-symbols-outlined">check_circle</span>
        </div>
      </div>

      <div :class="['category-card', { 'category-card--active': activeSection === 'visitantes' }]" @click="activeSection = 'visitantes'">
        <div class="category-card__icon"><span class="material-symbols-outlined">person_add</span></div>
        <div class="category-card__text">
          <div class="category-card__title">Visitantes</div>
          <div class="category-card__desc">Invitaciones y visitas</div>
        </div>
        <div v-if="activeSection === 'visitantes'" class="category-card__check">
          <span class="material-symbols-outlined">check_circle</span>
        </div>
      </div>
    </div>

    <div v-if="intercoms.length > 0" class="door-section">
      <div class="datetime-field__label" style="margin-bottom: 0.5rem;">ABRIR PUERTA</div>
      <div class="door-grid">
        <button
          v-for="device in intercoms"
          :key="device.id"
          :class="['door-btn', { 'door-btn--loading': openingDoor === device.id, 'door-btn--success': doorSuccess === device.id }]"
          :disabled="!!openingDoor"
          @click="openDoor(device)"
        >
          <span class="material-symbols-outlined">
            {{ openingDoor === device.id ? 'sync' : doorSuccess === device.id ? 'check_circle' : 'lock_open' }}
          </span>
          <span>{{ device.name }}</span>
          <span class="door-btn__location">{{ device.location }}</span>
        </button>
      </div>
    </div>

    <div class="entry-grid">
      <button class="entry-btn entry-btn--entrada" :disabled="logLoading" @click="logEvent('Peatonal Entrada')">
        <span class="material-symbols-outlined">{{ logLoading ? 'sync' : 'login' }}</span>
        <span>Peatonal Entrada</span>
      </button>
      <button class="entry-btn entry-btn--salida" :disabled="logLoading" @click="logEvent('Peatonal Salida')">
        <span class="material-symbols-outlined">{{ logLoading ? 'sync' : 'logout' }}</span>
        <span>Peatonal Salida</span>
      </button>
    </div>

    <div class="datetime-row">
      <div class="datetime-field">
        <div class="datetime-field__label">FECHA/HORA DE INICIO</div>
        <div class="datetime-field__input">
          <input v-model="dateFrom" type="datetime-local" class="datetime-input" />
          <span class="material-symbols-outlined">calendar_today</span>
        </div>
      </div>
      <div class="datetime-field">
        <div class="datetime-field__label">FECHA/HORA DE TÉRMINO</div>
        <div class="datetime-field__input">
          <input v-model="dateTo" type="datetime-local" class="datetime-input" />
          <span class="material-symbols-outlined">calendar_today</span>
        </div>
      </div>
    </div>

    <div v-if="activeSection === 'visitantes'" class="form-group" style="margin-bottom: 1rem;">
      <div class="datetime-field__label">NOMBRE DEL VISITANTE</div>
      <input v-model="visitorName" type="text" class="datetime-input" style="width:100%; padding: 0.625rem 0.75rem;" placeholder="Ej. Juan Pérez (opcional)" />
    </div>

    <div style="display: flex; flex-direction: column; gap: 0.75rem; margin-top: 0.25rem;">
      <button class="btn-primary" :disabled="codeLoading" @click="handleGenerate('qr')">
        <span class="material-symbols-outlined">{{ codeLoading && pendingType === 'qr' ? 'sync' : 'qr_code_2' }}</span>
        Generar Código QR
      </button>
      <button class="btn-action-secondary" :disabled="codeLoading" @click="handleGenerate('numeric')">
        <span class="material-symbols-outlined">{{ codeLoading && pendingType === 'numeric' ? 'sync' : 'dialpad' }}</span>
        Código Numérico
      </button>
    </div>

    <div v-if="eventLog.length > 0">
      <div class="section-header" style="margin-top: 1.5rem;">
        <h2>Registro de Hoy</h2>
        <span class="see-all">{{ eventLog.length }} eventos</span>
      </div>
      <div class="card" style="padding: 0 1rem;">
        <div v-for="(event, i) in eventLog" :key="i" class="list-item">
          <div :class="['list-item__icon', event.entrada ? 'list-item__icon--success' : 'list-item__icon--primary']">
            <span class="material-symbols-outlined">{{ event.entrada ? 'login' : 'logout' }}</span>
          </div>
          <div class="list-item__content">
            <div class="title">{{ event.action }}</div>
            <div class="subtitle">{{ activeSection === 'visitantes' ? 'Visitante' : 'Residente' }}</div>
          </div>
          <div style="font-size: 0.7rem; color: var(--text-light);">{{ event.time }}</div>
        </div>
      </div>
    </div>

    <!-- Code sheet -->
    <Teleport to="body">
      <Transition name="sheet">
        <div v-if="showCodeSheet" class="modal-overlay" @click.self="showCodeSheet = false">
          <div class="modal-sheet" style="text-align: center;">
            <div class="modal-sheet__handle" />
            <div class="modal-sheet__title">{{ codeType === 'qr' ? 'Código QR Generado' : 'Código Numérico' }}</div>
            <div class="modal-sheet__subtitle">Muéstraselo al visitante en la entrada</div>
            <div v-if="codeType === 'qr'" style="background: var(--surface); border-radius: 0.875rem; padding: 1.25rem; display: inline-block; margin: 1rem 0;">
              <QRPlaceholder :size="130" />
            </div>
            <div v-else class="generated-code" style="margin: 1rem 0;">
              <span v-for="(d, i) in generatedCode" :key="i" class="generated-code__digit">{{ d }}</span>
            </div>
            <div style="display: flex; align-items: center; justify-content: center; gap: 0.375rem; font-size: 0.78rem; color: var(--text-muted); margin-bottom: 1rem;">
              <span class="material-symbols-outlined" style="font-size: 16px;">schedule</span>
              Válido hasta {{ displayDateTo }}
            </div>
            <button class="btn-primary" @click="showCodeSheet = false">Listo</button>
          </div>
        </div>
      </Transition>
    </Teleport>

    <Teleport to="body">
      <Transition name="toast">
        <div v-if="toastMsg" class="toast-notification">
          <span class="material-symbols-outlined">check_circle</span>
          {{ toastMsg }}
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'default', middleware: 'auth' })

const authStore = useAuthStore()
const api = useApi()

const intercoms = ref<any[]>([])
const openingDoor = ref<string | null>(null)
const doorSuccess = ref<string | null>(null)

async function loadIntercoms() {
  const communityId = authStore.currentMembership?.community_id
  if (!communityId) return
  try {
    const res = await api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/devices?admin=true`)
    intercoms.value = (res.data || []).filter((d: any) =>
      ['intercom', 'door_opener'].includes(d.type) &&
      ['akuvox_api', 'hikvision_api'].includes(d.integration_type)
    )
  } catch {
    // silencioso — si falla solo no muestra el botón
  }
}

async function openDoor(device: any) {
  const communityId = authStore.currentMembership?.community_id
  if (!communityId) return
  openingDoor.value = device.id
  try {
    await api.post(`/api/v1/communities/${communityId}/devices/${device.id}/open-door`, {})
    doorSuccess.value = device.id
    showToast('Puerta abierta')
    setTimeout(() => { doorSuccess.value = null }, 3000)
  } catch {
    showToast('Error al abrir puerta')
  } finally {
    openingDoor.value = null
  }
}

onMounted(loadIntercoms)

const activeSection = ref('residentes')
const notification = ref('Su visitante ha ingresado al fraccionamiento')
const showCodeSheet = ref(false)
const codeType = ref<'qr' | 'numeric'>('qr')
const toastMsg = ref('')
const logLoading = ref(false)
const codeLoading = ref(false)
const pendingType = ref<'qr' | 'numeric'>('qr')
const visitorName = ref('')
const generatedCode = ref<string[]>([])
const eventLog = ref<{ action: string; time: string; entrada: boolean }[]>([])

const now = new Date()
const pad = (n: number) => String(n).padStart(2, '0')
const dateFrom = ref(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:00`)
const dateTo = ref(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T22:00`)

const displayDateTo = computed(() => {
  if (!dateTo.value) return ''
  const d = new Date(dateTo.value)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`
})

function getTime() {
  const d = new Date()
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function showToast(msg: string) {
  toastMsg.value = msg
  setTimeout(() => { toastMsg.value = '' }, 2500)
}

async function logEvent(action: string) {
  const isEntry = action.includes('Entrada')
  const communityId = authStore.currentMembership?.community_id
  if (!communityId) { showToast('Sin comunidad activa'); return }

  logLoading.value = true
  try {
    await api.post(`/api/v1/communities/${communityId}/access_logs`, {
      data: {
        event_type: isEntry ? 'entry' : 'exit',
        method: 'manual_app',
        access_granted: true,
        location_snapshot: `Acceso Peatonal - ${activeSection.value === 'visitantes' ? 'Visitante' : 'Residente'}`,
        timestamp: new Date().toISOString(),
      }
    })
    eventLog.value.unshift({ action, time: getTime(), entrada: isEntry })
    showToast(`${action} registrada`)
  } catch {
    showToast('Error al registrar acceso')
  } finally {
    logLoading.value = false
  }
}

async function handleGenerate(type: 'qr' | 'numeric') {
  codeType.value = type
  pendingType.value = type

  // Para residentes: generar código local simple (no necesita invitación)
  if (activeSection.value === 'residentes') {
    generatedCode.value = Array.from({ length: 6 }, () => String(Math.floor(Math.random() * 10)))
    showCodeSheet.value = true
    return
  }

  // Para visitantes: crear invitación real en el API
  const communityId = authStore.currentMembership?.community_id
  const unitId = authStore.currentMembership?.unit_id
  if (!communityId || !unitId) { showToast('Sin unidad activa'); return }

  codeLoading.value = true
  try {
    const res = await api.post<{ data: any; access_code: string }>(
      `/api/v1/communities/${communityId}/invitations`,
      {
        data: {
          unit_id: unitId,
          type,
          visitor_name: visitorName.value.trim() || 'Visitante',
          valid_from: dateFrom.value,
          valid_until: dateTo.value,
          single_use: true,
          max_uses: 1,
        }
      }
    )
    generatedCode.value = res.access_code.split('')
    showCodeSheet.value = true
  } catch (e: any) {
    if (e?.status === 429) {
      showToast('Espera 1 minuto antes de generar otro código')
    } else {
      showToast('Error al generar código')
    }
  } finally {
    codeLoading.value = false
  }
}
</script>

<style scoped lang="scss">
.notif-banner {
  display: flex; align-items: center; gap: 0.5rem; background: var(--primary); color: white;
  padding: 0.75rem 1rem; border-radius: 0.875rem; margin-bottom: 1.25rem; font-size: 0.82rem; font-weight: 500;
  .material-symbols-outlined { font-size: 18px; flex-shrink: 0; }
  &__close { margin-left: auto; background: none; border: none; color: white; cursor: pointer; display: flex; align-items: center; opacity: 0.8; .material-symbols-outlined { font-size: 18px; } }
}
.banner-enter-active, .banner-leave-active { transition: all 0.3s ease; }
.banner-enter-from, .banner-leave-to { opacity: 0; transform: translateY(-8px); }
.category-cards { display: flex; flex-direction: column; gap: 0.75rem; margin-bottom: 1.25rem; }
.category-card {
  display: flex; align-items: center; gap: 0.875rem; background: var(--white);
  border: 1.5px solid var(--border); border-radius: 1rem; padding: 1rem; cursor: pointer; transition: all 0.2s;
  &--active { border-color: var(--primary); background: rgba(29, 78, 237, 0.04); }
  &__icon { width: 44px; height: 44px; border-radius: 0.75rem; background: rgba(29, 78, 237, 0.1); display: flex; align-items: center; justify-content: center; flex-shrink: 0; .material-symbols-outlined { font-size: 22px; color: var(--primary); } }
  &__text { flex: 1; }
  &__title { font-size: 0.9rem; font-weight: 600; color: var(--text-dark); }
  &__desc { font-size: 0.75rem; color: var(--text-muted); margin-top: 1px; }
  &__check .material-symbols-outlined { font-size: 20px; color: var(--primary); font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24; }
}
.door-section { margin-bottom: 1.25rem; }
.door-grid { display: flex; flex-direction: column; gap: 0.625rem; }
.door-btn {
  display: flex; align-items: center; gap: 0.75rem; padding: 1rem 1.125rem;
  background: var(--text-dark); color: white; border: none; border-radius: 0.875rem;
  font-family: var(--font-primary); font-size: 0.9rem; font-weight: 600; cursor: pointer;
  transition: all 0.2s; text-align: left;
  .material-symbols-outlined { font-size: 22px; flex-shrink: 0; }
  &__location { margin-left: auto; font-size: 0.72rem; font-weight: 400; opacity: 0.6; }
  &:active { transform: scale(0.98); }
  &--loading { opacity: 0.7; cursor: not-allowed; .material-symbols-outlined { animation: spin 1s linear infinite; } }
  &--success { background: var(--success, #22c55e); }
  &:disabled:not(&--loading) { opacity: 0.4; cursor: not-allowed; }
}
@keyframes spin { to { transform: rotate(360deg); } }
.entry-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 1.25rem; }
.entry-btn {
  display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding: 1.25rem 0.5rem;
  border-radius: 0.875rem; font-family: var(--font-primary); font-size: 0.8rem; font-weight: 600;
  cursor: pointer; transition: all 0.2s; border: 1.5px solid transparent;
  .material-symbols-outlined { font-size: 26px; }
  &:active { transform: scale(0.97); }
  &--entrada { background: var(--primary); color: white; .material-symbols-outlined { color: white; } }
  &--salida { background: var(--white); border-color: var(--primary); color: var(--primary); }
}
.datetime-row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 1.25rem; }
.datetime-field { &__label { font-size: 0.62rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.375rem; } &__input { position: relative; display: flex; align-items: center; .material-symbols-outlined { position: absolute; right: 0.625rem; font-size: 16px; color: var(--text-light); pointer-events: none; } } }
.datetime-input { width: 100%; padding: 0.625rem 2rem 0.625rem 0.75rem; background: var(--white); border: 1.5px solid var(--border); border-radius: 0.75rem; font-family: var(--font-primary); font-size: 0.75rem; color: var(--text-dark); outline: none; cursor: pointer; &:focus { border-color: var(--primary); } }
.btn-action-secondary { width: 100%; display: flex; align-items: center; justify-content: center; gap: 0.625rem; padding: 0.875rem 1.5rem; background: var(--white); border: 1.5px solid var(--border); border-radius: 0.75rem; font-family: var(--font-primary); font-size: 0.9rem; font-weight: 600; color: var(--text-dark); cursor: pointer; transition: all 0.2s; .material-symbols-outlined { font-size: 20px; } &:active { transform: scale(0.98); } }
.generated-code { display: flex; justify-content: center; gap: 0.5rem; }
.generated-code__digit { width: 38px; height: 48px; border-radius: 0.625rem; background: var(--surface); display: flex; align-items: center; justify-content: center; font-size: 1.375rem; font-weight: 700; color: var(--text-dark); }
.toast-notification { position: fixed; bottom: calc(var(--nav-height) + 1rem + env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%); background: var(--text-dark); color: white; padding: 0.625rem 1.25rem; border-radius: 9999px; font-size: 0.85rem; font-weight: 500; display: flex; align-items: center; gap: 0.5rem; box-shadow: 0 4px 16px rgba(0,0,0,0.2); z-index: 999; white-space: nowrap; .material-symbols-outlined { font-size: 18px; color: var(--success); font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24; } }
.sheet-enter-active, .sheet-leave-active { transition: all 0.3s ease; }
.sheet-enter-from, .sheet-leave-to { opacity: 0; }
.toast-enter-active, .toast-leave-active { transition: all 0.3s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateX(-50%) translateY(8px); }
</style>
