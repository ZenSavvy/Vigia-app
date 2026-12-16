<template>
  <button class="nbell" aria-label="Notificaciones" @click="toggle">
    <span class="material-symbols-outlined">notifications</span>
    <span v-if="unreadCount > 0" class="nbell__badge">{{ unreadCount > 99 ? '99+' : unreadCount }}</span>
  </button>

  <Teleport to="body">
    <Transition name="nb-fade">
      <div v-if="open" class="nb-overlay" @click.self="open = false">
        <div class="nb-panel">
          <div class="nb-panel__head">
            <div class="nb-panel__title">Notificaciones</div>
            <button v-if="items.length" class="nb-panel__all" @click="onMarkAll">Marcar todas</button>
          </div>

          <div v-if="loading && !items.length" class="nb-empty">
            <span class="material-symbols-outlined spin">progress_activity</span>
          </div>
          <div v-else-if="!items.length" class="nb-empty">
            <span class="material-symbols-outlined">notifications_off</span>
            <p>Sin notificaciones nuevas</p>
          </div>

          <div v-else class="nb-list">
            <button v-for="n in items" :key="n.id" class="nb-item" @click="onClick(n)">
              <span class="nb-item__ic" :class="`nb-item__ic--${n.kind}`">
                <span class="material-symbols-outlined">{{ n.icon || 'notifications' }}</span>
              </span>
              <div class="nb-item__body">
                <div class="nb-item__title">{{ n.title }}</div>
                <div v-if="n.body" class="nb-item__text">{{ n.body }}</div>
                <div class="nb-item__time">{{ timeAgo(n.created_at) }}</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
const { unreadCount, items, loading, fetchList, markRead, markAllRead, startPolling } = useNotifications()
const router = useRouter()

const open = ref(false)

onMounted(() => startPolling())

async function toggle() {
  open.value = !open.value
  if (open.value) await fetchList()
}

async function onClick(n: any) {
  await markRead(n.id)
  open.value = false
  if (n.action_url) router.push(n.action_url)
}

async function onMarkAll() {
  await markAllRead()
}

function timeAgo(iso: string) {
  if (!iso) return ''
  const d = new Date(iso).getTime()
  const s = Math.floor((Date.now() - d) / 1000)
  if (s < 60) return 'ahora'
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`
  return new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })
}
</script>

<style scoped lang="scss">
.nbell {
  position: relative; width: 40px; height: 40px; border-radius: 999px; flex-shrink: 0;
  background: var(--c-chip); border: 1px solid var(--c-border);
  display: flex; align-items: center; justify-content: center; cursor: pointer;
  .material-symbols-outlined { font-size: 20px; color: var(--c-text); }
}
.nbell__badge {
  position: absolute; top: 4px; right: 5px; min-width: 16px; height: 16px; padding: 0 4px;
  border-radius: 999px; background: var(--c-danger); color: #fff; font-size: 10px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; border: 1.5px solid var(--c-surface);
}

.nb-overlay {
  position: fixed; inset: 0; z-index: 200; background: rgba(0,0,0,0.28);
  display: flex; justify-content: flex-end;
  padding: calc(env(safe-area-inset-top) + 62px) 12px 0;
}
.nb-panel {
  width: 100%; max-width: 380px; max-height: 72dvh; display: flex; flex-direction: column;
  background: var(--c-surface); border: 1px solid var(--c-border); border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.25); overflow: hidden;
}
.nb-panel__head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 16px; border-bottom: 1px solid var(--c-border);
}
.nb-panel__title { font-size: 15px; font-weight: 700; color: var(--c-text); }
.nb-panel__all { background: none; border: none; cursor: pointer; font-size: 12.5px; font-weight: 600; color: var(--accent); }

.nb-empty {
  display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px;
  color: var(--c-text-sec); font-size: 13px;
  .material-symbols-outlined { font-size: 34px; color: var(--c-border); }
}

.nb-list { overflow-y: auto; }
.nb-item {
  display: flex; align-items: flex-start; gap: 12px; width: 100%; text-align: left; cursor: pointer;
  padding: 13px 16px; background: none; border: none; border-bottom: 1px solid var(--c-border);
  &:last-child { border-bottom: none; }
  &:hover { background: var(--c-chip); }
}
.nb-item__ic {
  width: 36px; height: 36px; border-radius: 10px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--accent) 12%, transparent); color: var(--accent);
  .material-symbols-outlined { font-size: 19px; }
  &--success { background: rgba(52,199,89,0.14); color: #34c759; }
  &--warning { background: rgba(255,149,0,0.14); color: #ff9500; }
  &--error   { background: rgba(255,59,48,0.14); color: #ff3b30; }
}
.nb-item__body { flex: 1; min-width: 0; }
.nb-item__title { font-size: 13.5px; font-weight: 700; color: var(--c-text); }
.nb-item__text { font-size: 12.5px; color: var(--c-text-sec); margin-top: 2px; line-height: 1.4; }
.nb-item__time { font-size: 11px; color: var(--c-text-sec); opacity: 0.7; margin-top: 4px; }

.spin { display: inline-block; animation: nbspin 0.8s linear infinite; }
@keyframes nbspin { to { transform: rotate(360deg); } }
.nb-fade-enter-active, .nb-fade-leave-active { transition: opacity 0.18s; }
.nb-fade-enter-from, .nb-fade-leave-to { opacity: 0; }
</style>
