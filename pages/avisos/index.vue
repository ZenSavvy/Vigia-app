<template>
  <div>
    <AppTopHeader title="Avisos" :subtitle="unitLabel" />

    <main class="av">
    <div v-if="loading" class="av__loading">
      <span class="material-symbols-outlined av__spin">progress_activity</span>
    </div>

    <div v-else-if="error" class="av__empty">
      <div class="av__emptyicon"><span class="material-symbols-outlined">error</span></div>
      <div class="av__emptytitle">No pudimos cargar los avisos</div>
      <div class="av__emptysub">{{ error }}</div>
    </div>

    <div v-else-if="!items.length" class="av__empty">
      <div class="av__emptyicon"><span class="material-symbols-outlined">campaign</span></div>
      <div class="av__emptytitle">Sin avisos por ahora</div>
      <div class="av__emptysub">Aquí verás los comunicados de la administración.</div>
    </div>

    <template v-else>
      <article
        v-for="a in items"
        :key="a.id"
        class="t-card av__item"
        :class="{ 'av__item--unread': !a.read, 'av__item--urgent': a.priority === 'urgent' }"
        @click="open(a)"
      >
        <div class="av__head">
          <span class="av__icon" :class="{ 'av__icon--urgent': a.priority === 'urgent' }">
            <span class="material-symbols-outlined">
              {{ a.priority === 'urgent' ? 'priority_high' : 'campaign' }}
            </span>
          </span>
          <div class="av__meta">
            <div class="av__title">{{ a.title }}</div>
            <div class="av__sub">
              <span v-if="a.pinned" class="av__pin">
                <span class="material-symbols-outlined">push_pin</span>Fijado
              </span>
              {{ formatDate(a.published_at) }}
              <template v-if="a.author_name"> · {{ a.author_name }}</template>
            </div>
          </div>
          <!-- Punto de no leído: identidad no solo por color, también por
               peso de la tipografía del título. -->
          <span v-if="!a.read" class="av__dot" aria-label="No leído" />
        </div>

        <p class="av__body" :class="{ 'av__body--full': expanded === a.id }">{{ a.body }}</p>

        <button v-if="isLong(a.body)" class="av__more" type="button" @click.stop="toggle(a)">
          {{ expanded === a.id ? 'Ver menos' : 'Ver más' }}
        </button>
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
const loading = ref(true)
const error = ref('')
const expanded = ref<string | null>(null)

const communityId = computed(() => authStore.currentMembership?.community_id)
const unitLabel = computed(() => authStore.currentMembership?.unit_number
  ? `Depto ${authStore.currentMembership.unit_number}` : '')

function isLong(body: string) {
  return (body || '').length > 180
}

function formatDate(value?: string) {
  if (!value) return ''
  const d = new Date(value)
  const hoy = new Date()
  const mismoDia = d.toDateString() === hoy.toDateString()
  if (mismoDia) return `Hoy · ${d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}`
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })
}

function toggle(a: any) {
  expanded.value = expanded.value === a.id ? null : a.id
  markRead(a)
}

// Abrir el aviso lo marca leído. Se actualiza el estado local de inmediato
// (sin esperar la respuesta) para que el punto no parpadee.
function open(a: any) {
  if (isLong(a.body)) toggle(a)
  else markRead(a)
}

async function markRead(a: any) {
  if (a.read || !communityId.value) return
  a.read = true
  try {
    await api.post(`/api/v1/communities/${communityId.value}/announcements/${a.id}/read`, {})
  } catch {
    a.read = false
  }
}

async function load() {
  if (!communityId.value) {
    loading.value = false
    return
  }
  try {
    const res = await api.get<{ data: any[] }>(
      `/api/v1/communities/${communityId.value}/announcements`
    )
    items.value = res.data
  } catch (e: any) {
    error.value = e?.message || 'Inténtalo de nuevo'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.av { display: flex; flex-direction: column; gap: 12px; }

.av__loading { text-align: center; padding: 3rem; color: var(--c-text-ter); }
.av__spin { font-size: 30px; animation: av-rot 1s linear infinite; }
@keyframes av-rot { to { transform: rotate(360deg); } }

.av__empty { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 3rem 1.5rem; }
.av__emptyicon {
  width: 60px; height: 60px; border-radius: 999px; background: var(--c-chip);
  display: flex; align-items: center; justify-content: center; margin-bottom: 14px;
}
.av__emptyicon .material-symbols-outlined { font-size: 28px; color: var(--c-text-ter); }
.av__emptytitle { font-size: 15.5px; font-weight: 700; color: var(--c-text); }
.av__emptysub { font-size: 13px; color: var(--c-text-sec); margin-top: 4px; max-width: 22rem; }

.av__item { padding: 14px; cursor: pointer; border-left: 3px solid transparent; }
.av__item--unread { border-left-color: var(--accent); }
.av__item--urgent { border-left-color: #d9534f; }

.av__head { display: flex; align-items: flex-start; gap: 10px; }
.av__icon {
  width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  background: var(--c-chip); color: var(--c-text-sec);
}
.av__icon--urgent { background: rgba(217, 83, 79, 0.14); color: #d9534f; }
.av__icon .material-symbols-outlined { font-size: 19px; }

.av__meta { flex: 1; min-width: 0; }
.av__title { font-size: 15px; font-weight: 700; color: var(--c-text); line-height: 1.35; }
.av__sub { font-size: 12px; color: var(--c-text-sec); margin-top: 2px; display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.av__pin { display: inline-flex; align-items: center; gap: 2px; color: var(--accent); font-weight: 600; }
.av__pin .material-symbols-outlined { font-size: 13px; }

.av__dot { width: 8px; height: 8px; border-radius: 999px; background: var(--accent); flex-shrink: 0; margin-top: 6px; }

.av__body {
  font-size: 13.5px; color: var(--c-text-sec); line-height: 1.55;
  margin-top: 10px; white-space: pre-line;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.av__body--full { -webkit-line-clamp: unset; overflow: visible; }

.av__more {
  margin-top: 6px; background: none; border: none; padding: 0; cursor: pointer;
  font-size: 12.5px; font-weight: 700; color: var(--accent); font-family: inherit;
}
</style>
