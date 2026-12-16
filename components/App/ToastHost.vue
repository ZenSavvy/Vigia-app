<template>
  <div class="toast-host">
    <TransitionGroup name="toast">
      <div
        v-for="t in toasts"
        :key="t.id"
        class="toast"
        :class="`toast--${t.kind}`"
        @click="dismiss(t.id)"
      >
        <span class="material-symbols-outlined">{{ icon(t.kind) }}</span>
        <span class="toast__msg">{{ t.message }}</span>
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup lang="ts">
import type { ToastKind } from '~/composables/useToast'
const { toasts, dismiss } = useToast()

function icon(kind: ToastKind) {
  if (kind === 'success') return 'check_circle'
  if (kind === 'error') return 'error'
  return 'info'
}
</script>

<style scoped lang="scss">
.toast-host {
  position: fixed;
  left: 50%;
  bottom: calc(var(--nav-height) + 1rem + env(safe-area-inset-bottom));
  transform: translateX(-50%);
  z-index: 600;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: calc(100% - 2rem);
  max-width: 440px;
  pointer-events: none;
}

.toast {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.75rem 1rem;
  border-radius: 0.875rem;
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  box-shadow: var(--c-shadow);
  cursor: pointer;

  &__msg {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--c-text);
  }

  .material-symbols-outlined { font-size: 20px; }

  &--success { .material-symbols-outlined { color: var(--c-success); } }
  &--error {
    border-color: var(--c-danger);
    .material-symbols-outlined { color: var(--c-danger); }
  }
  &--info { .material-symbols-outlined { color: var(--accent); } }
}

.toast-enter-active, .toast-leave-active { transition: all 0.28s cubic-bezier(.2, .8, .2, 1); }
.toast-enter-from { opacity: 0; transform: translateY(12px) scale(0.96); }
.toast-leave-to { opacity: 0; transform: translateY(8px) scale(0.97); }
</style>
