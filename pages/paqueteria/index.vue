<template>
  <div>
    <AppTopHeader title="Paquetería" :subtitle="unitLabel" />

    <main class="pq">
      <div v-if="loading" class="pq__loading">
        <span class="material-symbols-outlined pq__spin">progress_activity</span>
      </div>

      <div v-else-if="!items.length" class="pq__empty">
        <div class="pq__emptyicon"><span class="material-symbols-outlined">inventory_2</span></div>
        <div class="pq__emptytitle">Sin paquetes</div>
        <div class="pq__emptysub">Aquí verás lo que llegue a caseta a tu nombre.</div>
      </div>

      <template v-else>
        <div v-if="pending > 0" class="pq__banner">
          <span class="material-symbols-outlined">package_2</span>
          <span>
            Tienes <strong>{{ pending }}</strong>
            {{ pending === 1 ? 'paquete esperando' : 'paquetes esperando' }} en caseta
          </span>
        </div>

        <article
          v-for="p in items"
          :key="p.id"
          class="t-card pq__item"
          :class="{ 'pq__item--done': p.status !== 'pending' }"
        >
          <span class="pq__icon" :class="{ 'pq__icon--done': p.status !== 'pending' }">
            <span class="material-symbols-outlined">
              {{ p.status === 'pending' ? 'inventory_2' : p.status === 'returned' ? 'undo' : 'check' }}
            </span>
          </span>

          <div class="pq__meta">
            <div class="pq__title">{{ p.carrier || 'Paquete' }}</div>
            <div class="pq__sub">Para {{ p.recipient_name }}</div>
            <div v-if="p.description" class="pq__desc">{{ p.description }}</div>
            <div class="pq__foot">
              <template v-if="p.status === 'pending'">
                Recibido {{ formatDate(p.received_at) }}
                <template v-if="p.shelf"> · Estante {{ p.shelf }}</template>
                <span v-if="p.days_waiting >= 3" class="pq__warn">
                  · {{ p.days_waiting }} días esperando
                </span>
              </template>
              <!-- 'returned' se mostraba como entregado: el residente creía
                   haberlo recibido cuando el paquete se devolvió al remitente. -->
              <template v-else-if="p.status === 'returned'">
                Devuelto al remitente
              </template>
              <template v-else>
                Entregado {{ formatDate(p.delivered_at) }}
                <template v-if="p.delivered_to"> a {{ p.delivered_to }}</template>
              </template>
            </div>
          </div>
        </article>
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'resident', middleware: 'auth' })

const api = useApi()
const authStore = useAuthStore()

const items = ref<any[]>([])
const pending = ref(0)
const loading = ref(true)

const communityId = computed(() => authStore.currentMembership?.community_id)
const unitLabel = computed(() => authStore.currentMembership?.unit_number
  ? `Depto ${authStore.currentMembership.unit_number}` : '')

function formatDate(v?: string) {
  if (!v) return ''
  const d = new Date(v)
  const hoy = new Date()
  if (d.toDateString() === hoy.toDateString()) {
    return `hoy ${d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}`
  }
  return `el ${d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}`
}

async function load() {
  if (!communityId.value) { loading.value = false; return }
  try {
    const res = await api.get<{ data: any[]; meta: any }>(
      `/api/v1/communities/${communityId.value}/packages`
    )
    items.value = res.data
    pending.value = res.meta?.pending ?? 0
  } catch { /* el módulo puede estar apagado */ }
  finally { loading.value = false }
}

onMounted(load)
</script>

<style scoped>
.pq { display: flex; flex-direction: column; gap: 10px; }

.pq__loading { text-align: center; padding: 3rem; color: var(--c-text-ter); }
.pq__spin { font-size: 30px; animation: pq-rot 1s linear infinite; }
@keyframes pq-rot { to { transform: rotate(360deg); } }

.pq__empty { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 3rem 1.5rem; }
.pq__emptyicon {
  width: 60px; height: 60px; border-radius: 999px; background: var(--c-chip);
  display: flex; align-items: center; justify-content: center; margin-bottom: 14px;
}
.pq__emptyicon .material-symbols-outlined { font-size: 28px; color: var(--c-text-ter); }
.pq__emptytitle { font-size: 15.5px; font-weight: 700; color: var(--c-text); }
.pq__emptysub { font-size: 13px; color: var(--c-text-sec); margin-top: 4px; }

.pq__banner {
  display: flex; align-items: center; gap: 9px;
  background: rgba(29, 78, 237,0.1); border: 1px solid rgba(29, 78, 237,0.25);
  border-radius: 9px; padding: 11px 13px; font-size: 13.5px; color: var(--c-text);
}
.pq__banner .material-symbols-outlined { font-size: 20px; color: var(--accent); }
.pq__banner strong { font-weight: 800; }

.pq__item { display: flex; align-items: flex-start; gap: 11px; padding: 13px; }
.pq__item--done { opacity: 0.6; }

.pq__icon {
  width: 38px; height: 38px; border-radius: 11px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  background: rgba(29, 78, 237,0.14); color: var(--accent);
}
.pq__icon--done { background: var(--c-chip); color: var(--c-text-sec); }
.pq__icon .material-symbols-outlined { font-size: 20px; }

.pq__meta { flex: 1; min-width: 0; }
.pq__title { font-size: 14.5px; font-weight: 700; color: var(--c-text); }
.pq__sub { font-size: 12.5px; color: var(--c-text-sec); margin-top: 1px; }
.pq__desc { font-size: 12.5px; color: var(--c-text-sec); margin-top: 4px; }
.pq__foot { font-size: 11.5px; color: var(--c-text-ter); margin-top: 6px; }
.pq__warn { color: var(--accent); font-weight: 600; }
</style>
