<template>
  <div>
    <AppTopHeader title="Cámaras" :subtitle="unitLabel" :notif="0" />

    <main class="screen-body cams">
      <AppNoUnitState v-if="!authStore.currentMembership" />

      <template v-else>
        <div v-if="loading" class="cams__grid">
          <div v-for="i in 4" :key="i" class="cams__skeleton" />
        </div>

        <div v-else-if="cameras.length === 0" class="cams__empty">
          <span class="material-symbols-outlined">videocam_off</span>
          <p>No hay cámaras configuradas</p>
        </div>

        <template v-else>
          <!-- resumen de estado -->
          <div class="cams__summary">
            <div class="cams__counts">
              <span class="cams__count"><span class="cams__dot cams__dot--on" /> {{ onlineCount }} en línea</span>
              <span v-if="offlineCount > 0" class="cams__count cams__count--muted"><span class="cams__dot" /> {{ offlineCount }} sin conexión</span>
            </div>
            <button class="cams__refresh" @click="refresh">
              <span class="material-symbols-outlined" :class="{ spin: refreshing }">refresh</span> Actualizar
            </button>
          </div>

          <!-- cámara destacada -->
          <button v-if="featured" class="camhero" @click="openViewer(featured)">
            <!-- Video MJPEG del portero: AppVideoEnVivo para reconectar sin
                 parpadeo. Las miniaturas de Hik-Connect siguen como <img>. -->
            <AppVideoEnVivo
              v-if="featured.liveUrl && imgOf(featured)"
              :src="imgOf(featured)!"
              alt="Cámara destacada"
              @load="reiniciarFallas"
              @error="videoAlFallar()"
            />
            <img v-else-if="imgOf(featured)" :src="imgOf(featured)!" class="camhero__img" alt="Cámara destacada">
            <div v-else class="camhero__placeholder"><span class="material-symbols-outlined">videocam</span></div>
            <div class="camhero__top">
              <!-- Sin el v-if, una cámara desconectada anunciaba "EN VIVO"
                   sobre una imagen congelada. Es la peor mentira posible en
                   una pantalla de vigilancia. -->
              <span v-if="featured.online" class="camhero__live"><span class="camhero__livedot" /> EN VIVO</span>
              <span v-else class="camhero__live camhero__live--off">SIN CONEXIÓN</span>
              <span class="camhero__clock">{{ currentTime }}</span>
            </div>
            <div class="camhero__bottom">
              <div>
                <div class="camhero__name">{{ featured.name }}</div>
                <div class="camhero__place">{{ featured.location || zoneOf(featured) }}</div>
              </div>
              <span class="camhero__expand"><span class="material-symbols-outlined">fullscreen</span></span>
            </div>
          </button>

          <!-- grid por zona -->
          <div v-for="z in zones" :key="z.name" class="cams__zone">
            <div class="cams__zonelabel">{{ z.name }} <span class="cams__zonecount">{{ z.items.length }}</span></div>
            <div class="cams__grid">
              <button v-for="cam in z.items" :key="cam.id" class="camtile" @click="openViewer(cam)">
                <img v-if="imgOf(cam)" :src="imgOf(cam)!" class="camtile__img" alt="Cámara">
                <div v-else class="camtile__placeholder"><span class="material-symbols-outlined">videocam</span></div>
                <span v-if="cam.online" class="camtile__live"><span class="camtile__livedot" /> EN VIVO</span>
                <span v-else class="camtile__live camtile__live--off">SIN CONEXIÓN</span>
                <div class="camtile__bottom">
                  <div class="camtile__name">{{ cam.name }}</div>
                  <div class="camtile__place">{{ cam.location || zoneOf(cam) }}</div>
                </div>
              </button>
            </div>
          </div>
        </template>
      </template>
    </main>

    <!-- ── Visor ─────────────────────────────────────── -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="selectedCam" class="viewer" @click.self="closeViewer">
          <div class="viewer__box">
            <!-- Identidad y estado arriba; abajo van las acciones. Antes el
                 "EN VIVO" salía dos veces y el nombre se repetía. -->
            <header class="viewer__head">
              <div class="viewer__id">
                <div class="viewer__name">{{ selectedCam.name }}</div>
                <div class="viewer__place">{{ selectedCam.location || zoneOf(selectedCam) }}</div>
              </div>
              <span class="viewer__badge" :class="selectedCam.online ? 'viewer__badge--live' : 'viewer__badge--off'">
                <span class="viewer__dot" />
                {{ selectedCam.online ? 'EN VIVO' : 'SIN CONEXIÓN' }}
              </span>
              <button class="viewer__close" aria-label="Cerrar" @click="closeViewer">
                <span class="material-symbols-outlined">close</span>
              </button>
            </header>

            <div ref="viewerFeedRef" class="viewer__feed" :class="{ 'viewer__feed--fs': isFullscreen }">
              <!-- En pantalla completa el header con la X queda fuera del
                   elemento, así que hay que repetir la salida AQUÍ DENTRO.
                   Sin esto, en tablet o teléfono te quedas encerrado: Escape
                   no existe y el gesto de atrás sale de la app entera. -->
              <button v-if="isFullscreen" class="viewer__exitfs" @click.stop="exitFullscreen">
                <span class="material-symbols-outlined">fullscreen_exit</span> Salir
              </button>

              <!-- Al fallar, un <img> roto dibuja su propio texto alt en la
                   esquina, encima del mensaje de estado. Se desmonta; el
                   botón Reintentar lo vuelve a montar. -->
              <AppVideoEnVivo
                v-if="selectedCam.liveUrl && modalState !== 'error' && videoActivo"
                :src="conCiclo(selectedCam.liveUrl)"
                ajuste="contain"
                alt="Transmisión en vivo"
                @load="modalState = 'playing'; reiniciarFallas()"
                @error="videoAlFallar() || (modalState = 'error')"
              />
              <video v-else ref="modalVideoRef" autoplay muted playsinline class="viewer__media" />

              <!-- Una cámara desconectada no es un error de reproducción: no
                   tiene caso dejar el spinner girando ni decir "sin señal"
                   como si fuera algo que reintentar arregla. -->
              <div v-if="!selectedCam.online" class="viewer__state">
                <span class="material-symbols-outlined">cloud_off</span>
                <span class="viewer__statetitle">Cámara sin conexión</span>
                <span class="viewer__statetext">No está reportando al servidor. Revisa su corriente y su red.</span>
              </div>
              <div v-else-if="modalState === 'loading'" class="viewer__state">
                <span class="material-symbols-outlined spin">progress_activity</span>
                <span class="viewer__statetext">Conectando…</span>
              </div>
              <div v-else-if="modalState === 'error'" class="viewer__state">
                <span class="material-symbols-outlined">videocam_off</span>
                <span class="viewer__statetitle">Sin señal</span>
                <button class="viewer__retry" @click="retryViewer">Reintentar</button>
              </div>
            </div>

            <footer class="viewer__bar">
              <span class="viewer__clock">
                <span class="material-symbols-outlined">schedule</span> {{ currentTime }}
              </span>
              <div class="viewer__actions">
                <button v-if="selectedCam.online" class="viewer__action" @click="retryViewer">
                  <span class="material-symbols-outlined">refresh</span> Recargar
                </button>
                <button class="viewer__action" @click="toggleFullscreen">
                  <span class="material-symbols-outlined">
                    {{ isFullscreen ? 'fullscreen_exit' : 'fullscreen' }}
                  </span>
                  {{ isFullscreen ? 'Salir' : 'Pantalla completa' }}
                </button>
              </div>
            </footer>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import Hls from 'hls.js'

definePageMeta({ layout: 'resident', middleware: 'auth' })

const authStore = useAuthStore()
const api = useApi()
const config = useRuntimeConfig()

const unitLabel = computed(() => {
  const u = authStore.currentUnit
  if (!u) return ''
  return u.building ? `${u.building} · Depto ${u.unit_number}` : `Depto ${u.unit_number}`
})

const devices = ref<any[]>([])
const loading = ref(true)
const refreshing = ref(false)
const selectedCam = ref<any>(null)

const cameras = computed(() => {
  const base = config.public.apiBase
  const token = authStore.token
  const communityId = authStore.currentMembership?.community_id
  // El criterio vive en useCameras: la barra de navegación necesita el mismo
  // para decidir si dibuja este tab.
  return devices.value
    .filter(esCamara)
    .map((d) => {
      const isHik = d.integration_type === 'hik_connect'
      const online = isHik
        ? (d.connection_config?.online === 'true' || d.connection_config?.online === true)
        : d.status === 'active'
      return {
        ...d,
        isHik,
        online,
        // MJPEG on-premise (akuvox/hikvision) usa una URL live directa en <img>.
        // Hik-Connect cloud NO: usa thumbnail en el grid y HLS on-demand en el visor.
        liveUrl: (d.integration_type === 'akuvox_api' || d.integration_type === 'hikvision_api')
          ? `${base}/api/v1/communities/${communityId}/devices/${d.id}/live?token=${token}`
          : null,
      }
    })
})

// Miniaturas de cámaras Hik-Connect (URL cloud válida ~1 día), keyed por device id.
const thumbs = ref<Record<string, string>>({})
async function loadThumbs() {
  const communityId = authStore.currentMembership?.community_id
  if (!communityId) return
  await Promise.all(
    cameras.value
      .filter((c) => c.isHik && !thumbs.value[c.id])
      .map(async (c) => {
        try {
          const res = await api.get<{ data: { url: string } }>(`/api/v1/communities/${communityId}/devices/${c.id}/thumbnail`)
          if (res.data?.url) thumbs.value = { ...thumbs.value, [c.id]: res.data.url }
        } catch { /* cámara offline o sin snapshot aún */ }
      }),
  )
}
// src de imagen para hero/tiles: live MJPEG (akuvox/hik) o thumbnail cloud (hik-connect)
// Un solo video MJPEG a la vez: cada uno le cuesta al API un túnel a Akuvox y
// un hilo mientras esté abierto, y con unos pocos el API deja de atender lo
// demás, incluido abrir la puerta. El video va en la destacada y, con el visor
// abierto, solo en el visor; los mosaicos MJPEG muestran el recuadro de "toca
// para ver". Hik-Connect no pasa por el API, así que sus miniaturas siguen.
// Un error del video casi siempre es pasajero: se reintenta solo antes de
// mostrar "Sin señal" (ver useVideoEnVivo).
const { activo: videoActivo, ciclo: videoCiclo, alFallar: videoAlFallar, reiniciarFallas } = useVideoEnVivo()
// `c` hace de cada reconexión una petición nueva (ver useVideoEnVivo).
function conCiclo(url: string) { return `${url}&c=${videoCiclo.value}` }
function imgOf(cam: any): string | null {
  if (cam.liveUrl) {
    const esLaDestacada = cam.id === featured.value?.id
    return esLaDestacada && !selectedCam.value && videoActivo.value ? conCiclo(cam.liveUrl) : null
  }
  return thumbs.value[cam.id] || null
}

function zoneOf(cam: any) {
  return ['intercom', 'door_opener'].includes(cam.type) ? 'Porteros' : 'Áreas comunes'
}
const onlineCount = computed(() => cameras.value.filter((c) => c.online).length)
const offlineCount = computed(() => cameras.value.length - onlineCount.value)
const featured = computed(() => cameras.value.find((c) => zoneOf(c) === 'Porteros' && c.online) ?? cameras.value[0] ?? null)
const zones = computed(() => {
  const rest = cameras.value.filter((c) => c.id !== featured.value?.id)
  return [
    { name: 'Porteros', items: rest.filter((c) => zoneOf(c) === 'Porteros') },
    { name: 'Áreas comunes', items: rest.filter((c) => zoneOf(c) === 'Áreas comunes') },
  ].filter((z) => z.items.length > 0)
})

// reloj
const currentTime = ref('')
let clock: ReturnType<typeof setInterval>
function tick() {
  const d = new Date()
  currentTime.value = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
}

async function load() {
  const communityId = authStore.currentMembership?.community_id
  if (!communityId) { loading.value = false; return }
  try {
    const res = await api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/devices`)
    devices.value = res.data
    loadThumbs() // miniaturas Hik-Connect en background
  } catch { /* empty */ }
}
async function refresh() {
  refreshing.value = true
  await load()
  setTimeout(() => { refreshing.value = false }, 600)
}

function openViewer(cam: any) { selectedCam.value = cam }

onMounted(async () => {
  tick(); clock = setInterval(tick, 1000)
  await load()
  loading.value = false
})

// ── Visor HLS ──
// viewerHlsUrl: URL HLS a reproducir en el <video> del visor. Para Hik-Connect
// se pide on-demand al backend (expira); para otros con stream_url se usa directo.
const modalVideoRef = ref<HTMLVideoElement | null>(null)
const modalState = ref<'loading' | 'playing' | 'error'>('loading')
const viewerHlsUrl = ref<string | null>(null)
let modalHls: Hls | null = null
function destroyModalHls() { if (modalHls) { modalHls.destroy(); modalHls = null } }

watchEffect(() => {
  const video = modalVideoRef.value
  const url = viewerHlsUrl.value
  if (!url || !video) return
  destroyModalHls()
  modalState.value = 'loading'
  if (Hls.isSupported()) {
    const hls = new Hls({ lowLatencyMode: true, liveSyncDurationCount: 3 })
    modalHls = hls
    hls.loadSource(url)
    hls.attachMedia(video)
    hls.on(Hls.Events.MANIFEST_PARSED, () => { modalState.value = 'playing'; video.play().catch(() => {}) })
    hls.on(Hls.Events.ERROR, (_e, data) => { if (data.fatal) modalState.value = 'error' })
  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = url
    video.load()
    video.addEventListener('loadedmetadata', () => { modalState.value = 'playing'; video.play().catch(() => {}) }, { once: true })
    video.addEventListener('error', () => { modalState.value = 'error' }, { once: true })
  } else {
    modalState.value = 'error'
  }
}, { flush: 'post' })

watch(selectedCam, async (cam) => {
  destroyModalHls()
  viewerHlsUrl.value = null
  if (!cam) { modalState.value = 'loading'; return }
  modalState.value = 'loading'
  if (cam.liveUrl) return // MJPEG on-premise se ve por <img>, no <video>
  if (cam.isHik) {
    // URL HLS fresca on-demand (expira ~10 min, no se persiste)
    try {
      const communityId = authStore.currentMembership?.community_id
      const res = await api.get<{ data: { url: string } }>(`/api/v1/communities/${communityId}/devices/${cam.id}/stream`)
      viewerHlsUrl.value = res.data?.url || null
      if (!viewerHlsUrl.value) modalState.value = 'error'
    } catch { modalState.value = 'error' }
  } else {
    viewerHlsUrl.value = cam.stream_url || null
    if (!viewerHlsUrl.value) modalState.value = 'error'
  }
})

// ── Controles del visor ──
const viewerFeedRef = ref<HTMLElement | null>(null)

function closeViewer() { selectedCam.value = null }

// Reintentar es volver a disparar el watch: se limpia y se reasigna la misma
// cámara. Sin esto, un fallo puntual de red dejaba el visor muerto hasta
// cerrarlo y abrirlo de nuevo.
function retryViewer() {
  reiniciarFallas()
  const cam = selectedCam.value
  if (!cam) return
  selectedCam.value = null
  nextTick(() => { selectedCam.value = cam })
}

// `isFullscreen` es nuestro, no del navegador, porque hay dos caminos: el
// nativo y el de respaldo en CSS. Lo que dibuja el botón de salida es este
// estado, no `document.fullscreenElement`.
const isFullscreen = ref(false)
// Safari en iPhone y iPad no deja poner un <div> en pantalla completa. Ahí el
// botón nativo simplemente no hacía nada; con el respaldo en CSS el visor se
// estira igual y la salida sigue a la vista.
const usingCssFullscreen = ref(false)

function enterFullscreen() {
  const el = viewerFeedRef.value
  if (!el) return
  if (el.requestFullscreen) {
    el.requestFullscreen()
      .then(() => { isFullscreen.value = true })
      .catch(() => { usingCssFullscreen.value = true; isFullscreen.value = true })
  } else {
    usingCssFullscreen.value = true
    isFullscreen.value = true
  }
}

function exitFullscreen() {
  if (usingCssFullscreen.value) {
    usingCssFullscreen.value = false
    isFullscreen.value = false
    return
  }
  document.exitFullscreen?.().catch(() => {})
  isFullscreen.value = false
}

function toggleFullscreen() {
  if (isFullscreen.value) exitFullscreen()
  else enterFullscreen()
}

// El usuario también puede salir por su cuenta (Escape, gesto, tecla F11).
// Sin escuchar esto, el botón se quedaba diciendo "Salir" para siempre.
function onFullscreenChange() {
  if (!document.fullscreenElement && !usingCssFullscreen.value) isFullscreen.value = false
}

function onKeydown(e: KeyboardEvent) {
  if (e.key !== 'Escape' || !selectedCam.value) return
  // Estando en pantalla completa, Escape sale de ella y nada más. Cerrar
  // también el visor de un solo toque sería perder de vista la cámara cuando
  // solo querías achicarla.
  if (isFullscreen.value) { exitFullscreen(); return }
  closeViewer()
}

// Con el visor abierto, la página de atrás seguía haciendo scroll debajo del
// overlay: se cerraba el visor y habías perdido tu lugar en la lista.
watch(selectedCam, (cam) => {
  if (import.meta.client) document.body.style.overflow = cam ? 'hidden' : ''
  // Cerrar el visor sin deshacer la pantalla completa dejaba al navegador
  // mostrando un elemento que ya no existe.
  if (!cam && isFullscreen.value) exitFullscreen()
})

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  document.addEventListener('fullscreenchange', onFullscreenChange)
})

onUnmounted(() => {
  clearInterval(clock)
  destroyModalHls()
  window.removeEventListener('keydown', onKeydown)
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  if (import.meta.client) document.body.style.overflow = ''
})
</script>

<style scoped lang="scss">
.cams { display: flex; flex-direction: column; padding: 14px var(--app-pad) 24px; }
.cams__empty { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; padding: 3rem 0; color: var(--c-text-sec); .material-symbols-outlined { font-size: 48px; opacity: 0.4; } }
/* Con ancho, tres cámaras por fila: a dos columnas cada mosaico se estiraba
   hasta perder la proporción de una toma de cámara. */
.cams__grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 11px;
  @media (min-width: 768px) { grid-template-columns: repeat(3, 1fr); gap: 14px; }
}
.cams__skeleton { aspect-ratio: 4 / 3; border-radius: 11px; background: var(--c-chip); animation: pulse 1.5s ease-in-out infinite; }

.cams__summary { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.cams__counts { display: flex; align-items: center; gap: 14px; }
.cams__count { display: flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 600; color: var(--c-text); &--muted { color: var(--c-text-sec); } }
.cams__dot { width: 8px; height: 8px; border-radius: 999px; background: var(--c-text-ter); &--on { background: var(--c-success); box-shadow: 0 0 7px var(--c-success); } }
.cams__refresh {
  display: flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 999px;
  background: var(--c-surface); border: 1px solid var(--c-border); color: var(--c-text); font-size: 12.5px; font-weight: 600; cursor: pointer; box-shadow: var(--c-shadow);
  .material-symbols-outlined { font-size: 15px; color: var(--c-text-sec); }
}

/* hero */
/* En 16/10 sin tope, a 1040px de ancho la destacada medía 650px de alto y se
   comía la pantalla entera: había que hacer scroll para ver que había más. */
.camhero { max-height: 46dvh; width: 100%; border: none; padding: 0; cursor: pointer; display: block; border-radius: 14px; overflow: hidden; position: relative; aspect-ratio: 16 / 10; box-shadow: 0 10px 26px rgba(0, 0, 0, 0.18); margin-bottom: 22px; background: #0e0f13; }
.camhero__img { width: 100%; height: 100%; object-fit: cover; display: block; }
.camhero__placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: radial-gradient(120% 90% at 30% 18%, #2b2b30, #0c0c0e); .material-symbols-outlined { font-size: 36px; color: rgba(255, 255, 255, 0.3); } }
.camhero__top { position: absolute; top: 12px; left: 12px; right: 12px; display: flex; justify-content: space-between; }
.camhero__live { display: flex; align-items: center; gap: 6px; background: rgba(0, 0, 0, 0.5); backdrop-filter: blur(6px); padding: 6px 11px; border-radius: 999px; color: #fff; font-size: 11px; font-weight: 700; letter-spacing: 0.6px; }
.camhero__live--off { background: rgba(0, 0, 0, 0.55); color: rgba(255, 255, 255, 0.62); }
.camhero__livedot { width: 7px; height: 7px; border-radius: 999px; background: #ff3b30; box-shadow: 0 0 8px #ff3b30; animation: dot-pulse 1.6s ease-in-out infinite; }
.camhero__clock { display: flex; align-items: center; color: #fff; font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; background: rgba(0, 0, 0, 0.42); backdrop-filter: blur(6px); padding: 5px 10px; border-radius: 999px; }
.camhero__bottom { position: absolute; bottom: 0; left: 0; right: 0; padding: 34px 14px 13px; background: linear-gradient(0deg, rgba(0, 0, 0, 0.6), transparent); display: flex; align-items: flex-end; justify-content: space-between; }
.camhero__name { color: #fff; font-size: 18px; font-weight: 800; letter-spacing: -0.3px; text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7); }
.camhero__place { color: rgba(255, 255, 255, 0.72); font-size: 12.5px; margin-top: 1px; }
.camhero__expand { width: 38px; height: 38px; border-radius: 11px; background: rgba(255, 255, 255, 0.16); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; flex-shrink: 0; .material-symbols-outlined { font-size: 18px; color: #fff; } }

/* zonas */
.cams__zone { margin-bottom: 18px; }
.cams__zonelabel { display: flex; align-items: center; gap: 8px; padding: 0 2px 11px; font-size: 13px; font-weight: 800; letter-spacing: 0.4px; text-transform: uppercase; color: var(--c-text-sec); }
.cams__zonecount { min-width: 18px; height: 18px; padding: 0 6px; border-radius: 999px; background: var(--c-chip); color: var(--c-text-sec); font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center; }

.camtile { border: none; padding: 0; cursor: pointer; position: relative; border-radius: 11px; overflow: hidden; aspect-ratio: 4 / 3; box-shadow: 0 5px 14px rgba(0, 0, 0, 0.13); background: #0e0f13; }
.camtile__img { width: 100%; height: 100%; object-fit: cover; display: block; }
.camtile__placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: radial-gradient(120% 90% at 30% 18%, #2b2b30, #0c0c0e); .material-symbols-outlined { font-size: 22px; color: rgba(255, 255, 255, 0.3); } }
.camtile__live { position: absolute; top: 8px; left: 8px; display: flex; align-items: center; gap: 5px; background: rgba(0, 0, 0, 0.5); backdrop-filter: blur(6px); padding: 4px 8px; border-radius: 999px; color: #fff; font-size: 9.5px; font-weight: 700; }
.camtile__live--off { color: rgba(255, 255, 255, 0.6); }
.camtile__livedot { width: 6px; height: 6px; border-radius: 999px; background: #ff3b30; box-shadow: 0 0 7px #ff3b30; animation: dot-pulse 1.6s ease-in-out infinite; }
.camtile__bottom { position: absolute; bottom: 0; left: 0; right: 0; padding: 22px 10px 9px; background: linear-gradient(0deg, rgba(0, 0, 0, 0.62), transparent); text-align: left; }
.camtile__name { color: #fff; font-size: 12.5px; font-weight: 700; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.camtile__place { color: rgba(255, 255, 255, 0.66); font-size: 10.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* viewer */
/* El visor es la única pieza de la app que se sale del tema: el video manda y
   cualquier cosa clara alrededor arruina la imagen. Por eso los colores van
   fijos en oscuro, no con tokens. */
.viewer {
  position: fixed; inset: 0; z-index: 500;
  background: rgba(0, 0, 0, 0.9);
  backdrop-filter: blur(8px);
  display: flex; align-items: center; justify-content: center;
  padding: 16px;
}
.viewer__box {
  background: #0d0e13;
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 14px;
  overflow: hidden;
  width: 100%;
  /* Antes eran 440px fijos: en tablet o escritorio el video quedaba del
     tamaño de una estampilla en medio de la pantalla. */
  max-width: min(1100px, 100%);
  max-height: calc(100dvh - 32px);
  display: flex;
  flex-direction: column;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
}

.viewer__head {
  display: flex; align-items: center; gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
}
.viewer__id { flex: 1; min-width: 0; }
.viewer__name {
  font-size: 15.5px; font-weight: 700; color: #fff; letter-spacing: -0.2px;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.viewer__place { font-size: 12.5px; color: rgba(255, 255, 255, 0.5); margin-top: 2px; }
.viewer__badge {
  display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0;
  padding: 5px 11px; border-radius: 999px;
  font-size: 10.5px; font-weight: 800; letter-spacing: 0.5px;
  &--live { background: rgba(255, 59, 48, 0.15); color: #ff6b61; }
  &--off { background: rgba(255, 255, 255, 0.08); color: rgba(255, 255, 255, 0.5); }
}
.viewer__badge--live .viewer__dot {
  background: #ff3b30; box-shadow: 0 0 6px #ff3b30;
  animation: dot-pulse 1.6s ease-in-out infinite;
}
.viewer__dot { width: 7px; height: 7px; border-radius: 999px; background: rgba(255, 255, 255, 0.4); }
.viewer__close {
  width: 34px; height: 34px; border-radius: 999px; flex-shrink: 0;
  background: rgba(255, 255, 255, 0.1); border: none; cursor: pointer;
  display: flex; align-items: center; justify-content: center; color: #fff;
  .material-symbols-outlined { font-size: 19px; }
}

.viewer__feed { position: relative; aspect-ratio: 16 / 9; background: #000; min-height: 0; }

/* Respaldo para Safari en iOS, que no pone un <div> en pantalla completa.
   Se ve igual que el modo nativo y el botón de salida sigue encima. */
.viewer__feed--fs {
  position: fixed; inset: 0; z-index: 600;
  aspect-ratio: auto; width: 100vw; height: 100dvh;
}

/* Flota sobre el video, con espacio para la muesca y la barra de estado. */
.viewer__exitfs {
  position: absolute;
  top: calc(env(safe-area-inset-top) + 14px);
  right: calc(env(safe-area-inset-right) + 14px);
  z-index: 10;
  display: flex; align-items: center; gap: 6px;
  padding: 10px 16px; border-radius: 999px; cursor: pointer;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #fff; font-family: var(--font-primary); font-size: 13px; font-weight: 700;
  .material-symbols-outlined { font-size: 17px; }
}
/* `contain`, no `cover`: esto es una cámara de seguridad. Recortar los bordes
   para que llene bonito es exactamente lo que no se debe hacer con evidencia. */
.viewer__media { width: 100%; height: 100%; object-fit: contain; display: block; }

.viewer__state {
  position: absolute; inset: 0;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 8px; padding: 20px; text-align: center;
  background: rgba(0, 0, 0, 0.55);
  .material-symbols-outlined { font-size: 38px; color: rgba(255, 255, 255, 0.45); }
}
.viewer__statetitle { font-size: 14.5px; font-weight: 700; color: rgba(255, 255, 255, 0.85); }
.viewer__statetext { font-size: 12.5px; line-height: 1.45; color: rgba(255, 255, 255, 0.5); max-width: 26rem; }
.viewer__retry {
  margin-top: 6px; padding: 9px 18px; border-radius: 999px; cursor: pointer;
  background: rgba(255, 255, 255, 0.12); border: none; color: #fff;
  font-family: var(--font-primary); font-size: 13px; font-weight: 700;
}

.viewer__bar {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 11px 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.07);
}
.viewer__clock {
  display: flex; align-items: center; gap: 6px;
  font-size: 12.5px; font-weight: 600; color: rgba(255, 255, 255, 0.5);
  font-variant-numeric: tabular-nums;
  .material-symbols-outlined { font-size: 15px; }
}
.viewer__actions { display: flex; gap: 8px; }
.viewer__action {
  display: flex; align-items: center; gap: 6px;
  padding: 8px 13px; border-radius: 999px; cursor: pointer;
  background: rgba(255, 255, 255, 0.09); border: none; color: rgba(255, 255, 255, 0.88);
  font-family: var(--font-primary); font-size: 12.5px; font-weight: 600;
  .material-symbols-outlined { font-size: 16px; }
}

.spin { display: inline-block; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
@keyframes dot-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
.fade-enter-active, .fade-leave-active { transition: opacity 0.25s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
