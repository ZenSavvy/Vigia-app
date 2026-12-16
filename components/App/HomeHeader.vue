<template>
  <header class="home-header">
    <div class="home-header__row">
      <div class="home-header__id">
        <div class="home-header__avatar">{{ initials }}</div>
        <div class="home-header__greet">
          <div class="home-header__sub">{{ greeting }} · {{ dateLabel }}</div>
          <div class="home-header__name">{{ name || 'Residente' }}</div>
        </div>
      </div>
      <AppNotificationBell />
    </div>
  </header>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{ name?: string; notif?: number }>(), {
  name: '',
  notif: 0,
})

const now = new Date()
const greeting = computed(() => {
  const h = now.getHours()
  if (h < 12) return 'Buenos días'
  if (h < 19) return 'Buenas tardes'
  return 'Buenas noches'
})
const dateLabel = computed(() =>
  now.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' })
    .replace('.', '')
    .replace(/^\w/, (c) => c.toUpperCase()),
)
const initials = computed(() =>
  (props.name || 'R').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase(),
)
</script>

<style scoped lang="scss">
.home-header {
  position: sticky;
  top: 0;
  z-index: 30;
  padding-top: calc(env(safe-area-inset-top) + 14px);
  background: var(--c-header-bg);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-bottom: 1px solid var(--c-border);
  transition: background 0.3s ease;

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 18px 13px;
  }
  &__id { display: flex; align-items: center; gap: 12px; }
  &__avatar {
    width: 44px; height: 44px; border-radius: 999px; flex-shrink: 0;
    background: linear-gradient(140deg, var(--accent), color-mix(in srgb, var(--accent) 70%, transparent));
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-weight: 700; font-size: 16px; letter-spacing: 0.2px;
    box-shadow: 0 3px 12px color-mix(in srgb, var(--accent) 27%, transparent);
  }
  &__greet { line-height: 1.2; }
  &__sub { font-size: 12.5px; color: var(--c-text-sec); font-weight: 500; }
  &__name { font-size: 18px; font-weight: 700; color: var(--c-text); letter-spacing: -0.4px; }
  &__bell {
    position: relative; width: 40px; height: 40px; border-radius: 999px; flex-shrink: 0;
    background: var(--c-chip); border: 1px solid var(--c-border);
    display: flex; align-items: center; justify-content: center; cursor: pointer;
    .material-symbols-outlined { font-size: 20px; color: var(--c-text); }
  }
  &__badge {
    position: absolute; top: 4px; right: 5px; min-width: 16px; height: 16px; padding: 0 4px;
    border-radius: 999px; background: var(--c-danger); color: #fff; font-size: 10px; font-weight: 700;
    display: flex; align-items: center; justify-content: center; border: 1.5px solid var(--c-surface);
  }
}
</style>
