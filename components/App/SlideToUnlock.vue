<template>
  <div
    ref="trackRef"
    class="slide-unlock"
    :class="{ 'slide-unlock--done': done, 'slide-unlock--dark': onDark, 'slide-unlock--disabled': disabled }"
  >
    <!-- fill trail -->
    <div class="slide-unlock__fill" :style="{ width: fillWidth }" />
    <!-- label -->
    <div class="slide-unlock__label" :style="{ opacity: (done || processing) ? 1 : 1 - pct * 1.3 }">
      <span v-if="done" class="material-symbols-outlined">check</span>
      <span v-else-if="processing" class="material-symbols-outlined spin">progress_activity</span>
      {{ done ? 'Abierto' : processing ? 'Abriendo…' : label }}
    </div>
    <!-- thumb -->
    <div
      class="slide-unlock__thumb"
      :style="{ transform: `translateX(${x}px)`, transition: dragging ? 'none' : undefined }"
      @pointerdown="down"
      @pointermove="move"
      @pointerup="up"
      @pointercancel="up"
    >
      <span class="material-symbols-outlined" :class="{ spin: processing }">{{ done ? 'lock_open' : processing ? 'progress_activity' : 'keyboard_double_arrow_right' }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  label?: string
  onDark?: boolean
  disabled?: boolean
  // Acción asíncrona real de apertura. Mientras corre se muestra "Abriendo…";
  // solo al resolver se muestra "Abierto". Si rejecta, el slider se resetea.
  action?: () => Promise<unknown> | unknown
}>(), {
  label: 'Desliza para abrir',
  onDark: false,
  disabled: false,
  action: undefined,
})

const emit = defineEmits<{ unlock: [] }>()

const THUMB = 50
const trackRef = ref<HTMLElement | null>(null)
const x = ref(0)
const done = ref(false)
const processing = ref(false)
const dragging = ref(false)
const maxRef = ref(1)

const drag = { active: false, startX: 0, max: 0, x: 0 }

const pct = computed(() => Math.min(1, x.value / (maxRef.value || 1)))
const fillWidth = computed(() => `${x.value + THUMB + 6}px`)

function reset() {
  done.value = false
  processing.value = false
  x.value = 0
  drag.x = 0
}

async function finish() {
  emit('unlock')
  if (props.action) {
    // Espera la apertura real antes de declarar "Abierto".
    processing.value = true
    try {
      await props.action()
      processing.value = false
      done.value = true
      setTimeout(reset, 1600)
    } catch {
      reset() // falló → vuelve a inicio (el padre muestra el toast de error)
    }
  } else {
    // Sin acción: comportamiento optimista anterior.
    done.value = true
    setTimeout(reset, 2000)
  }
}

function down(e: PointerEvent) {
  if (done.value || processing.value || props.disabled || !trackRef.value) return
  const rect = trackRef.value.getBoundingClientRect()
  drag.active = true
  drag.startX = e.clientX - x.value
  drag.max = rect.width - THUMB - 6
  drag.x = x.value
  maxRef.value = drag.max
  dragging.value = true
  ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
}

function move(e: PointerEvent) {
  if (!drag.active) return
  let nx = e.clientX - drag.startX
  nx = Math.max(0, Math.min(drag.max, nx))
  drag.x = nx
  x.value = nx
}

function up() {
  if (!drag.active) return
  drag.active = false
  dragging.value = false
  if (drag.x >= drag.max * 0.86) { x.value = drag.max; finish() }
  else { x.value = 0; drag.x = 0 }
}
</script>

<style scoped lang="scss">
.slide-unlock {
  position: relative;
  height: 50px;
  border-radius: 10px;
  overflow: hidden;
  background: var(--c-chip);
  border: 1px solid var(--c-border-2);
  touch-action: none;
  user-select: none;
  transition: background 0.25s;

  &--dark {
    background: rgba(255, 255, 255, 0.07);
    border-color: rgba(255, 255, 255, 0.16);
  }

  &--done {
    background: var(--c-success-bg);
  }

  &--disabled {
    opacity: 0.5;
    pointer-events: none;
  }

  &__fill {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    background: color-mix(in srgb, var(--accent) 12%, transparent);
    transition: width 0.28s cubic-bezier(.2, .8, .2, 1);
  }
  &--done &__fill { background: var(--c-success-bg); }

  &__label {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding-left: 36px;
    gap: 7px;
    font-size: 0.9rem;
    font-weight: 600;
    letter-spacing: 0.1px;
    color: var(--c-text-sec);
    transition: opacity 0.15s;

    .material-symbols-outlined { font-size: 18px; color: var(--c-success); }
  }
  &--dark &__label { color: rgba(255, 255, 255, 0.62); }
  &--done &__label { color: var(--c-success); opacity: 1 !important; }

  &__thumb {
    position: absolute;
    top: 3px;
    left: 3px;
    height: 44px;
    width: 50px;
    border-radius: 11px;
    background: var(--accent);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: grab;
    box-shadow: 0 2px 8px color-mix(in srgb, var(--accent) 33%, transparent);
    transition: transform 0.28s cubic-bezier(.2, .8, .2, 1), background 0.25s;

    &:active { cursor: grabbing; }

    .material-symbols-outlined { font-size: 22px; color: #fff; }
  }
  &--done &__thumb {
    background: var(--c-success);
    box-shadow: 0 2px 8px color-mix(in srgb, var(--c-success) 33%, transparent);
    .material-symbols-outlined { font-size: 20px; }
  }
}
</style>
