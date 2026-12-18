<template>
  <header class="top-header">
    <div class="top-header__row">
      <div class="top-header__brand">
        <div class="top-header__brandtext">
          <MarcaLogo class="top-header__logo" :width="78" :label="MARCA.nombre" />
          <div class="top-header__brandsub">App</div>
        </div>
      </div>

      <div class="top-header__center">
        <div class="top-header__title">{{ title }}</div>
        <div v-if="subtitle" class="top-header__subtitle">{{ subtitle }}</div>
      </div>

      <AppNotificationBell />
    </div>
  </header>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ title: string; subtitle?: string; notif?: number }>(), {
  subtitle: '',
  notif: 0,
})
</script>

<style scoped lang="scss">
.top-header {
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
    min-height: 50px;
  }
  &__brand { display: flex; align-items: center; gap: 9px; }
  &__logo { margin-bottom: 3px; }
  &__brandtext { line-height: 1.05; }
  &__brandsub { font-size: 11px; color: var(--c-text-sec); font-weight: 500; }

  &__center {
    position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
    text-align: center; pointer-events: none; width: 55%;
  }
  &__title {
    font-size: 17px; font-weight: 800; color: var(--c-text); letter-spacing: -0.3px;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  &__subtitle { font-size: 12px; color: var(--c-text-sec); font-weight: 500; }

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
