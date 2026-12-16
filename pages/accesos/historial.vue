<template>
  <div>
    <AppPageHeader title="Historial de accesos" :subtitle="unitLabel" back-to="/accesos" />

    <main class="screen-body hist">
      <!-- Filtros -->
      <div class="hist__filters">
        <button
          v-for="tb in tabs"
          :key="tb.key"
          :class="['hfilter', activeTab === tb.key ? 'hfilter--on' : '']"
          @click="activeTab = tb.key"
        >
          {{ tb.label }}
          <span class="hfilter__count">{{ tb.count }}</span>
        </button>
      </div>

      <div v-if="loading" class="hist__loading">
        <span class="material-symbols-outlined spin">progress_activity</span>
      </div>

      <template v-else>
        <div v-for="g in groups" :key="g.day" class="hist__group">
          <div class="hist__day">{{ g.day }}</div>
          <div class="t-card hist__list">
            <div v-for="(item, i) in g.items" :key="i" class="hrow">
              <div class="hrow__icon" :class="item.access_granted ? 'hrow__icon--ok' : 'hrow__icon--no'">
                <span class="material-symbols-outlined">{{ rowIcon(item) }}</span>
              </div>
              <div class="hrow__info">
                <div class="hrow__door">{{ item.location_snapshot || 'Acceso' }}</div>
                <div class="hrow__method">{{ methodLabel(item.method) }}</div>
              </div>
              <div class="hrow__right">
                <div class="hrow__time">{{ formatTime(item.timestamp) }}</div>
                <span class="hrow__badge" :class="item.access_granted ? 'hrow__badge--ok' : 'hrow__badge--no'">
                  <span class="hrow__bdot" />
                  {{ item.access_granted ? 'Concedido' : 'Denegado' }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div v-if="filtered.length === 0" class="t-card hist__empty">Sin registros</div>
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'resident', middleware: 'auth' })

const authStore = useAuthStore()
const api = useApi()

const unitLabel = computed(() => {
  const u = authStore.currentUnit
  if (!u) return ''
  return u.building ? `${u.building} · Depto ${u.unit_number}` : `Depto ${u.unit_number}`
})

const logs = ref<any[]>([])
const loading = ref(true)
const activeTab = ref('all')
const limit = ref(30)

const tabs = computed(() => [
  { key: 'all', label: 'Todos', count: logs.value.length },
  { key: 'entry', label: 'Entradas', count: logs.value.filter((l: any) => l.access_granted).length },
  { key: 'denied', label: 'Denegados', count: logs.value.filter((l: any) => l.access_granted === false || l.response === 'failed').length },
])

const filtered = computed(() => {
  if (activeTab.value === 'all') return logs.value
  if (activeTab.value === 'entry') return logs.value.filter((l: any) => l.access_granted)
  return logs.value.filter((l: any) => l.access_granted === false || l.response === 'failed')
})

function dayGroup(ts: string) {
  const d = new Date(ts)
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const yest = new Date(today); yest.setDate(yest.getDate() - 1)
  const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 6)
  const dd = new Date(d); dd.setHours(0, 0, 0, 0)
  if (dd.getTime() === today.getTime()) return 'Hoy'
  if (dd.getTime() === yest.getTime()) return 'Ayer'
  if (dd >= weekAgo) return 'Esta semana'
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })
}

const groups = computed(() => {
  const acc: Array<{ day: string; items: any[] }> = []
  for (const item of filtered.value) {
    const g = dayGroup(item.timestamp || item.captureTime)
    const found = acc.find((a) => a.day === g)
    if (found) found.items.push(item)
    else acc.push({ day: g, items: [item] })
  }
  return acc
})

function rowIcon(item: any) {
  if (!item.access_granted) return 'block'
  if (item.event_type === 'exit') return 'logout'
  if (item.method === 'numeric_code' || item.method === 'localKeyUnlock') return 'login'
  return 'lock_open'
}
async function fetchLogs() {
  const communityId = authStore.currentMembership?.community_id
  if (!communityId) { loading.value = false; return }
  const accessRes = await api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/access_logs?limit=${limit.value}`)
  const accessLogs = accessRes.data || []
  // Enriquecer con fotos del cloud Akuvox (igual que antes)
  try {
    const devRes = await api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/devices`)
    const intercom = (devRes.data || []).find((d: any) => d.integration_type === 'akuvox_api' && d.status === 'active')
    if (intercom) {
      const cloudRes = await api.post<{ data: any[] }>(`/api/v1/communities/${communityId}/devices/${intercom.id}/sync-logs`, {})
      const cloudLogs = cloudRes.data || []
      accessLogs.forEach((accessLog: any) => {
        if (!accessLog.timestamp) return
        const accessTime = new Date(accessLog.timestamp).getTime()
        const match = cloudLogs.find((cl: any) => Math.abs(accessTime - new Date(cl.captureTime).getTime()) <= 30_000)
        if (match?.picUrl) { accessLog.picUrl = match.picUrl; accessLog.smallPicUrl = match.smallPicUrl }
      })
    }
  } catch { /* sin cloud — logs sin foto */ }
  logs.value = accessLogs.sort((a: any, b: any) => new Date(b.timestamp || b.captureTime).getTime() - new Date(a.timestamp || a.captureTime).getTime())
}

onMounted(async () => {
  try { await fetchLogs() } catch { /* empty */ }
  finally { loading.value = false }
})
</script>

<style scoped lang="scss">
.hist { display: flex; flex-direction: column; }
.hist__filters { display: flex; gap: 9px; padding: 14px 16px 10px; }
.hfilter {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 7px; padding: 10px 8px; border-radius: 999px; cursor: pointer;
  background: var(--c-surface); border: 1px solid var(--c-border-2); color: var(--c-text); font-size: 13.5px; font-weight: 600; transition: all 0.15s;
  &--on { background: var(--accent); border-color: var(--accent); color: #fff; box-shadow: 0 2px 10px color-mix(in srgb, var(--accent) 25%, transparent); }
}
.hfilter__count {
  min-width: 19px; height: 19px; padding: 0 5px; border-radius: 999px; font-size: 11px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; background: var(--c-chip); color: var(--c-text-sec);
}
.hfilter--on .hfilter__count { background: rgba(255, 255, 255, 0.26); color: #fff; }

.hist__loading { text-align: center; padding: 3rem; color: var(--c-text-ter); .material-symbols-outlined { font-size: 30px; } }
.hist__group { padding: 4px 16px 0; margin-bottom: 12px; }
.hist__day { font-size: 12px; font-weight: 700; letter-spacing: 0.4px; text-transform: uppercase; color: var(--c-text-sec); padding: 4px 4px 8px; }
.hist__list { padding: 4px 14px; }
.hist__empty { margin: 16px; padding: 44px 0; text-align: center; color: var(--c-text-ter); font-size: 14px; }

.hrow { display: flex; align-items: center; gap: 13px; padding: 14px 2px; & + .hrow { border-top: 1px solid var(--c-border); } }
.hrow__icon {
  width: 42px; height: 42px; border-radius: 9px; flex-shrink: 0; display: flex; align-items: center; justify-content: center;
  &--ok { background: var(--c-success-bg); .material-symbols-outlined { color: var(--c-success); } }
  &--no { background: var(--c-danger-bg); .material-symbols-outlined { color: var(--c-danger); } }
  .material-symbols-outlined { font-size: 20px; }
}
.hrow__info { flex: 1; min-width: 0; }
.hrow__door { font-size: 15px; font-weight: 600; color: var(--c-text); }
.hrow__method { font-size: 12.5px; color: var(--c-text-sec); }
.hrow__right { text-align: right; flex-shrink: 0; }
.hrow__time { font-size: 12.5px; color: var(--c-text); font-weight: 600; font-variant-numeric: tabular-nums; }
.hrow__badge {
  display: inline-flex; align-items: center; gap: 4px; margin-top: 5px; padding: 3px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 700;
  &--ok { background: var(--c-success-bg); color: var(--c-success); .hrow__bdot { background: var(--c-success); } }
  &--no { background: var(--c-danger-bg); color: var(--c-danger); .hrow__bdot { background: var(--c-danger); } }
}
.hrow__bdot { width: 5px; height: 5px; border-radius: 999px; }

.spin { display: inline-block; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
