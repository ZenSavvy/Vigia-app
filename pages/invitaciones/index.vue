<template>
  <div>
    <AppTopHeader title="Visitas" :subtitle="unitLabel" :notif="activeCount" />

    <main class="visitas">
      <AppNoUnitState v-if="!authStore.currentMembership" />

      <template v-else>
        <!-- Buscador + filtros (sticky) -->
        <div class="visitas__controls">
          <div class="vsearch">
            <span class="material-symbols-outlined">search</span>
            <input v-model="query" placeholder="Buscar por nombre o motivo">
            <button v-if="query" class="vsearch__clear" @click="query = ''">
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>
          <div class="vfilters">
            <button
              v-for="tb in tabs"
              :key="tb.key"
              :class="['vfilter', activeTab === tb.key ? 'vfilter--on' : '']"
              @click="activeTab = tb.key"
            >
              {{ tb.label }}
              <span class="vfilter__count">{{ tb.count }}</span>
            </button>
          </div>
        </div>

        <div class="visitas__body">
          <div v-if="loading" class="visitas__loading">
            <span class="material-symbols-outlined spin">progress_activity</span>
          </div>

          <div v-else-if="shown.length === 0" class="visitas__empty">
            <div class="visitas__emptyicon"><span class="material-symbols-outlined">how_to_reg</span></div>
            <div class="visitas__emptytitle">Sin visitas aquí</div>
            <div class="visitas__emptysub">{{ query ? 'Prueba con otro nombre' : 'Crea un pase con el botón +' }}</div>
          </div>

          <div v-else class="vlist">
            <div
              v-for="v in shown"
              :key="v.id"
              class="vcard"
              @click="openDetail(v)"
            >
              <div class="vcard__bar" :class="`vcard__bar--${statusKey(v)}`" />
              <div class="vcard__avatar" :class="`vcard__avatar--${statusKey(v)}`">{{ initials(v.visitor_name) }}</div>
              <div class="vcard__body">
                <div class="vcard__top">
                  <span class="vcard__name">{{ v.visitor_name }}</span>
                  <span class="vcard__status" :class="`vcard__status--${statusKey(v)}`">{{ statusLabel(statusKey(v)) }}</span>
                </div>
                <div v-if="v.reason" class="vcard__motivo">{{ v.reason }}</div>
                <div class="vcard__when">
                  <span class="material-symbols-outlined">schedule</span>
                  {{ formatRange(v.valid_from, v.valid_until) }}
                </div>
                <div class="vcard__meta">
                  <span class="vcard__chip">
                    <span class="material-symbols-outlined">{{ v.type === 'qr' ? 'qr_code_2' : 'dialpad' }}</span>
                    {{ v.type === 'qr' ? 'QR' : 'Numérico' }}
                  </span>
                  <span class="vcard__chip">{{ v.uses }}/{{ v.max_uses }} usos</span>
                  <div class="vcard__spacer" />
                  <button class="vcard__menu" @click.stop="openMenu(v)">
                    <span class="material-symbols-outlined">tune</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- FAB -->
        <NuxtLink to="/accesos/invitar-visitante" class="vfab">
          <span class="material-symbols-outlined">add</span>
        </NuxtLink>
      </template>
    </main>

    <!-- ── Action sheet ──────────────────────────────── -->
    <Teleport to="body">
      <Transition name="sheet">
        <div v-if="menu" class="sheet-overlay" @click.self="menu = null">
          <div class="asheet">
            <div class="asheet__handle" />
            <div class="asheet__head">
              <div class="vcard__avatar" :class="`vcard__avatar--${statusKey(menu)}`">{{ initials(menu.visitor_name) }}</div>
              <div>
                <div class="asheet__name">{{ menu.visitor_name }}</div>
                <div class="asheet__motivo">{{ menu.reason || 'Visita' }}</div>
              </div>
            </div>
            <div class="asheet__rows">
              <button class="asheet__row" @click="doAction('detail', menu)">
                <span class="material-symbols-outlined">fullscreen</span> Ver detalle
              </button>
              <button v-if="menu.code" class="asheet__row" @click="doAction('copy', menu)">
                <span class="material-symbols-outlined">content_copy</span> Copiar código
              </button>
              <button v-if="menu.code" class="asheet__row" @click="doAction('resend', menu)">
                <span class="material-symbols-outlined">ios_share</span> Reenviar pase
              </button>
              <button v-if="menu.status === 'active'" class="asheet__row asheet__row--danger" @click="doAction('revoke', menu)">
                <span class="material-symbols-outlined">block</span> Revocar invitación
              </button>
            </div>
            <button class="asheet__cancel" @click="menu = null">Cancelar</button>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ── Detail sheet ──────────────────────────────── -->
    <Teleport to="body">
      <Transition name="sheet">
        <div v-if="selected" class="sheet-overlay" @click.self="selected = null">
          <div class="dsheet">
            <div class="asheet__handle" />
            <div class="dsheet__head">
              <div class="vcard__avatar vcard__avatar--lg" :class="`vcard__avatar--${statusKey(selected)}`">{{ initials(selected.visitor_name) }}</div>
              <div class="dsheet__headinfo">
                <div class="dsheet__name">{{ selected.visitor_name }}</div>
                <div class="dsheet__motivo">{{ selected.reason || 'Visita' }}</div>
              </div>
              <span class="vcard__status" :class="`vcard__status--${statusKey(selected)}`">{{ statusLabel(statusKey(selected)) }}</span>
            </div>

            <div class="dsheet__rows">
              <div class="dsheet__row"><span>Vigencia</span><span>{{ formatRange(selected.valid_from, selected.valid_until) }}</span></div>
              <div class="dsheet__row"><span>Usos</span><span>{{ selected.uses }} de {{ selected.max_uses }} permitidos</span></div>
              <div class="dsheet__row"><span>Tipo de código</span><span>{{ selected.type === 'qr' ? 'Código QR' : 'Código numérico' }}</span></div>
            </div>

            <div class="dsheet__code">
              <div v-if="selectedQrBlobSrc" class="dsheet__qr">
                <img :src="selectedQrBlobSrc" alt="QR del pase">
              </div>
              <div v-else-if="selected.code" class="dsheet__digits">
                <span v-for="(d, i) in selected.code.split('')" :key="i" class="dsheet__digit">{{ d }}</span>
              </div>
              <div class="dsheet__codenote">{{ statusKey(selected) === 'active' ? 'Compártelo para que pueda ingresar' : 'Este pase ya no es válido' }}</div>
            </div>

            <div v-if="selected.code" class="dsheet__actions">
              <button class="dsheet__copy" @click="copyCode(selected.code)">
                <span class="material-symbols-outlined">{{ copied ? 'check' : 'content_copy' }}</span> {{ copied ? 'Copiado' : 'Copiar' }}
              </button>
              <button class="dsheet__share" @click="shareCode(selected)">
                <span class="material-symbols-outlined">ios_share</span> Compartir
              </button>
            </div>
            <button v-if="selected.status === 'active'" class="dsheet__revoke" :disabled="revoking === selected.id" @click="handleRevoke(selected)">
              <span class="material-symbols-outlined">{{ revoking === selected.id ? 'sync' : 'block' }}</span>
              {{ revoking === selected.id ? 'Revocando…' : 'Revocar invitación' }}
            </button>
            <button class="asheet__cancel" @click="selected = null">Cerrar</button>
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
const toast = useToast()

const unitLabel = computed(() => {
  const u = authStore.currentUnit
  if (!u) return ''
  return u.building ? `${u.building} · Depto ${u.unit_number}` : `Depto ${u.unit_number}`
})

const invitations = ref<any[]>([])
const loading = ref(true)
const activeTab = ref('all')
const query = ref('')
const revoking = ref<string | null>(null)
const selected = ref<any>(null)
const menu = ref<any>(null)
const copied = ref(false)

const selectedQrUrl = computed<string>(() => selected.value?.qr_image_url || '')
const { src: selectedQrBlobSrc } = useAuthImage(selectedQrUrl)

function effectiveStatus(inv: any): string {
  if (inv.status === 'active' && inv.valid_until && new Date(inv.valid_until) < new Date()) return 'expired'
  return inv.status
}
const statusKey = (inv: any) => effectiveStatus(inv)

const tabs = computed(() => [
  { key: 'all', label: 'Todas', count: invitations.value.length },
  { key: 'active', label: 'Activas', count: invitations.value.filter((i) => effectiveStatus(i) === 'active').length },
  { key: 'expired', label: 'Expiradas', count: invitations.value.filter((i) => effectiveStatus(i) === 'expired').length },
  { key: 'consumed', label: 'Usadas', count: invitations.value.filter((i) => effectiveStatus(i) === 'consumed').length },
  { key: 'revoked', label: 'Revocadas', count: invitations.value.filter((i) => effectiveStatus(i) === 'revoked').length },
])
const activeCount = computed(() => invitations.value.filter((i) => effectiveStatus(i) === 'active').length)

const shown = computed(() => {
  const q = query.value.toLowerCase()
  return invitations.value.filter((v) => {
    const matchTab = activeTab.value === 'all' || effectiveStatus(v) === activeTab.value
    const matchQ = !q || (v.visitor_name || '').toLowerCase().includes(q) || (v.reason || '').toLowerCase().includes(q)
    return matchTab && matchQ
  })
})

const pad = (n: number) => String(n).padStart(2, '0')
function formatRange(from: string, until: string) {
  const f = new Date(from); const u = new Date(until)
  const sameDay = f.toDateString() === u.toDateString()
  if (sameDay) return `${pad(f.getDate())}/${pad(f.getMonth() + 1)} ${pad(f.getHours())}:${pad(f.getMinutes())} → ${pad(u.getHours())}:${pad(u.getMinutes())}`
  return `${pad(f.getDate())}/${pad(f.getMonth() + 1)} → ${pad(u.getDate())}/${pad(u.getMonth() + 1)}`
}
function statusLabel(s: string) {
  return { active: 'Activa', expired: 'Expirada', revoked: 'Revocada', consumed: 'Usada' }[s] ?? s
}

function openDetail(inv: any) { selected.value = inv }
function openMenu(inv: any) { menu.value = inv }

async function copyCode(code: string) {
  await navigator.clipboard.writeText(code)
  copied.value = true
  toast.success('Código copiado')
  setTimeout(() => { copied.value = false }, 2000)
}
async function shareCode(inv: any) {
  const text = `Acceso para ${inv.visitor_name}:\nCódigo: ${inv.code}`
  try {
    if (navigator.share) await navigator.share({ title: `Acceso para ${inv.visitor_name}`, text })
    else await copyCode(inv.code)
  } catch { /* cancelado */ }
}

async function doAction(id: string, v: any) {
  menu.value = null
  if (id === 'detail') { selected.value = v; return }
  if (id === 'copy') { await copyCode(v.code); return }
  if (id === 'resend') { await shareCode(v); return }
  if (id === 'revoke') { await handleRevoke(v); return }
}

async function handleRevoke(inv: any) {
  const communityId = authStore.currentMembership?.community_id
  if (!communityId) return
  revoking.value = inv.id
  try {
    await api.post(`/api/v1/communities/${communityId}/invitations/${inv.id}/revoke`, {})
    const idx = invitations.value.findIndex((i) => i.id === inv.id)
    if (idx >= 0) invitations.value[idx] = { ...invitations.value[idx], status: 'revoked' }
    if (selected.value?.id === inv.id) selected.value = { ...selected.value, status: 'revoked' }
    toast.success('Invitación revocada')
  } catch {
    toast.error('Error al revocar')
  } finally {
    revoking.value = null
  }
}

onMounted(async () => {
  const communityId = authStore.currentMembership?.community_id
  if (!communityId) { loading.value = false; return }
  try {
    const res = await api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/invitations`)
    invitations.value = res.data
  } catch { /* empty */ }
  finally { loading.value = false }
})
</script>

<style scoped lang="scss">
.visitas { display: flex; flex-direction: column; }

/* controls */
.visitas__controls { padding: 12px 16px 10px; background: var(--app-bg); border-bottom: 1px solid var(--c-border); position: sticky; top: calc(env(safe-area-inset-top) + 62px); z-index: 20; }
.vsearch {
  display: flex; align-items: center; gap: 10px; padding: 11px 14px; border-radius: 10px;
  background: var(--c-surface); border: 1px solid var(--c-border); margin-bottom: 11px;
  > .material-symbols-outlined { font-size: 18px; color: var(--c-text-sec); }
  input { flex: 1; border: none; outline: none; background: transparent; color: var(--c-text); font-size: 15px; font-weight: 500; font-family: inherit; &::placeholder { color: var(--c-text-ter); } }
}
.vsearch__clear { border: none; background: var(--c-chip); width: 24px; height: 24px; border-radius: 999px; display: flex; align-items: center; justify-content: center; cursor: pointer; .material-symbols-outlined { font-size: 14px; color: var(--c-text-sec); } }
.vfilters { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; margin: 0 -16px; padding: 0 16px 2px; &::-webkit-scrollbar { display: none; } }
.vfilter {
  flex-shrink: 0; display: flex; align-items: center; gap: 7px; padding: 8px 14px; border-radius: 999px; cursor: pointer;
  background: var(--c-surface); border: 1px solid var(--c-border-2); color: var(--c-text); font-size: 13.5px; font-weight: 600; white-space: nowrap;
  &--on { background: var(--accent); border-color: var(--accent); color: #fff; }
}
.vfilter__count {
  min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; font-size: 11px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; background: var(--c-chip); color: var(--c-text-sec);
}
.vfilter--on .vfilter__count { background: rgba(255, 255, 255, 0.26); color: #fff; }

/* body */
.visitas__body { padding: 14px 16px calc(var(--nav-height) + 80px); }
.visitas__loading { text-align: center; padding: 3rem; color: var(--c-text-ter); .material-symbols-outlined { font-size: 30px; } }
.visitas__empty { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 70px 20px; text-align: center; }
.visitas__emptyicon { width: 60px; height: 60px; border-radius: 999px; background: var(--c-chip); display: flex; align-items: center; justify-content: center; margin-bottom: 14px; .material-symbols-outlined { font-size: 28px; color: var(--c-text-ter); } }
.visitas__emptytitle { font-size: 15.5px; font-weight: 700; color: var(--c-text); }
.visitas__emptysub { font-size: 13px; color: var(--c-text-sec); margin-top: 4px; }

/* cards */
.vlist { display: flex; flex-direction: column; gap: 11px; }
.vcard {
  background: var(--c-surface); border-radius: 13px; border: 1px solid var(--c-border); box-shadow: var(--c-shadow);
  padding: 15px; cursor: pointer; position: relative; overflow: hidden; display: flex; gap: 13px; align-items: flex-start;
}
.vcard__bar { position: absolute; left: 0; top: 0; bottom: 0; width: 4px;
  &--active { background: var(--c-success); }
  &--consumed { background: #2563eb; }
  &--revoked { background: var(--c-danger); }
  &--expired { background: var(--c-text-ter); }
}
.vcard__avatar {
  width: 46px; height: 46px; border-radius: 9px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 800;
  &--active { background: var(--c-success-bg); color: var(--c-success); }
  &--consumed { background: rgba(37, 99, 235, 0.12); color: #2563eb; }
  &--revoked { background: var(--c-danger-bg); color: var(--c-danger); }
  &--expired { background: var(--c-chip); color: var(--c-text-sec); }
  &--lg { width: 50px; height: 50px; border-radius: 10px; font-size: 18px; }
}
.vcard__body { flex: 1; min-width: 0; }
.vcard__top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.vcard__name { font-size: 16px; font-weight: 700; color: var(--c-text); letter-spacing: -0.2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vcard__status {
  flex-shrink: 0; font-size: 11.5px; font-weight: 700; padding: 3px 10px; border-radius: 999px;
  &--active { color: var(--c-success); background: var(--c-success-bg); }
  &--consumed { color: #2563eb; background: rgba(37, 99, 235, 0.12); }
  &--revoked { color: var(--c-danger); background: var(--c-danger-bg); }
  &--expired { color: var(--c-text-sec); background: var(--c-chip); }
}
.vcard__motivo { font-size: 13px; color: var(--c-text-sec); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vcard__when { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--c-text-sec); margin-top: 7px; font-weight: 500; .material-symbols-outlined { font-size: 14px; color: var(--c-text-ter); } }
.vcard__meta { display: flex; align-items: center; gap: 8px; margin-top: 11px; }
.vcard__chip { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 600; color: var(--c-text-sec); background: var(--c-chip); padding: 4px 9px; border-radius: 999px; white-space: nowrap; .material-symbols-outlined { font-size: 12px; } }
.vcard__spacer { flex: 1; }
.vcard__menu { width: 30px; height: 30px; border-radius: 9px; border: none; background: transparent; display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; .material-symbols-outlined { font-size: 18px; color: var(--c-text-sec); } }

/* FAB */
.vfab {
  position: fixed; right: 18px; bottom: calc(var(--nav-height) + 18px + env(safe-area-inset-bottom)); z-index: 60;
  width: 58px; height: 58px; border-radius: 999px; background: var(--accent); display: flex; align-items: center; justify-content: center;
  box-shadow: 0 8px 22px color-mix(in srgb, var(--accent) 40%, transparent); text-decoration: none;
  .material-symbols-outlined { font-size: 28px; color: #fff; }
  &:active { transform: scale(0.94); }
}

/* sheets */
.sheet-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.45); backdrop-filter: blur(4px); z-index: 500; display: flex; align-items: flex-end; justify-content: center; }
.asheet, .dsheet { width: 100%; max-width: 480px; background: var(--c-surface); border-radius: 19px 19px 0 0; padding: 12px 16px calc(30px + env(safe-area-inset-bottom)); box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.35); }
.dsheet { max-height: 90vh; overflow-y: auto; }
.asheet__handle { width: 38px; height: 5px; border-radius: 999px; background: var(--c-border-2); margin: 0 auto 16px; }
.asheet__head { display: flex; align-items: center; gap: 12px; padding: 0 6px 14px; }
.asheet__name { font-size: 15.5px; font-weight: 700; color: var(--c-text); }
.asheet__motivo { font-size: 12.5px; color: var(--c-text-sec); }
.asheet__rows { background: var(--c-surface-2); border-radius: 12px; overflow: hidden; border: 1px solid var(--c-border); }
.asheet__row {
  width: 100%; display: flex; align-items: center; gap: 13px; padding: 14px 16px; border: none; background: transparent; cursor: pointer; text-align: left;
  font-size: 15px; font-weight: 600; color: var(--c-text);
  & + .asheet__row { border-top: 1px solid var(--c-border); }
  .material-symbols-outlined { font-size: 19px; }
  &--danger { color: var(--c-danger); }
}
.asheet__cancel { width: 100%; height: 50px; margin-top: 10px; border-radius: 10px; border: none; background: var(--c-chip); color: var(--c-text); font-size: 15px; font-weight: 700; cursor: pointer; }

.dsheet__head { display: flex; align-items: center; gap: 13px; margin-bottom: 16px; }
.dsheet__headinfo { flex: 1; min-width: 0; }
.dsheet__name { font-size: 19px; font-weight: 800; color: var(--c-text); letter-spacing: -0.3px; }
.dsheet__motivo { font-size: 13px; color: var(--c-text-sec); }
.dsheet__rows { background: var(--c-surface-2); border-radius: 12px; padding: 2px 14px; border: 1px solid var(--c-border); margin-bottom: 14px; }
.dsheet__row { display: flex; justify-content: space-between; align-items: center; padding: 12px 2px; & + .dsheet__row { border-top: 1px solid var(--c-border); } span:first-child { font-size: 13px; color: var(--c-text-sec); font-weight: 500; } span:last-child { font-size: 13.5px; color: var(--c-text); font-weight: 700; } }
.dsheet__code { background: var(--c-surface-2); border-radius: 13px; border: 1px solid var(--c-border); padding: 18px; display: flex; flex-direction: column; align-items: center; margin-bottom: 14px; }
.dsheet__qr { padding: 12px; border-radius: 12px; background: #fff; border: 1px solid var(--c-border-2); img { display: block; width: 150px; height: 150px; object-fit: contain; } }
.dsheet__digits { display: flex; gap: 7px; flex-wrap: wrap; justify-content: center; }
.dsheet__digit { width: 38px; height: 46px; border-radius: 11px; background: var(--c-surface); border: 1px solid var(--c-border-2); display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 800; color: var(--c-text); }
.dsheet__codenote { font-size: 12px; color: var(--c-text-sec); margin-top: 13px; font-weight: 500; }
.dsheet__actions { display: flex; gap: 10px; }
.dsheet__copy { flex: 1; height: 50px; border-radius: 10px; border: 1px solid var(--c-border-2); background: var(--c-surface); color: var(--c-text); font-size: 14px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; .material-symbols-outlined { font-size: 17px; color: var(--c-text-sec); } }
.dsheet__share { flex: 1; height: 50px; border-radius: 10px; border: none; background: var(--accent); color: #fff; font-size: 14px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; box-shadow: 0 4px 14px color-mix(in srgb, var(--accent) 27%, transparent); .material-symbols-outlined { font-size: 17px; } }
.dsheet__revoke { width: 100%; height: 50px; margin-top: 10px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--c-danger) 20%, transparent); background: var(--c-danger-bg); color: var(--c-danger); font-size: 14.5px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; .material-symbols-outlined { font-size: 17px; } &:disabled { opacity: 0.6; } }

.spin { display: inline-block; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.sheet-enter-active, .sheet-leave-active { transition: all 0.3s cubic-bezier(.2, .9, .3, 1); }
.sheet-enter-from, .sheet-leave-to { opacity: 0; }
.sheet-enter-from .asheet, .sheet-leave-to .asheet, .sheet-enter-from .dsheet, .sheet-leave-to .dsheet { transform: translateY(100%); }
</style>
