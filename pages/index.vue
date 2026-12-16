<template>
  <div>
    <AppHomeHeader :name="userName" :notif="activeVisits.length" />

    <main class="screen-body home">
      <!-- Sin unidad -->
      <AppNoUnitState v-if="!authStore.currentMembership" />

      <template v-else>
        <!-- ── Hero premium ─────────────────────────── -->
        <section class="home__hero-wrap">
          <div class="hero">
            <div class="hero__glow" />
            <div class="hero__texture" />
            <div class="hero__body">
              <div class="hero__top">
                <span class="hero__eyebrow">Mi residencia</span>
                <span class="t-chip t-chip--success hero__live">
                  <span class="t-chip__dot" /> Activa
                </span>
              </div>

              <div class="hero__name">{{ communityName }}</div>
              <div class="hero__unit">
                <span class="material-symbols-outlined">apartment</span>
                {{ unitLabel }}
              </div>

              <div class="hero__divider" />

              <div class="hero__doorrow">
                <span class="hero__doorname">
                  <span class="material-symbols-outlined hero__doorico">sensor_door</span>
                  {{ mainDoor?.name || 'Puerta principal' }}
                  <span v-if="mainDoor" class="hero__dot" />
                  <span v-if="mainDoor" class="hero__online">En línea</span>
                </span>
                <!-- El selector solo aparece si de verdad hay entre qué
                     escoger: con un portero no hay nada que decidir. -->
                <button
                  v-if="intercomDevices.length > 1"
                  class="hero__switch"
                  @click="abrirSelectorPortero"
                >
                  <span class="material-symbols-outlined">swap_horiz</span> Cambiar
                </button>
                <span v-else-if="lastAccess" class="hero__last">
                  <span class="material-symbols-outlined">schedule</span> {{ lastAccess }}
                </span>
              </div>

              <!-- La cámara del portero, en vivo, aquí mismo: para saber a
                   quién le estás abriendo antes de abrir. -->
              <div v-if="mainDoor && camaraPorteroUrl" class="hero__cam">
                <!-- Un error casi siempre es pasajero (ver useVideoEnVivo): se
                     reintenta solo y mientras tanto dice "Conectando". -->
                <AppVideoEnVivo
                  v-if="!videoReintentando"
                  :src="camaraPorteroUrl"
                  alt="Cámara del portero en vivo"
                  @load="reiniciarFallas"
                  @error="camaraFallo = !videoAlFallar()"
                />
                <div v-else class="hero__camoff">
                  <span class="material-symbols-outlined spin">progress_activity</span>
                  Conectando…
                </div>
                <span v-if="!videoReintentando" class="hero__camlive"><span class="hero__camdot" /> En vivo</span>
              </div>
              <div v-else-if="mainDoor && camaraFallo" class="hero__camoff">
                <span class="material-symbols-outlined">videocam_off</span>
                Cámara sin señal
                <button class="hero__camretry" @click="reintentarCamara">Reintentar</button>
              </div>

              <!-- Sin portero conectado el control se muestra apagado y con el
                   motivo. Antes se deslizaba igual y decía "Puerta abierta"
                   sin haber abierto nada. -->
              <AppSlideToUnlock
                on-dark
                :disabled="!mainDoor || doorCooldown > 0"
                :label="doorLabel"
                :action="() => openMainDoor('residentes')"
              />

              <!-- Las otras salidas del portero, si están cableadas. Deslizar
                   abre la de residentes, que es la de siempre; estas dos piden
                   confirmación de un toque porque no son la puerta de uno. -->
              <div v-if="otrasSalidas.length" class="hero__relays">
                <button
                  v-for="s in otrasSalidas"
                  :key="s.id"
                  class="hero__relay"
                  :disabled="doorCooldown > 0 || abriendo === s.id"
                  @click="abrirSalida(s.id)"
                >
                  <span class="material-symbols-outlined">{{ s.icono }}</span>
                  {{ abriendo === s.id ? 'Abriendo…' : s.etiqueta }}
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- ── Avisos de la administración ──────────── -->
        <!-- Solo aparece si hay algo sin leer: una sección vacía permanente
             se vuelve ruido y la gente deja de mirarla. -->
        <section v-if="latestAnnouncement" class="home__section">
          <div class="t-section">
            <span class="t-section__title">Avisos</span>
            <button class="t-section__action" @click="router.push('/avisos')">Ver todos</button>
          </div>
          <button class="t-card annc" @click="router.push('/avisos')">
            <span class="annc__icon" :class="{ 'annc__icon--urgent': latestAnnouncement.priority === 'urgent' }">
              <span class="material-symbols-outlined">
                {{ latestAnnouncement.priority === 'urgent' ? 'priority_high' : 'campaign' }}
              </span>
            </span>
            <span class="annc__text">
              <span class="annc__title">{{ latestAnnouncement.title }}</span>
              <span class="annc__body">{{ latestAnnouncement.body }}</span>
            </span>
            <span v-if="unreadAnnouncements > 1" class="annc__badge">+{{ unreadAnnouncements - 1 }}</span>
            <span class="material-symbols-outlined annc__chev">chevron_right</span>
          </button>
        </section>

        <!-- ── Acceso rápido ────────────────────────── -->
        <section class="home__section">
          <div class="t-section"><span class="t-section__title">Acceso rápido</span></div>
          <div class="t-grid">
            <button
              v-for="a in quickActions"
              :key="a.id"
              class="qcard"
              @click="a.run()"
            >
              <span class="qcard__icon" :class="{ 'qcard__icon--primary': a.primary }">
                <span class="material-symbols-outlined">{{ a.icon }}</span>
              </span>
              <span class="qcard__text">
                <span class="qcard__label">{{ a.label }}</span>
                <span class="qcard__caption">{{ a.caption }}</span>
              </span>
            </button>
          </div>
        </section>

        <!-- ── Mi hogar y visitas ───────────────────── -->
        <!-- Lado a lado en cuanto hay ancho: apiladas, en tablet quedaban dos
             barras larguísimas con tres nombres dentro. -->
        <div class="t-cols">
        <section class="home__section">
          <div class="t-section">
            <span class="t-section__title">Mi hogar</span>
            <button class="t-section__action" @click="router.push('/perfil/mi-hogar')">Ver</button>
          </div>
          <div class="t-card home__list">
            <div v-for="m in homeMembers" :key="m.id" class="hrow">
              <div class="hrow__avatar">{{ initials(m.name) }}</div>
              <div class="hrow__info">
                <div class="hrow__name">{{ m.name }}</div>
                <div class="hrow__role">{{ roleLabel(m.role) }}</div>
              </div>
              <span v-if="m.role === 'owner'" class="material-symbols-outlined hrow__star">star</span>
            </div>
            <!-- Invitar a un familiar es sumarlo al HOGAR, no darle un pase de
                 visita: son flujos distintos y este enlace apuntaba al otro. -->
            <button class="hrow hrow--add" @click="router.push('/perfil/mi-hogar')">
              <div class="hrow__avatar hrow__avatar--dash">
                <span class="material-symbols-outlined">add</span>
              </div>
              <span class="hrow__addlabel">Invitar a un familiar</span>
            </button>
          </div>
        </section>

        <!-- ── Visitas activas ──────────────────────── -->
        <section class="home__section">
          <div class="t-section">
            <span class="t-section__title">
              Visitas activas
              <span v-if="activeVisits.length" class="t-section__count">{{ activeVisits.length }}</span>
            </span>
            <button class="t-section__action" @click="router.push('/invitaciones')">Ver todas</button>
          </div>
          <div v-if="activeVisits.length" class="t-card home__list">
            <NuxtLink
              v-for="v in activeVisits"
              :key="v.id"
              to="/invitaciones"
              class="vrow"
            >
              <div class="vrow__icon">
                <span class="material-symbols-outlined">{{ v.type === 'qr' ? 'qr_code_2' : 'dialpad' }}</span>
              </div>
              <div class="vrow__info">
                <div class="vrow__name">{{ v.visitor_name }}</div>
                <div class="vrow__until">Válido hasta {{ shortUntil(v.valid_until) }}</div>
              </div>
              <span class="t-chip t-chip--success"><span class="t-chip__dot" /> Activa</span>
            </NuxtLink>
          </div>
          <div v-else class="t-card home__empty">
            <span class="material-symbols-outlined">how_to_reg</span>
            <span>No tienes visitas activas</span>
            <button class="home__emptybtn" @click="router.push('/accesos/invitar-visitante')">Registrar visita</button>
          </div>
        </section>
        </div>
      </template>
    </main>

    <!-- Elegir qué portero se ve en el inicio. Solo se llega aquí cuando hay
         más de uno; con uno solo el botón que la abre ni se dibuja. -->
    <div v-if="selectorAbierto" class="psel" @click.self="selectorAbierto = false">
      <div class="psel__sheet" role="dialog" aria-label="Elegir portero">
        <div class="psel__title">Tu portero en el inicio</div>
        <div class="psel__sub">Puedes cambiarlo cuando quieras.</div>
        <button
          v-for="d in intercomDevices"
          :key="d.id"
          class="psel__item"
          :class="{ 'psel__item--on': d.id === mainDoor?.id }"
          @click="elegirPortero(d.id)"
        >
          <span class="material-symbols-outlined">sensor_door</span>
          <span class="psel__itemtext">
            <span class="psel__name">{{ d.name }}</span>
            <span v-if="d.location" class="psel__loc">{{ d.location }}</span>
          </span>
          <span v-if="d.id === mainDoor?.id" class="material-symbols-outlined psel__check">check</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'resident', middleware: 'auth' })

const authStore = useAuthStore()
const api = useApi()
const config = useRuntimeConfig()   // para armar la URL del video del portero
const router = useRouter()
const toast = useToast()

const userName = computed(() => authStore.user?.name || '')
const communityName = ref('Mi residencia')
const unitLabel = computed(() => {
  const u = authStore.currentUnit
  if (!u) return 'Sin unidad'
  return u.building ? `${u.building} · Depto ${u.unit_number}` : `Depto ${u.unit_number}`
})

const intercomDevices = ref<any[]>([])

// El portero del inicio: el que la persona eligió y, si no eligió ninguno, el
// primero que devuelva el servidor. Antes era siempre el primero, así que al
// dar de alta otro portero a alguien le podía cambiar el del inicio sin haber
// tocado nada.
const mainDoor = computed(() => {
  const preferido = preferidoLocal.value || authStore.currentMembership?.preferred_device_id
  return intercomDevices.value.find((d: any) => d.id === preferido)
    ?? intercomDevices.value[0]
    ?? null
})

const invitations = ref<any[]>([])
const homeMembers = ref<any[]>([])
const accessLogs = ref<any[]>([])

function effectiveStatus(inv: any): string {
  if (inv.status === 'active' && inv.valid_until && new Date(inv.valid_until) < new Date()) return 'expired'
  return inv.status
}
const activeVisits = computed(() => invitations.value.filter((i) => effectiveStatus(i) === 'active').slice(0, 4))

const lastAccess = computed(() => {
  const granted = accessLogs.value.find((l) => l.access_granted)
  if (!granted) return ''
  return new Date(granted.timestamp).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
})

const quickActions = [
  { id: 'qr', icon: 'qr_code_2', label: 'Mi QR', caption: 'Acceso personal', primary: true, run: () => router.push('/accesos/mi-qr') },
  { id: 'visita', icon: 'person_add', label: 'Registrar', caption: 'Nueva visita', primary: false, run: () => router.push('/accesos/invitar-visitante') },
  { id: 'pin', icon: 'dialpad', label: 'Código', caption: 'Mi PIN', primary: false, run: () => router.push('/accesos?codigo=1') },
  { id: 'hist', icon: 'history', label: 'Historial', caption: 'Mis accesos', primary: false, run: () => router.push('/accesos/historial') },
]

function roleLabel(r: string) {
  return { owner: 'Propietario', resident: 'Residente', family: 'Familiar', tenant: 'Inquilino' }[r] ?? 'Residente'
}
function shortUntil(dt: string) {
  if (!dt) return '—'
  const d = new Date(dt)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`
}

// ── Abrir puerta principal (lógica real, cooldown 429) ──
const doorCooldown = ref(0)
let cooldownTimer: ReturnType<typeof setInterval> | null = null

function startDoorCooldown(seconds: number) {
  doorCooldown.value = seconds
  cooldownTimer = setInterval(() => {
    doorCooldown.value--
    if (doorCooldown.value <= 0 && cooldownTimer) { clearInterval(cooldownTimer); cooldownTimer = null }
  }, 1000)
}

const doorLabel = computed(() => {
  if (!mainDoor.value) return 'Sin portero conectado'
  if (doorCooldown.value > 0) return `Espera ${doorCooldown.value}s`
  return 'Desliza para abrir'
})

// Las tres salidas del portero, con el nombre de para qué sirven. La de
// residentes ya la cubre el control de deslizar, así que aquí van las otras.
const SALIDAS: Record<string, { etiqueta: string; icono: string }> = {
  visitas: { etiqueta: 'Abrir a visita', icono: 'person_add' },
  salida:  { etiqueta: 'Abrir salida',   icono: 'logout' },
}

const otrasSalidas = computed(() => {
  const reles: string[] = mainDoor.value?.reles || []
  return reles
    .filter((r) => r !== 'residentes' && SALIDAS[r])
    .map((r) => ({ id: r, ...SALIDAS[r] }))
})

const abriendo = ref('')

// La cámara del portero en el inicio. Es el mismo stream que usa la pantalla
// de Cámaras; si el portero no la sirve, `@error` lo marca y se muestra el
// aviso en vez de un recuadro roto.
const camaraFallo = ref(false)
// En segundo plano no se pide video, y se reconecta antes de que el API
// cierre el stream (ver useVideoEnVivo). La URL cambia con `c` y
// AppVideoEnVivo la carga detrás del cuadro actual, sin parpadeo.
const {
  activo: videoActivo, ciclo: videoCiclo, reintentando: videoReintentando,
  alFallar: videoAlFallar, reiniciarFallas,
} = useVideoEnVivo()
function reintentarCamara() {
  reiniciarFallas()
  camaraFallo.value = false
  videoCiclo.value++
}
const camaraPorteroUrl = computed(() => {
  if (camaraFallo.value || !videoActivo.value) return ''
  const d = mainDoor.value
  const communityId = authStore.currentMembership?.community_id
  if (!d || !communityId) return ''
  if (!['akuvox_api', 'hikvision_api'].includes(d.integration_type)) return ''
  // La peatonal (A02) no tiene cámara: pedirle video solo gasta un túnel.
  if (d.type !== 'intercom') return ''
  return `${config.public.apiBase}/api/v1/communities/${communityId}/devices/${d.id}/live?token=${authStore.token}&c=${videoCiclo.value}`
})

async function openMainDoor(salida = 'residentes') {
  if (doorCooldown.value > 0) return
  const communityId = authStore.currentMembership?.community_id
  if (!communityId) return

  // Sin portero dado de alta no hay nada que abrir. Antes esta rama escribía un
  // access_log con access_granted:true y mostraba "Puerta abierta": el usuario
  // se quedaba frente a un portón cerrado leyendo que se había abierto, y el
  // historial —que es la evidencia de quién entró— registraba una apertura que
  // nunca ocurrió.
  const device = mainDoor.value
  if (!device) {
    toast.error('Tu comunidad todavía no tiene un portero conectado')
    return
  }

  abriendo.value = salida
  try {
    await api.post(`/api/v1/communities/${communityId}/devices/${device.id}/open-door`, { relay: salida })
    toast.success(salida === 'visitas' ? 'Abriste a tu visita' : 'Puerta abierta')
    refreshLogs(communityId)
  } catch (e: any) {
    if (e?.status === 429 && e?.retry_after) {
      startDoorCooldown(e.retry_after)
      toast.error(`Espera ${e.retry_after}s antes de abrir de nuevo`)
    } else {
      toast.error('No se pudo abrir la puerta')
    }
    throw e // propaga para que el slider se resetee (no muestre "Abierto")
  } finally {
    abriendo.value = ''
  }
}

// Los botones de las otras salidas no son el slider: si algo falla ya se avisó
// con un toast, y dejar que el error siga subiendo solo ensucia la consola.
async function abrirSalida(salida: string) {
  try { await openMainDoor(salida) } catch { /* ya avisado */ }
}

// ── Elegir portero ────────────────────────────────────────────────
// Solo tiene sentido cuando hay más de uno. La preferencia se guarda por
// comunidad, no por usuario: quien tiene casa en dos fraccionamientos elige
// en cada uno.
const selectorAbierto = ref(false)
const preferidoLocal = ref<string | null>(null)

function abrirSelectorPortero() { selectorAbierto.value = true }

async function elegirPortero(deviceId: string) {
  const communityId = authStore.currentMembership?.community_id
  selectorAbierto.value = false
  if (!communityId) return

  const anterior = preferidoLocal.value
  preferidoLocal.value = deviceId          // se ve el cambio de inmediato
  camaraFallo.value = false                // otro portero, otra cámara
  try {
    await api.patch(`/api/v1/me/communities/${communityId}/preferred-device`, { device_id: deviceId })
  } catch {
    preferidoLocal.value = anterior        // no se guardó: no fingir que sí
    toast.error('No se pudo guardar tu portero')
  }
}

// Avisos: solo se muestra el más reciente sin leer, para no convertir el
// home en un tablero de anuncios.
const announcements = ref<any[]>([])
const unreadAnnouncements = computed(() => announcements.value.filter((a: any) => !a.read).length)
const latestAnnouncement = computed(() =>
  announcements.value.find((a: any) => !a.read) || null
)

async function refreshLogs(communityId: string) {
  try {
    const res = await api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/access_logs?limit=10`)
    accessLogs.value = res.data
  } catch { /* ignore */ }
}

onMounted(async () => {
  const m = authStore.currentMembership
  if (!m) return
  const communityId = m.community_id
  try {
    const [devicesRes, invRes, logsRes, anncRes] = await Promise.all([
      api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/devices`),
      api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/invitations`).catch(() => ({ data: [] })),
      api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/access_logs?limit=10`).catch(() => ({ data: [] })),
      // Si el módulo de avisos está apagado responde 403: no debe tumbar el home.
      api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/announcements?per=10`).catch(() => ({ data: [] })),
    ])
    announcements.value = anncRes.data
    intercomDevices.value = devicesRes.data.filter((d: any) =>
      ['intercom', 'door_opener'].includes(d.type) && ['akuvox_api', 'hikvision_api'].includes(d.integration_type),
    )
    invitations.value = invRes.data
    accessLogs.value = logsRes.data
  } catch { /* empty */ }

  // Mi hogar: miembros de la unidad
  try {
    // Mapeo compartido con el perfil — ver useUnitMembers. Estaba duplicado
    // y el mismo bug de nombres apareció en las dos pantallas.
    const res = await api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/units/${m.unit_id}/members`)
    homeMembers.value = (res.data || []).map(normalizeUnitMember)
  } catch {
    // Respaldo: al menos el usuario actual
    homeMembers.value = [normalizeUnitMember({ id: 'me', user_name: authStore.user?.name || 'Yo', role: m.role })]
  }
})

onUnmounted(() => { if (cooldownTimer) clearInterval(cooldownTimer) })
</script>

<style scoped lang="scss">
/* Tarjeta de aviso en el home */
.annc { display: flex; align-items: center; gap: 11px; padding: 13px; width: 100%; text-align: left; border: none; cursor: pointer; }
.annc__icon {
  width: 36px; height: 36px; border-radius: 11px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  background: var(--c-chip); color: var(--c-text-sec);
  .material-symbols-outlined { font-size: 20px; }
  &.annc__icon--urgent { background: rgba(217,83,79,0.14); color: #d9534f; }
}
.annc__text { flex: 1; min-width: 0; display: block; }
.annc__title { display: block; font-size: 14.5px; font-weight: 700; color: var(--c-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.annc__body { display: block; font-size: 12.5px; color: var(--c-text-sec); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.annc__badge { flex-shrink: 0; background: var(--accent); color: #fff; font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 999px; }
.annc__chev { color: var(--c-text-ter); font-size: 20px; flex-shrink: 0; }

.home { display: flex; flex-direction: column; }

/* ── Hero ── */
.home__hero-wrap { padding: var(--app-pad) var(--app-pad) 0; }
.hero {
  position: relative; border-radius: 17px; overflow: hidden; padding: 20px;
  background: linear-gradient(152deg, #1a1e2a 0%, #0c0e15 58%, #090a0f 100%);
  box-shadow: 0 12px 32px rgba(19, 23, 37, 0.28);
}
.hero__glow {
  position: absolute; top: -60px; right: -40px; width: 220px; height: 220px; border-radius: 999px;
  background: radial-gradient(circle, color-mix(in srgb, var(--accent) 33%, transparent), transparent 68%);
  filter: blur(8px);
}
.hero__texture {
  position: absolute; inset: 0; opacity: 0.5;
  background-image: radial-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px);
  background-size: 14px 14px;
}
.hero__body { position: relative; }
.hero__top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.hero__eyebrow { font-size: 11px; font-weight: 700; letter-spacing: 1.4px; color: var(--accent); text-transform: uppercase; }
.hero__live { background: rgba(52, 211, 153, 0.16) !important; color: #34d399 !important; .t-chip__dot { background: #34d399; box-shadow: 0 0 7px #34d399; } }
.hero__name { font-size: 23px; font-weight: 800; color: #fff; letter-spacing: -0.5px; line-height: 1.15; }
.hero__unit {
  display: flex; align-items: center; gap: 7px; margin-top: 7px;
  font-size: 13.5px; color: rgba(255, 255, 255, 0.6); font-weight: 500;
  .material-symbols-outlined { font-size: 16px; color: rgba(255, 255, 255, 0.5); }
}
.hero__divider { height: 1px; background: rgba(255, 255, 255, 0.1); margin: 18px 0 14px; }
.hero__doorrow { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.hero__doorname { display: flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, 0.8); }
.hero__doorico { font-size: 16px; color: var(--accent); }
.hero__dot { width: 6px; height: 6px; border-radius: 999px; background: #34d399; box-shadow: 0 0 6px #34d399; }
.hero__online { font-size: 11.5px; font-weight: 600; color: #34d399; }
.hero__last {
  display: flex; align-items: center; gap: 5px; font-size: 11.5px; color: rgba(255, 255, 255, 0.4);
  .material-symbols-outlined { font-size: 12px; }
}

/* Cambiar de portero: discreto, porque no es la acción principal. */
.hero__switch {
  display: flex; align-items: center; gap: 4px;
  border: 0; background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.72);
  font-size: 11.5px; font-weight: 600;
  padding: 4px 9px; border-radius: 999px; cursor: pointer;
  .material-symbols-outlined { font-size: 14px; }
  &:hover { background: rgba(255, 255, 255, 0.14); }
}

/* ── Cámara del portero en el inicio ── */
.hero__cam {
  position: relative; margin: 0 0 12px;
  border-radius: 9px; overflow: hidden;
  background: #000; aspect-ratio: 16 / 9;
}
.hero__camimg { width: 100%; height: 100%; object-fit: cover; display: block; }
.hero__camlive {
  position: absolute; top: 8px; left: 8px;
  display: flex; align-items: center; gap: 5px;
  background: rgba(0, 0, 0, 0.55); backdrop-filter: blur(4px);
  color: #fff; font-size: 10.5px; font-weight: 700; letter-spacing: .04em;
  padding: 3px 8px; border-radius: 999px; text-transform: uppercase;
}
.hero__camdot {
  width: 6px; height: 6px; border-radius: 999px; background: #f87171;
  animation: heroCamPulse 2s ease-in-out infinite;
}
@keyframes heroCamPulse { 50% { opacity: .35; } }
@media (prefers-reduced-motion: reduce) { .hero__camdot { animation: none; } }
// Mientras se reintenta, el aviso ocupa el recuadro del video.
.hero__cam .hero__camoff { position: absolute; inset: 0; margin: 0; border: 0; border-radius: 0; }
.hero__camretry {
  margin-left: 4px; padding: 4px 10px; border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.2); background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.8); font-size: 12px; font-weight: 600; cursor: pointer;
}
.spin { display: inline-block; animation: heroSpin 0.8s linear infinite; }
@keyframes heroSpin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .spin { animation: none; } }

.hero__camoff {
  display: flex; align-items: center; justify-content: center; gap: 7px;
  margin-bottom: 12px; padding: 18px;
  border-radius: 9px; border: 1px dashed rgba(255, 255, 255, 0.16);
  color: rgba(255, 255, 255, 0.45); font-size: 12.5px;
  .material-symbols-outlined { font-size: 18px; }
}

/* ── Las otras salidas del portero ── */
.hero__relays { display: flex; gap: 8px; margin-top: 10px; }
.hero__relay {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.9);
  font-size: 12.5px; font-weight: 600;
  padding: 10px 8px; border-radius: 11px; cursor: pointer;
  .material-symbols-outlined { font-size: 16px; }
  &:hover:not(:disabled) { background: rgba(255, 255, 255, 0.12); }
  &:disabled { opacity: .45; cursor: default; }
}

/* ── Hoja para elegir portero ── */
/* Misma capa que .modal-overlay (500). Con 80 quedaba DEBAJO de la barra de
   navegación (200), que tapaba la tercera opción: en un fraccionamiento hay tres porteros
   y solo se veían dos, sin forma de llegar al último (2026-10-14). */
.psel {
  position: fixed; inset: 0; z-index: 500;
  background: rgba(0, 0, 0, 0.45);
  display: flex; align-items: flex-end; justify-content: center;
}
.psel__sheet {
  width: 100%; max-width: var(--app-w);
  background: var(--c-surface);
  border-radius: 13px 13px 0 0;
  padding: 20px var(--app-pad) calc(20px + env(safe-area-inset-bottom));
  display: flex; flex-direction: column; gap: 4px;
  /* Con muchos porteros la lista no cabe: se desplaza dentro de la hoja. */
  max-height: 85dvh; overflow-y: auto; overscroll-behavior: contain;
}
.psel__title { font-size: 16px; font-weight: 650; color: var(--c-text); }
.psel__sub { font-size: 12.5px; color: var(--c-text-sec); margin-bottom: 10px; }
.psel__item {
  display: flex; align-items: center; gap: 11px; text-align: left;
  border: 1px solid var(--c-border); background: var(--c-surface);
  border-radius: 9px; padding: 12px 13px; cursor: pointer;
  color: var(--c-text);
  .material-symbols-outlined { font-size: 19px; color: var(--c-text-ter); }
  & + .psel__item { margin-top: 8px; }
}
.psel__item--on { border-color: var(--accent); }
.psel__itemtext { flex: 1; display: flex; flex-direction: column; }
.psel__name { font-size: 14px; font-weight: 600; }
.psel__loc { font-size: 12px; color: var(--c-text-sec); }
.psel__check { color: var(--accent) !important; }

/* ── Sections ── */
.home__section { padding: 22px var(--app-pad) 0; &:last-child { padding-bottom: 8px; } }

/* ── Quick grid ── */
/* La rejilla es el primitivo .t-grid: 2 columnas en móvil, 4 cuando hay ancho. */
.qcard {
  display: flex; align-items: center; gap: 12px; padding: 14px; cursor: pointer; text-align: left;
  background: var(--c-surface); border-radius: 12px; border: 1px solid var(--c-border); box-shadow: var(--c-shadow);
  &:active { transform: scale(0.98); }

  /* Con cuatro columnas la tarjeta se angosta y "Acceso personal" partía en
     dos renglones contra el icono. Apilada tiene todo el ancho para el texto. */
  @media (min-width: 768px) {
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
    padding: 18px;
  }
}
.qcard__icon {
  width: 42px; height: 42px; border-radius: 9px; flex-shrink: 0; background: var(--c-chip);
  display: flex; align-items: center; justify-content: center;
  .material-symbols-outlined { font-size: 21px; color: var(--c-text); }
  &--primary {
    background: var(--accent); box-shadow: 0 3px 10px color-mix(in srgb, var(--accent) 27%, transparent);
    .material-symbols-outlined { color: #fff; }
  }
}
.qcard__text { min-width: 0; }
.qcard__label { display: block; font-size: 14px; font-weight: 700; color: var(--c-text); letter-spacing: -0.2px; }
.qcard__caption { display: block; font-size: 11.5px; color: var(--c-text-sec); font-weight: 500; }

/* ── List card (mi hogar / visitas) ── */
.home__list { padding: 4px 14px; }
.hrow {
  display: flex; align-items: center; gap: 12px; padding: 12px 2px; width: 100%;
  background: none; border: none; cursor: default; text-align: left;
  & + .hrow { border-top: 1px solid var(--c-border); }
  &--add { cursor: pointer; border-top: 1px solid var(--c-border); }
}
.hrow__avatar {
  width: 40px; height: 40px; border-radius: 999px; flex-shrink: 0; background: var(--c-chip);
  display: flex; align-items: center; justify-content: center; color: var(--c-text-sec); font-weight: 700; font-size: 14px;
  &--dash { background: none; border: 1.5px dashed var(--c-border-2); .material-symbols-outlined { font-size: 20px; color: var(--accent); } }
}
.hrow__info { flex: 1; min-width: 0; }
.hrow__name { font-size: 14.5px; font-weight: 600; color: var(--c-text); }
.hrow__role { font-size: 12.5px; color: var(--c-text-sec); }
.hrow__star { color: var(--accent); font-size: 20px; font-variation-settings: 'FILL' 1; }
.hrow__addlabel { font-size: 14px; font-weight: 600; color: var(--accent); }

/* ── Visita rows ── */
.vrow {
  display: flex; align-items: center; gap: 12px; padding: 12px 2px; text-decoration: none;
  & + .vrow { border-top: 1px solid var(--c-border); }
}
.vrow__icon {
  width: 38px; height: 38px; border-radius: 11px; flex-shrink: 0; background: var(--c-success-bg);
  display: flex; align-items: center; justify-content: center;
  .material-symbols-outlined { font-size: 18px; color: var(--c-success); }
}
.vrow__info { flex: 1; min-width: 0; }
.vrow__name { font-size: 14.5px; font-weight: 600; color: var(--c-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vrow__until { font-size: 12px; color: var(--c-text-sec); }

/* ── Empty ── */
.home__empty {
  display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 24px 16px; text-align: center;
  .material-symbols-outlined { font-size: 32px; color: var(--c-text-ter); }
  font-size: 13px; color: var(--c-text-sec);
}
.home__emptybtn {
  margin-top: 4px; padding: 8px 16px; border-radius: 999px; border: none; cursor: pointer;
  background: var(--accent); color: #fff; font-size: 13px; font-weight: 700;
}
</style>
