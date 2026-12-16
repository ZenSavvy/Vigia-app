<template>
  <header class="page-header">
    <div class="page-header__row">
      <button class="page-header__btn" aria-label="Atrás" @click="goBack">
        <span class="material-symbols-outlined">chevron_left</span>
      </button>

      <div class="page-header__center">
        <div class="page-header__title">{{ title }}</div>
        <div v-if="subtitle" class="page-header__subtitle">{{ subtitle }}</div>
      </div>

      <AppNotificationBell />
    </div>
  </header>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{ title: string; subtitle?: string; notif?: number; backTo?: string }>(), {
  subtitle: '',
  notif: 0,
  backTo: '',
})
const router = useRouter()

function goBack() {
  if (props.backTo) { router.push(props.backTo); return }
  if (window.history.length > 1) router.back()
  else router.push('/')
}
</script>

<style scoped lang="scss">
.page-header {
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
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 16px 12px;
    min-height: 52px;
  }
  &__btn {
    position: relative; width: 40px; height: 40px; border-radius: 999px; flex-shrink: 0;
    background: var(--c-chip); border: 1px solid var(--c-border);
    display: flex; align-items: center; justify-content: center; cursor: pointer;
    .material-symbols-outlined { font-size: 22px; color: var(--c-text); }
  }
  &__center {
    position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
    text-align: center; pointer-events: none; width: 60%;
  }
  &__title {
    font-size: 16.5px; font-weight: 700; color: var(--c-text); letter-spacing: -0.3px;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  &__subtitle { font-size: 12.5px; color: var(--c-text-sec); font-weight: 500; }
  &__badge {
    position: absolute; top: 4px; right: 5px; min-width: 16px; height: 16px; padding: 0 4px;
    border-radius: 999px; background: var(--c-danger); color: #fff; font-size: 10px; font-weight: 700;
    display: flex; align-items: center; justify-content: center; border: 1.5px solid var(--c-surface);
  }
}
</style>
