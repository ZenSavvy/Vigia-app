<template>
  <div>
    <AppTopHeader title="Accesos" :subtitle="unitLabel" :notif="0" />

    <main class="screen-body accesos">
      <AppNoUnitState v-if="!authStore.currentMembership" />

      <AppModuleGate v-else module="access">
        <!-- ── Porteros inmersivos ──────────────────── -->
        <section class="accesos__section accesos__porteros">
          <div class="t-section accesos__porteros-head">
            <span class="t-section__title">Porteros</span>
            <span class="accesos__hint">Toca para ver · Abrir para entrar</span>
          </div>

          <div v-if="loadingDevices" class="accesos__loading">
            <span class="material-symbols-outlined spin">progress_activity</span>
          </div>

          <div v-else-if="porteros.length === 0" class="t-card accesos__empty">
            <span class="material-symbols-outlined">door_front</span>
            <span>No hay porteros configurados</span>
          </div>

          <div v-else class="portero-list">
            <article v-for="p in porteros" :key="p.id" class="portero">
              <!-- Video y apertura van por separado: `_video` es si cargó la
                   cámara, `_online` si el portero está activo. Antes eran el
                   mismo dato y, si el video fallaba, desaparecía el botón de
                   abrir: el portero se veía como una cámara rota y no había
                   forma de abrir la puerta (2026-10-12). -->
              <div
                class="portero__feed"
                :class="{ 'portero__feed--sincamara': !p._camara }"
                @click="p._online && openUnlockSheet(p)"
              >
                <!-- Un solo video a la vez en la lista. Mientras la hoja de
                     apertura está abierta, el video lo muestra ella. -->
                <template v-if="p._camara">
                  <AppVideoEnVivo
                    v-if="p._video && p.id === enVivo && !unlockDoor && videoActivo && !videoReintentando"
                    :src="liveUrl(p.id)"
                    alt="Portero en vivo"
                    @load="reiniciarFallas"
                    @error="!videoAlFallar() && markOffline(p)"
                  />
                  <!-- Un error casi siempre es pasajero: se reintenta solo
                       (ver useVideoEnVivo) y mientras tanto dice "Conectando". -->
                  <div v-else-if="p._video && p.id === enVivo && videoReintentando" class="portero__offline">
                    <span class="material-symbols-outlined spin">progress_activity</span>
                    <span>Conectando…</span>
                  </div>
                  <button
                    v-else-if="p._video"
                    class="portero__offline"
                    @click.stop="enVivo = p.id"
                  >
                    <span class="material-symbols-outlined">play_circle</span>
                    <span>Toca para ver en vivo</span>
                  </button>
                  <div v-else class="portero__offline">
                    <span class="material-symbols-outlined">videocam_off</span>
                    <span>Video no disponible</span>
                    <button v-if="p._online" class="portero__retryvideo" @click.stop="retryVideo(p)">
                      <span class="material-symbols-outlined">refresh</span> Reintentar video
                    </button>
                  </div>

                  <div class="portero__top">
                    <span class="portero__live">
                      <span class="portero__livedot" :class="{ 'portero__livedot--off': !p._video }" />
                      {{ p._video ? 'EN VIVO' : 'SIN VIDEO' }}
                    </span>
                  </div>
                </template>
                <!-- Peatonal o control sin cámara (door_opener): no hay video
                     que mostrar ni que reintentar. Antes salía como una cámara
                     rota con "Video no disponible / Reintentar video". -->
                <div v-else class="portero__sincamara">
                  <span class="material-symbols-outlined">door_front</span>
                  <span>Sin cámara</span>
                </div>

                <div class="portero__bottom">
                  <div class="portero__meta">
                    <div class="portero__name">{{ p.name }}</div>
                    <div class="portero__place">{{ p.location || 'Entrada' }}</div>
                  </div>
                </div>
              </div>

              <!-- footer: estado + abrir (abre el sheet con cámara + slide) -->
              <div class="portero__footer">
                <span class="portero__status">
                  <span class="portero__sdot" :class="p._online ? 'portero__sdot--on' : 'portero__sdot--off'" />
                  {{ p._online ? 'Disponible' : 'Fuera de servicio' }}
                </span>
                <button
                  v-if="p._online"
                  class="portero__open"
                  :class="{ 'portero__open--off': doorCooldown > 0 }"
                  :disabled="doorCooldown > 0"
                  @click="openUnlockSheet(p)"
                >
                  <span class="material-symbols-outlined">lock_open</span>
                  {{ doorCooldown > 0 ? `${doorCooldown}s` : 'Abrir' }}
                </button>
                <button v-else class="portero__retry" @click="retryPortero(p)">
                  <span class="material-symbols-outlined">refresh</span> Reintentar
                </button>
              </div>
            </article>
          </div>
        </section>

        <!-- ── Accesos rápidos ──────────────────────── -->
        <section class="accesos__section">
          <div class="qrow">
            <button class="qa" @click="openCodeModal">
              <span class="qa__icon"><span class="material-symbols-outlined">dialpad</span></span>
              <span class="qa__label">Código numérico</span>
            </button>
            <NuxtLink to="/accesos/invitar-visitante" class="qa">
              <span class="qa__icon"><span class="material-symbols-outlined">person_add</span></span>
              <span class="qa__label">Registrar visitante</span>
            </NuxtLink>
            <NuxtLink to="/accesos/mi-qr" class="qa">
              <span class="qa__icon"><span class="material-symbols-outlined">qr_code_2</span></span>
              <span class="qa__label">Mi QR</span>
            </NuxtLink>
          </div>
        </section>

        <!-- ── Actividad reciente ───────────────────── -->
        <section class="accesos__section">
          <div class="t-section">
            <span class="t-section__title">Actividad reciente</span>
            <NuxtLink to="/accesos/historial" class="t-section__action">Ver todo</NuxtLink>
          </div>

          <div v-if="loadingLogs" class="accesos__loading">
            <span class="material-symbols-outlined spin">progress_activity</span>
          </div>
          <div v-else-if="accessLogs.length === 0" class="t-card accesos__empty">
            <span class="material-symbols-outlined">history</span>
            <span>Sin accesos registrados aún</span>
          </div>
          <div v-else class="t-card accesos__recent">
            <div v-for="log in accessLogs.slice(0, 5)" :key="log.id" class="rrow">
              <div class="rrow__icon" :class="log.access_granted ? 'rrow__icon--ok' : 'rrow__icon--no'">
                <span class="material-symbols-outlined">{{ log.access_granted ? (log.event_type === 'exit' ? 'logout' : 'login') : 'block' }}</span>
              </div>
              <div class="rrow__info">
                <div class="rrow__title">{{ log.location_snapshot }}</div>
                <div class="rrow__method">{{ methodLabel(log.method) }}</div>
              </div>
              <span class="rrow__time">{{ formatTime(log.timestamp) }}</span>
            </div>
          </div>
        </section>
      </AppModuleGate>
    </main>

    <!-- ── Modal: abrir puerta (cámara + slide-to-unlock) ─ -->
    <Teleport to="body">
      <Transition name="sheet">
        <div v-if="unlockDoor" class="sheet-overlay" @click.self="unlockDoor = null">
          <div class="sheet">
            <div class="sheet__handle" />
            <div class="sheet__head">
              <div class="sheet__icon"><span class="material-symbols-outlined">lock</span></div>
              <div class="sheet__titles">
                <div class="sheet__title">{{ unlockDoor.name }}</div>
                <div class="sheet__place">{{ unlockDoor.location || 'Entrada' }}</div>
              </div>
              <span class="t-chip t-chip--success"><span class="t-chip__dot" /> Disponible</span>
            </div>
            <div v-if="unlockDoor._video && videoActivo" class="sheet__preview">
              <AppVideoEnVivo
                :src="liveUrl(unlockDoor.id)"
                alt="Cámara del portero en vivo"
                @load="reiniciarFallas"
                @error="videoAlFallar()"
              />
              <span class="sheet__previve"><span class="sheet__previvedot" /> EN VIVO</span>
            </div>
            <AppSlideToUnlock
              :disabled="doorCooldown > 0"
              :label="doorCooldown > 0 ? `Espera ${doorCooldown}s` : 'Desliza para abrir'"
              :action="() => confirmOpenDoor(unlockDoor)"
            />
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ── Modal: código numérico (PIN) ──────────────── -->
    <Teleport to="body">
      <Transition name="sheet">
        <div v-if="showCodeModal" class="sheet-overlay" @click.self="showCodeModal = false">
          <div class="sheet">
            <div class="sheet__handle" />
            <div class="sheet__title sheet__title--center">Código de acceso</div>
            <div class="sheet__sub">Ingrésalo en el teclado de la entrada</div>

            <div v-if="generatedCode.length" class="pincode">
              <span v-for="(d, i) in generatedCode" :key="i" class="pincode__digit">{{ d }}</span>
            </div>
            <div v-else-if="codeLoading" class="pincode pincode--loading">
              <span class="material-symbols-outlined spin">progress_activity</span>
            </div>
            <div v-else class="pincode-empty">
              <span class="material-symbols-outlined">dialpad</span>
              <p>Aún no tienes un código. Genera uno para acceder.</p>
            </div>

            <div v-if="codeError" class="pincode-error">
              <span class="material-symbols-outlined">error</span>
              <p>{{ codeError }}</p>
            </div>

            <button v-if="generatedCode.length" class="pincode__copy" @click="copyNumericCode">
              <span class="material-symbols-outlined">{{ codeCopied ? 'check' : 'content_copy' }}</span>
              {{ codeCopied ? 'Copiado' : 'Copiar código' }}
            </button>
            <div v-if="generatedCode.length" class="pincode__validity">
              <span class="material-symbols-outlined">schedule</span> Válido hasta que generes uno nuevo
            </div>

            <button class="sheet__cta" :disabled="codeLoading || codeRegenerateCooldown > 0" @click="regenerateCode">
              <span class="material-symbols-outlined">{{ codeLoading ? 'sync' : 'refresh' }}</span>
              {{ codeLoading ? 'Generando…' : codeRegenerateCooldown > 0 ? `Espera ${formatCooldown(codeRegenerateCooldown)}` : 'Generar nuevo código' }}
            </button>
            <button class="sheet__ghost" @click="showCodeModal = false">Cerrar</button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'resident', middleware: 'auth' })

const authStore = useAuthStore()
const api = useApi()
const route = useRoute()
const toast = useToast()
const config = useRuntimeConfig()

const unitLabel = computed(() => {
  const u = authStore.currentUnit
  if (!u) return ''
  return u.building ? `${u.building} · Depto ${u.unit_number}` : `Depto ${u.unit_number}`
})

// ── Devices / porteros ──
const porteros = ref<any[]>([])
const loadingDevices = ref(true)
const accessLogs = ref<any[]>([])
const loadingLogs = ref(true)

// Reglas del video en useVideoEnVivo. `c` hace cada reconexión una petición
// nueva: con la misma URL el navegador podría reusar la imagen congelada.
const {
  activo: videoActivo, ciclo: videoCiclo, reintentando: videoReintentando,
  alFallar: videoAlFallar, reiniciarFallas,
} = useVideoEnVivo()
function liveUrl(deviceId: string) {
  const communityId = authStore.currentMembership?.community_id
  return `${config.public.apiBase}/api/v1/communities/${communityId}/devices/${deviceId}/live?token=${authStore.token}&c=${videoCiclo.value}`
}
// El portero cuya cámara se ve en la lista. Arranca en el primero con video.
const enVivo = ref<string | null>(null)
// El video falló: solo se apaga el video. Abrir sigue disponible.
function markOffline(p: any) { p._video = false }
function retryVideo(p: any) { reiniciarFallas(); enVivo.value = p.id; p._video = true }

// ── Sheet de apertura (cámara + slide-to-unlock) ──
const unlockDoor = ref<any>(null)
function openUnlockSheet(p: any) {
  if (!p._online || doorCooldown.value > 0) return
  unlockDoor.value = p
}

// Reintentar un portero fuera de servicio: recarga la lista de devices.
async function retryPortero(_p: any) {
  await load()
}

// ── Abrir puerta (lógica real, cooldown 429) ──
const doorCooldown = ref(0)
let cooldownTimer: ReturnType<typeof setInterval> | null = null
function startDoorCooldown(seconds: number) {
  doorCooldown.value = seconds
  cooldownTimer = setInterval(() => {
    doorCooldown.value--
    if (doorCooldown.value <= 0 && cooldownTimer) { clearInterval(cooldownTimer); cooldownTimer = null }
  }, 1000)
}

async function confirmOpenDoor(device: any) {
  if (doorCooldown.value > 0) return
  const communityId = authStore.currentMembership?.community_id
  if (!communityId || !device) return
  try {
    await api.post(`/api/v1/communities/${communityId}/devices/${device.id}/open-door`, {})
    toast.success(`${device.name} abierto`)
    setTimeout(() => { unlockDoor.value = null }, 1100)
    refreshLogs(communityId)
  } catch (e: any) {
    if (e?.status === 429 && e?.retry_after) {
      startDoorCooldown(e.retry_after)
      toast.error(`Espera ${e.retry_after}s antes de abrir de nuevo`)
    } else {
      // El motivo viene del API en lenguaje claro (IntegrationErrors). Un
      // "no se pudo" a secas no le dice a nadie si reintentar o avisar.
      toast.error(e?.message ? `No se pudo abrir: ${e.message}` : 'No se pudo abrir la puerta')
    }
    unlockDoor.value = null
    throw e // propaga para que el slider se resetee (no muestre "Abierto")
  }
}

async function refreshLogs(communityId: string) {
  try {
    const res = await api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/access_logs?limit=10`)
    accessLogs.value = res.data
  } catch { /* ignore */ }
}

// ── Código numérico (PIN) ──
const showCodeModal = ref(false)
const codeLoading = ref(false)
const codeError = ref('')
const generatedCode = ref<string[]>([])
const codeCopied = ref(false)
const codeRegenerateCooldown = ref(0)
const PIN_COOLDOWN_FALLBACK = 24 * 60 * 60
let cooldownInterval: ReturnType<typeof setInterval> | null = null

function openCodeModal() { showCodeModal.value = true; codeError.value = ''; loadPin() }

function formatCooldown(secs: number): string {
  if (secs <= 0) return ''
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = secs % 60
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`
  return `${s}s`
}
async function copyNumericCode() {
  await navigator.clipboard.writeText(generatedCode.value.join(''))
  codeCopied.value = true
  setTimeout(() => { codeCopied.value = false }, 2000)
}
function startCooldownTimer(secs: number) {
  if (cooldownInterval) clearInterval(cooldownInterval)
  codeRegenerateCooldown.value = secs
  if (secs <= 0) return
  cooldownInterval = setInterval(() => {
    codeRegenerateCooldown.value = Math.max(0, codeRegenerateCooldown.value - 1)
    if (codeRegenerateCooldown.value <= 0 && cooldownInterval) { clearInterval(cooldownInterval); cooldownInterval = null }
  }, 1000)
}
async function loadPin() {
  try {
    const res = await api.get<{ data: any }>('/api/v1/my-pin')
    if (res.data.pin) generatedCode.value = res.data.pin.toString().split('')
    startCooldownTimer(res.data.cooldown_secs || 0)
  } catch { /* sin PIN aún */ }
}
async function regenerateCode() {
  if (codeRegenerateCooldown.value > 0) return
  codeLoading.value = true
  codeError.value = ''
  try {
    const res = await api.post<{ data: any }>('/api/v1/my-pin', {})
    generatedCode.value = res.data.pin.toString().split('')
    // `??`, no `||`: un 0 (sin límite) es válido y no debe caer al respaldo.
    startCooldownTimer(res.data.cooldown_secs ?? PIN_COOLDOWN_FALLBACK)
    const communityId = authStore.currentMembership?.community_id
    if (communityId) refreshLogs(communityId)
  } catch (e: any) {
    // Callar el error dejaba al residente mirando "Aún no tienes un código"
    // después del spinner, sin saber si esperar, reintentar o pedir ayuda.
    if (e?.status === 429) {
      startCooldownTimer(e?.cooldown_secs || PIN_COOLDOWN_FALLBACK)
      codeError.value = e?.message || 'Ya generaste un código hace poco. Espera para generar otro.'
    } else {
      codeError.value = e?.message || 'No pudimos generar el código. Inténtalo de nuevo en unos minutos.'
    }
  } finally { codeLoading.value = false }
}

// ── Helpers ──
async function load() {
  const communityId = authStore.currentMembership?.community_id
  if (!communityId) { loadingDevices.value = false; loadingLogs.value = false; return }
  try {
    const [devicesRes, logsRes] = await Promise.all([
      api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/devices`),
      api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/access_logs?limit=10`).catch(() => ({ data: [] })),
    ])
    porteros.value = devicesRes.data
      .filter((d: any) => ['intercom', 'door_opener'].includes(d.type) && ['akuvox_api', 'hikvision_api'].includes(d.integration_type))
      // Solo el intercom tiene cámara. La peatonal (door_opener, A02) no: pedirle
      // video gastaba un túnel y un login en el portero para terminar en error.
      // `_camara`: si el equipo tiene cámara (intercom). `_video`: si el video
      // está funcionando; se apaga cuando falla después de reintentar.
      .map((d: any) => ({
        ...d,
        _online: d.status === 'active',
        _camara: d.type === 'intercom',
        _video: d.status === 'active' && d.type === 'intercom',
      }))
    enVivo.value = porteros.value.find((p) => p._video)?.id ?? null
    accessLogs.value = logsRes.data
  } catch { /* empty */ }
  finally { loadingDevices.value = false; loadingLogs.value = false }
}

onMounted(async () => {
  await load()
  // Abrir modal de código si viene ?codigo=1 desde Home
  if (route.query.codigo) openCodeModal()
})

onUnmounted(() => {
  if (cooldownTimer) clearInterval(cooldownTimer)
  if (cooldownInterval) clearInterval(cooldownInterval)
})
</script>

<style scoped lang="scss">
.accesos { display: flex; flex-direction: column; }
.accesos__section { padding: 16px 16px 0; &:last-child { padding-bottom: 8px; } }
.accesos__porteros { padding-top: 16px; }
.accesos__porteros-head { align-items: baseline; }
.accesos__hint { font-size: 12.5px; color: var(--c-text-sec); font-weight: 500; }
.accesos__loading { text-align: center; padding: 2rem; color: var(--c-text-ter); .material-symbols-outlined { font-size: 28px; } }
.accesos__empty {
  display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 28px; text-align: center;
  color: var(--c-text-sec); font-size: 13px;
  .material-symbols-outlined { font-size: 32px; color: var(--c-text-ter); }
}

/* ── Portero card ── */
.portero-list { display: flex; flex-direction: column; gap: 13px; }
.portero {
  background: var(--c-surface); border-radius: 14px; border: 1px solid var(--c-border);
  box-shadow: var(--c-shadow); overflow: hidden;
}
.portero__feed {
  position: relative; aspect-ratio: 16 / 9; cursor: pointer;
  background: radial-gradient(120% 90% at 30% 18%, #2b2b30 0%, #1a1a1d 45%, #0c0c0e 100%);
}
.portero__img { width: 100%; height: 100%; object-fit: cover; display: block; }
// Sin cámara: franja baja en vez del recuadro 16:9 de video.
.portero__feed--sincamara { aspect-ratio: auto; min-height: 112px; }
.portero__sincamara {
  position: absolute; top: 14px; left: 14px;
  display: inline-flex; align-items: center; gap: 6px;
  color: rgba(255, 255, 255, 0.6); font-size: 12px; font-weight: 600;
  .material-symbols-outlined { font-size: 18px; }
}
.portero__offline {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  color: rgba(255, 255, 255, 0.55); font-size: 12px; font-weight: 600;
  .material-symbols-outlined { font-size: 26px; color: rgba(255, 255, 255, 0.45); }
}
// Sube por encima del degradado de abajo, y no abre el sheet (click.stop).
.portero__retryvideo {
  position: relative; z-index: 2; margin-top: 4px;
  display: inline-flex; align-items: center; gap: 4px;
  padding: 5px 10px; border-radius: 999px; border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08); color: rgba(255, 255, 255, 0.75);
  font-size: 11.5px; font-weight: 600; cursor: pointer;
  .material-symbols-outlined { font-size: 14px; color: inherit; }
}
.portero__top { position: absolute; top: 11px; left: 11px; right: 11px; display: flex; justify-content: space-between; }
.portero__live {
  display: flex; align-items: center; gap: 6px; background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(6px); padding: 5px 9px; border-radius: 999px;
  color: #fff; font-size: 10px; font-weight: 700; letter-spacing: 0.5px;
}
.portero__livedot {
  width: 6px; height: 6px; border-radius: 999px; background: #ff3b30; box-shadow: 0 0 7px #ff3b30;
  animation: dot-pulse 1.6s ease-in-out infinite;
  &--off { background: #888; box-shadow: none; animation: none; }
}
.portero__bottom {
  position: absolute; bottom: 0; left: 0; right: 0; padding: 30px 13px 11px;
  background: linear-gradient(0deg, rgba(0, 0, 0, 0.62), transparent);
  display: flex; align-items: flex-end; justify-content: space-between;
}
.portero__meta { min-width: 0; }
.portero__name { color: #fff; font-size: 17px; font-weight: 800; letter-spacing: -0.3px; text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.portero__place { color: rgba(255, 255, 255, 0.72); font-size: 12px; margin-top: 1px; }
.portero__watch {
  display: flex; align-items: center; gap: 5px; flex-shrink: 0; background: rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(6px); padding: 6px 11px; border-radius: 999px; color: #fff; font-size: 12px; font-weight: 600;
  .material-symbols-outlined { font-size: 14px; }
}
.portero__footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 11px 13px 12px; }
.portero__status { display: flex; align-items: center; gap: 7px; font-size: 12.5px; color: var(--c-text-sec); font-weight: 500; }
.portero__sdot { width: 7px; height: 7px; border-radius: 999px; &--on { background: var(--c-success); } &--off { background: var(--c-text-ter); } }
.portero__open {
  flex-shrink: 0; display: flex; align-items: center; gap: 7px; padding: 9px 17px; border-radius: 9px; border: none;
  background: var(--accent); color: #fff; font-size: 13.5px; font-weight: 800; cursor: pointer;
  box-shadow: 0 3px 12px color-mix(in srgb, var(--accent) 27%, transparent);
  .material-symbols-outlined { font-size: 18px; }
  &--off { background: var(--c-chip); color: var(--c-text-ter); box-shadow: none; cursor: default; }
}
.portero__retry {
  flex-shrink: 0; display: flex; align-items: center; gap: 7px; padding: 9px 15px; border-radius: 9px;
  background: var(--c-chip); border: 1px solid var(--c-border-2); color: var(--c-text); font-size: 13.5px; font-weight: 700; cursor: pointer;
  .material-symbols-outlined { font-size: 16px; }
}
.sheet__previvedot { width: 6px; height: 6px; border-radius: 999px; background: #ff3b30; box-shadow: 0 0 6px #ff3b30; }

/* ── Quick actions ── */
.qrow { display: flex; gap: 11px; }
.qa {
  flex: 1; background: var(--c-surface); border-radius: 12px; border: 1px solid var(--c-border);
  padding: 16px 8px 13px; display: flex; flex-direction: column; align-items: center; gap: 9px;
  cursor: pointer; box-shadow: var(--c-shadow); text-decoration: none;
  &:active { transform: scale(0.97); }
}
.qa__icon {
  width: 40px; height: 40px; border-radius: 11px; background: var(--c-chip);
  display: flex; align-items: center; justify-content: center;
  .material-symbols-outlined { font-size: 21px; color: var(--c-text); }
}
.qa__label { font-size: 12.5px; font-weight: 600; color: var(--c-text); text-align: center; line-height: 1.25; }

/* ── Recent ── */
.accesos__recent { padding: 4px 14px; }
.rrow { display: flex; align-items: center; gap: 12px; padding: 12px 2px; & + .rrow { border-top: 1px solid var(--c-border); } }
.rrow__icon {
  width: 38px; height: 38px; border-radius: 11px; flex-shrink: 0; display: flex; align-items: center; justify-content: center;
  &--ok { background: var(--c-success-bg); .material-symbols-outlined { color: var(--c-success); } }
  &--no { background: var(--c-danger-bg); .material-symbols-outlined { color: var(--c-danger); } }
  .material-symbols-outlined { font-size: 19px; }
}
.rrow__info { flex: 1; min-width: 0; }
.rrow__title { font-size: 14.5px; font-weight: 600; color: var(--c-text); }
.rrow__method { font-size: 12.5px; color: var(--c-text-sec); }
.rrow__time { font-size: 12.5px; color: var(--c-text-ter); font-weight: 500; font-variant-numeric: tabular-nums; }

/* ── Viewer ── */
.viewer { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.92); display: flex; align-items: center; justify-content: center; z-index: 500; padding: 1rem; }
.viewer__box { background: #0a0d18; border-radius: 14px; overflow: hidden; width: 100%; max-width: 480px; }
.viewer__head { display: flex; align-items: center; justify-content: space-between; padding: 1rem 1.25rem; }
.viewer__name { font-size: 0.95rem; font-weight: 700; color: #fff; margin-bottom: 0.25rem; }
.viewer__live { display: inline-flex; align-items: center; gap: 5px; font-size: 0.6rem; font-weight: 800; color: #fff; }
.viewer__dot { width: 7px; height: 7px; border-radius: 999px; background: #ff3b30; box-shadow: 0 0 6px #ff3b30; animation: dot-pulse 1.6s ease-in-out infinite; }
.viewer__close { width: 32px; height: 32px; border-radius: 50%; background: rgba(255, 255, 255, 0.12); border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #fff; .material-symbols-outlined { font-size: 18px; } }
.viewer__feed { aspect-ratio: 16 / 9; background: #06070c; }
.viewer__img { width: 100%; height: 100%; object-fit: cover; display: block; }
.viewer__open {
  width: calc(100% - 2.5rem); margin: 1rem 1.25rem; padding: 0.875rem; border: none; border-radius: 0.875rem;
  background: var(--accent); color: #fff; font-size: 0.95rem; font-weight: 700; cursor: pointer;
  display: flex; align-items: center; justify-content: center; gap: 0.5rem;
  .material-symbols-outlined { font-size: 20px; }
}

/* ── Bottom sheet ── */
.sheet-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.5); backdrop-filter: blur(4px); z-index: 500; display: flex; align-items: flex-end; justify-content: center; }
.sheet {
  width: 100%; max-width: 480px; background: var(--c-surface); border-radius: 19px 19px 0 0;
  padding: 12px 18px calc(30px + env(safe-area-inset-bottom));
  box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.35);
}
.sheet__handle { width: 38px; height: 5px; border-radius: 999px; background: var(--c-border-2); margin: 0 auto 16px; }
.sheet__head { display: flex; align-items: center; gap: 13px; margin-bottom: 16px; }
.sheet__icon {
  width: 48px; height: 48px; border-radius: 10px; flex-shrink: 0; background: color-mix(in srgb, var(--accent) 8%, transparent);
  display: flex; align-items: center; justify-content: center;
  .material-symbols-outlined { font-size: 23px; color: var(--accent); }
}
.sheet__titles { flex: 1; min-width: 0; }
.sheet__title { font-size: 18px; font-weight: 800; color: var(--c-text); letter-spacing: -0.3px; &--center { text-align: center; } }
.sheet__place { font-size: 13px; color: var(--c-text-sec); }
.sheet__sub { font-size: 13px; color: var(--c-text-sec); text-align: center; margin-bottom: 1.25rem; }
.sheet__preview { position: relative; border-radius: 12px; overflow: hidden; aspect-ratio: 16 / 9; margin-bottom: 16px; background: #06070c; }
.sheet__previmg { width: 100%; height: 100%; object-fit: cover; display: block; }
.sheet__previve { position: absolute; top: 10px; left: 10px; display: inline-flex; align-items: center; gap: 5px; background: rgba(0, 0, 0, 0.5); backdrop-filter: blur(6px); padding: 5px 9px; border-radius: 999px; color: #fff; font-size: 10px; font-weight: 700; }
.sheet__cta {
  width: 100%; margin-top: 1rem; padding: 0.875rem; border: none; border-radius: 0.875rem;
  background: var(--accent); color: #fff; font-size: 0.95rem; font-weight: 700; cursor: pointer;
  display: flex; align-items: center; justify-content: center; gap: 0.5rem;
  .material-symbols-outlined { font-size: 20px; }
  &:disabled { opacity: 0.5; cursor: not-allowed; }
}
.sheet__ghost { width: 100%; margin-top: 0.75rem; padding: 0.5rem; background: none; border: none; color: var(--c-text-sec); font-size: 0.9rem; font-weight: 600; cursor: pointer; }

/* ── PIN ── */
.pincode { display: flex; justify-content: center; gap: 0.5rem; margin: 1rem 0 0.75rem; flex-wrap: wrap; &--loading { height: 52px; align-items: center; } }
.pincode__digit { width: 38px; height: 50px; border-radius: 0.75rem; background: var(--c-chip); display: flex; align-items: center; justify-content: center; font-size: 1.4rem; font-weight: 800; color: var(--c-text); font-variant-numeric: tabular-nums; }
.pincode-empty {
  display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding: 1.25rem 0.5rem; text-align: center;
  .material-symbols-outlined { font-size: 36px; color: var(--c-text-ter); }
  p { font-size: 0.82rem; color: var(--c-text-sec); line-height: 1.4; max-width: 240px; }
}
.pincode__copy {
  width: 100%; display: flex; align-items: center; justify-content: center; gap: 0.5rem; padding: 0.625rem;
  background: var(--c-chip); border: 1px solid var(--c-border); border-radius: 0.75rem;
  font-size: 0.82rem; font-weight: 600; color: var(--c-text); cursor: pointer; margin-bottom: 0.5rem;
  .material-symbols-outlined { font-size: 18px; }
}
.pincode__validity {
  display: flex; align-items: center; justify-content: center; gap: 0.375rem; font-size: 0.8rem; color: var(--accent); margin-bottom: 1rem;
  .material-symbols-outlined { font-size: 16px; }
}

.pincode-error {
  display: flex; align-items: flex-start; gap: 8px; margin-top: 12px;
  padding: 10px 12px; border-radius: 9px;
  background: var(--c-danger-bg); color: var(--c-danger);
  font-size: 13.5px; font-weight: 600; line-height: 1.4; text-align: left;
  .material-symbols-outlined { font-size: 18px; flex-shrink: 0; }
  p { margin: 0; }
}

.spin { display: inline-block; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes dot-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

.fade-enter-active, .fade-leave-active { transition: opacity 0.25s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.sheet-enter-active, .sheet-leave-active { transition: all 0.3s cubic-bezier(.2, .9, .3, 1); }
.sheet-enter-from .sheet, .sheet-leave-to .sheet { transform: translateY(100%); }
.sheet-enter-from, .sheet-leave-to { opacity: 0; }
</style>
