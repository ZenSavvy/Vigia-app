<template>
  <div class="screen--narrow">
    <AppPageHeader title="Mi QR" :subtitle="unitLabel" back-to="/" />

    <main class="screen-body miqr">
      <div v-if="loading" class="miqr__loading">
        <span class="material-symbols-outlined spin">progress_activity</span>
      </div>

      <template v-else>
        <!-- ── QR hero card ─────────────────────────── -->
        <section class="miqr__section">
          <div class="t-card qrcard">
            <span class="qrcard__verified">
              <span class="material-symbols-outlined">verified</span>
              Acceso verificado
            </span>

            <button class="qrcard__frame" type="button" @click="zoomed = true">
              <img v-if="qrImageUrl && !qrImageError" :src="qrBlobSrc" alt="Mi QR" class="qrcard__img">
              <canvas v-else ref="qrCanvas" class="qrcard__canvas" />
            </button>
            <div class="qrcard__zoomhint">
              <span class="material-symbols-outlined">zoom_in</span> Toca para ampliar
            </div>

            <!-- estado honesto: el QR de Akuvox es persistente, no rota -->
            <div class="qrcard__status">
              <span class="qrcard__statusdot" />
              {{ statusLabel }}
            </div>

            <div class="qrcard__id">
              <div class="qrcard__name">{{ userName }}</div>
              <div class="qrcard__unit">{{ [communityName, unitLabel].filter(Boolean).join(' · ') }}</div>
            </div>

            <button class="qrcard__renew" :disabled="refreshing || cooldown > 0" @click="refreshQr">
              <span class="material-symbols-outlined" :class="{ spin: refreshing }">refresh</span>
              {{ refreshing ? 'Renovando…' : cooldown > 0 ? `Renovar en ${formatCooldown(cooldown)}` : 'Renovar código' }}
            </button>
          </div>
        </section>

        <!-- ── Info rows ────────────────────────────── -->
        <section class="miqr__section">
          <div class="t-card miqr__info">
            <div class="inforow">
              <div class="inforow__icon"><span class="material-symbols-outlined">shield</span></div>
              <div>
                <div class="inforow__label">Código personal</div>
                <div class="inforow__value">{{ sourceLabel }}</div>
              </div>
            </div>
            <div class="inforow">
              <div class="inforow__icon"><span class="material-symbols-outlined">schedule</span></div>
              <div>
                <div class="inforow__label">Vigencia</div>
                <div class="inforow__value">{{ vigenciaLabel }}</div>
              </div>
            </div>
            <div class="inforow inforow--danger">
              <div class="inforow__icon"><span class="material-symbols-outlined">lock</span></div>
              <div>
                <div class="inforow__label">No compartir</div>
                <div class="inforow__value">Este QR es exclusivo para ti</div>
              </div>
            </div>
          </div>
        </section>

        <p class="miqr__note">
          Este código es tu llave personal.
          <strong>Nunca lo compartas en captura.</strong>
        </p>
      </template>
    </main>

    <!-- ── QR ampliado (fullscreen, fondo claro para escanear) ── -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="zoomed" class="qrzoom" @click="zoomed = false">
          <button class="qrzoom__close" @click="zoomed = false">
            <span class="material-symbols-outlined">close</span>
          </button>
          <div class="qrzoom__frame" @click.stop>
            <img v-if="qrImageUrl && !qrImageError" :src="qrBlobSrc" alt="Mi QR" class="qrzoom__img">
            <canvas v-else ref="zoomCanvas" class="qrzoom__img" />
          </div>
          <div class="qrzoom__name">{{ userName }} · {{ unitLabel }}</div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import QRCode from 'qrcode'

definePageMeta({ layout: 'resident', middleware: 'auth' })

const api = useApi()
const authStore = useAuthStore()
const toast = useToast()

const userName = computed(() => authStore.user?.name || 'Residente')
// Estaba escrito a mano: TODO residente veía "Residencial Ejemplo" en su tarjeta,
// viviera donde viviera. Es la pantalla que se enseña en la entrada, así que
// el nombre equivocado ahí es de las peores. Vacío hasta que llega el real:
// mejor no decir nada que decir el fraccionamiento de otro.
const communityName = ref('')
const unitLabel = computed(() => {
  const u = authStore.currentUnit
  if (!u) return ''
  return u.building ? `${u.building} · Depto ${u.unit_number}` : `Unidad ${u.unit_number}`
})

const qrCode = ref('')
const qrImageUrl = ref('')
const { src: qrBlobSrc, error: qrImageError } = useAuthImage(qrImageUrl)
const expiresAt = ref<string | null>(null)
const source = ref('')
const loading = ref(true)
const refreshing = ref(false)
const cooldown = ref(0)
const qrCanvas = ref<HTMLCanvasElement | null>(null)
const zoomCanvas = ref<HTMLCanvasElement | null>(null)
const zoomed = ref(false)
let cooldownTimer: ReturnType<typeof setInterval> | null = null

const statusLabel = computed(() =>
  source.value === 'akuvox_tempkey' || source.value === 'akuvox_pin' ? 'Acceso activo' : 'Acceso de emergencia',
)
const sourceLabel = computed(() => ({
  akuvox_tempkey: 'QR sincronizado con el cloud',
  akuvox_pin: 'Sincronizado con el portero',
}[source.value] ?? 'Solo para acceso de emergencia'))
const vigenciaLabel = computed(() =>
  source.value === 'akuvox_tempkey' || source.value === 'akuvox_pin'
    ? 'Válido hasta que generes uno nuevo'
    : formatDate(expiresAt.value),
)

function formatDate(dt: string | null) {
  if (!dt) return '—'
  return new Date(dt).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })
}
function formatCooldown(secs: number) {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`
  return `${m}m`
}
function startCooldown(secs: number) {
  if (cooldownTimer) clearInterval(cooldownTimer)
  cooldown.value = secs
  if (secs <= 0) return
  cooldownTimer = setInterval(() => {
    cooldown.value = Math.max(0, cooldown.value - 1)
    if (cooldown.value <= 0 && cooldownTimer) { clearInterval(cooldownTimer); cooldownTimer = null }
  }, 1000)
}

async function renderCanvasQR(code: string) {
  await nextTick()
  if (qrCanvas.value && code) {
    await QRCode.toCanvas(qrCanvas.value, code, { width: 212, margin: 2, color: { dark: '#140E10', light: '#ffffff' } })
  }
}

async function loadQr() {
  try {
    const res = await api.get<{ data: { qr_code: string; qr_image_url?: string; expires_at: string | null; source: string } }>('/api/v1/my-qr')
    qrCode.value = res.data.qr_code
    qrImageUrl.value = res.data.qr_image_url || ''
    expiresAt.value = res.data.expires_at
    source.value = res.data.source
    if (!qrImageUrl.value && qrCode.value) await renderCanvasQR(qrCode.value)
  } catch { /* empty state */ }
}

// Al ampliar: si el QR viene de un canvas (fallback), lo re-renderizo en grande.
watch(zoomed, async (open) => {
  if (open && (!qrImageUrl.value || qrImageError.value) && qrCode.value) {
    await nextTick()
    if (zoomCanvas.value) {
      await QRCode.toCanvas(zoomCanvas.value, qrCode.value, { width: 300, margin: 2, color: { dark: '#140E10', light: '#ffffff' } })
    }
  }
})

// Renovar = regenerar el temp key real (MyPinController#create)
async function refreshQr() {
  if (cooldown.value > 0 || refreshing.value) return
  refreshing.value = true
  try {
    const res = await api.post<{ data: any }>('/api/v1/my-pin', {})
    if (res.data?.qr_image_url) {
      qrImageUrl.value = ''
      await nextTick()
      qrImageUrl.value = res.data.qr_image_url
    } else {
      await loadQr()
    }
    // `??`, no `||`: un 0 (sin límite) es válido y no debe caer al respaldo.
    startCooldown(res.data?.cooldown_secs ?? 24 * 60 * 60)
    toast.success('QR renovado')
  } catch (e: any) {
    if (e?.status === 429) {
      startCooldown(e?.data?.cooldown_secs || 24 * 60 * 60)
      toast.error('Espera antes de renovar de nuevo')
    } else {
      toast.error('No se pudo renovar el QR')
    }
  } finally { refreshing.value = false }
}

// El nombre no viaja en la membresía, así que se pide aparte. Si falla, la
// tarjeta se queda con la unidad y ya: no bloquea el QR, que es lo que la
// persona vino a ver.
async function loadCommunityName() {
  const m = authStore.currentMembership
  if (!m) return
  try {
    const res = await api.get<{ data: { name?: string } }>(`/api/v1/communities/${m.community_id}`)
    communityName.value = res.data?.name || ''
  } catch { /* se queda sin nombre */ }
}

onMounted(async () => {
  loadCommunityName()
  await loadQr()
  loading.value = false
  // El canvas de respaldo NO existe hasta aquí: la tarjeta entera vive detrás
  // del `v-if="loading"`. `loadQr` ya intentó dibujarlo, pero en el arranque se
  // encontraba la ref todavía vacía y se salía sin pintar — el `await nextTick`
  // de `renderCanvasQR` no alcanza, porque lo que falta no es un ciclo de
  // render sino que `loading` cambie. Resultado: quien no recibe imagen del
  // portero veía un recuadro en blanco donde va su QR.
  if (!qrImageUrl.value && qrCode.value) await renderCanvasQR(qrCode.value)
})
onUnmounted(() => { if (cooldownTimer) clearInterval(cooldownTimer) })
</script>

<style scoped lang="scss">
.miqr { display: flex; flex-direction: column; }
.miqr__section { padding: 18px 16px 0; }
.miqr__loading { text-align: center; padding: 3rem; color: var(--c-text-ter); .material-symbols-outlined { font-size: 32px; } }

/* ── QR card ── */
.qrcard { padding: 22px; display: flex; flex-direction: column; align-items: center; border-radius: 17px; }
.qrcard__verified {
  display: inline-flex; align-items: center; gap: 7px; padding: 7px 14px; border-radius: 999px;
  background: var(--c-success-bg); margin-bottom: 18px; font-size: 13px; font-weight: 700; color: var(--c-success);
  .material-symbols-outlined { font-size: 16px; font-variation-settings: 'FILL' 1; }
}
.qrcard__frame {
  position: relative; padding: 16px; border-radius: 14px; background: #fff; border: 1px solid var(--c-border-2);
  cursor: pointer; display: block; font: inherit;
  &:active { transform: scale(0.99); }
}
.qrcard__img, .qrcard__canvas { display: block; width: 212px; height: 212px; border-radius: 8px; object-fit: contain; }
.qrcard__zoomhint {
  display: flex; align-items: center; gap: 4px; margin-top: 10px; font-size: 11.5px; font-weight: 600; color: var(--c-text-ter);
  .material-symbols-outlined { font-size: 15px; }
}
.qrcard__mark {
  position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
  width: 46px; height: 46px; border-radius: 9px; background: var(--accent);
  display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 800; font-size: 17px; letter-spacing: -0.5px;
  box-shadow: 0 0 0 5px #fff, 0 4px 12px rgba(0, 0, 0, 0.18);
}
.qrcard__status {
  display: flex; align-items: center; gap: 6px; margin-top: 16px; font-size: 12.5px; font-weight: 600; color: var(--c-success);
}
.qrcard__statusdot { width: 7px; height: 7px; border-radius: 999px; background: var(--c-success); animation: dot-pulse 1.6s ease-in-out infinite; }
.qrcard__id { margin-top: 14px; text-align: center; }
.qrcard__name { font-size: 16px; font-weight: 700; color: var(--c-text); }
.qrcard__unit { font-size: 13px; color: var(--c-text-sec); margin-top: 1px; }
.qrcard__renew {
  width: 100%; height: 46px; margin-top: 18px; border-radius: 9px; border: 1px solid var(--c-border-2); background: var(--c-surface);
  display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer;
  font-size: 14.5px; font-weight: 700; color: var(--c-text);
  .material-symbols-outlined { font-size: 19px; }
  &:disabled { opacity: 0.55; cursor: not-allowed; }
}

/* ── QR ampliado ── */
.qrzoom {
  position: fixed; inset: 0; z-index: 600; background: rgba(6, 7, 10, 0.92);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px; padding: 24px;
}
.qrzoom__close {
  position: absolute; top: calc(env(safe-area-inset-top) + 16px); right: 18px;
  width: 40px; height: 40px; border-radius: 999px; background: rgba(255, 255, 255, 0.14); border: none; cursor: pointer;
  display: flex; align-items: center; justify-content: center; color: #fff; .material-symbols-outlined { font-size: 22px; }
}
.qrzoom__frame { background: #fff; border-radius: 17px; padding: 22px; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5); }
.qrzoom__img { display: block; width: min(78vw, 320px); height: min(78vw, 320px); border-radius: 10px; object-fit: contain; }
.qrzoom__name { color: rgba(255, 255, 255, 0.85); font-size: 14px; font-weight: 600; text-align: center; }

/* ── Info rows ── */
.miqr__info { padding: 4px 16px; }
.inforow {
  display: flex; align-items: center; gap: 14px; padding: 14px 2px;
  & + .inforow { border-top: 1px solid var(--c-border); }
}
.inforow__icon {
  width: 38px; height: 38px; border-radius: 11px; flex-shrink: 0; background: var(--c-chip);
  display: flex; align-items: center; justify-content: center;
  .material-symbols-outlined { font-size: 19px; color: var(--c-text); }
}
.inforow__label { font-size: 11px; font-weight: 700; letter-spacing: 0.6px; text-transform: uppercase; color: var(--c-text-sec); }
.inforow__value { font-size: 14.5px; font-weight: 600; color: var(--c-text); margin-top: 1px; }
.inforow--danger {
  .inforow__icon { background: var(--c-danger-bg); .material-symbols-outlined { color: var(--c-danger); } }
  .inforow__label { color: var(--c-danger); }
}

.miqr__note {
  padding: 16px 22px 24px; text-align: center; font-size: 12.5px; color: var(--c-text-ter); line-height: 1.5;
  strong { color: var(--c-text-sec); font-weight: 600; }
}

.spin { display: inline-block; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes dot-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
</style>
