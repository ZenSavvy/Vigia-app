<template>
  <div class="gfield" :style="animate ? { animationDelay: `${delay}ms` } : null" :class="{ 'gfield--animate': animate }">
    <label class="gfield__label">{{ label }}</label>
    <div class="gfield__box" :class="{ 'gfield__box--focus': focus }">
      <span class="material-symbols-outlined gfield__icon">{{ icon }}</span>
      <input
        :type="isPw && !show ? 'password' : 'text'"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        class="gfield__input"
        @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
        @focus="focus = true"
        @blur="focus = false"
        @keyup.enter="$emit('enter')"
      >
      <button v-if="isPw" type="button" class="gfield__eye" @click="show = !show">
        <span class="material-symbols-outlined">{{ show ? 'visibility_off' : 'visibility' }}</span>
      </button>
    </div>

    <div v-if="strength && modelValue.length" class="gfield__strength">
      <div class="gfield__bars">
        <div v-for="i in 4" :key="i" class="gfield__bar" :style="{ background: i <= score.n ? score.color : 'var(--lg-field-border)' }" />
      </div>
      <span class="gfield__strlabel" :style="{ color: score.color }">{{ score.label }}</span>
    </div>

    <div v-if="hint" class="gfield__hint">{{ hint }}</div>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  modelValue: string
  label: string
  icon: string
  type?: string
  placeholder?: string
  disabled?: boolean
  strength?: boolean
  hint?: string
  animate?: boolean
  delay?: number
}>(), {
  type: 'text',
  placeholder: '',
  disabled: false,
  strength: false,
  hint: '',
  animate: false,
  delay: 0,
})

defineEmits<{ 'update:modelValue': [string]; enter: [] }>()

const focus = ref(false)
const show = ref(false)
const isPw = computed(() => props.type === 'password')

const score = computed(() => {
  const v = props.modelValue
  let n = 0
  if (v.length >= 8) n++
  if (/[A-Z]/.test(v) && /[a-z]/.test(v)) n++
  if (/[0-9]/.test(v)) n++
  if (/[^A-Za-z0-9]/.test(v)) n++
  n = Math.max(1, n)
  const map = [
    null,
    { label: 'Débil', color: '#e5604d' },
    { label: 'Aceptable', color: '#e0a23c' },
    { label: 'Buena', color: '#c9b23c' },
    { label: 'Fuerte', color: '#3fb36b' },
  ]
  return { n, ...map[n] }
})
</script>

<style scoped lang="scss">
.gfield--animate { animation: lgRise 0.7s cubic-bezier(.2, .8, .2, 1) both; }
.gfield__label { display: block; font-size: 13.5px; font-weight: 600; color: var(--lg-text-sec); margin-bottom: 8px; letter-spacing: 0.1px; }
.gfield__box {
  position: relative; display: flex; align-items: center; gap: 12px; height: 56px; padding: 0 16px;
  border-radius: 12px; background: var(--lg-field); border: 1.5px solid var(--lg-field-border);
  box-shadow: inset 0 1px 1px var(--lg-card-hi);
  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  transition: border-color 0.2s, box-shadow 0.2s;
  &--focus {
    border-color: var(--lg-accent);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--lg-accent) 15%, transparent), inset 0 1px 1px var(--lg-card-hi);
  }
}
.gfield__icon { font-size: 20px; color: var(--lg-text-ter); }
.gfield__box--focus .gfield__icon { color: var(--lg-accent); }
.gfield__input {
  flex: 1; min-width: 0; border: none; outline: none; background: transparent;
  font-size: 16px; font-weight: 500; color: var(--lg-text); letter-spacing: 0.2px; font-family: inherit;
  &::placeholder { color: var(--lg-ph); }
}
.gfield__eye { border: none; background: transparent; cursor: pointer; padding: 4px; display: flex; color: var(--lg-text-ter); .material-symbols-outlined { font-size: 20px; } }

.gfield__strength { display: flex; align-items: center; gap: 10px; margin-top: 9px; }
.gfield__bars { flex: 1; display: flex; gap: 5px; }
.gfield__bar { flex: 1; height: 4px; border-radius: 99px; transition: background 0.25s; }
.gfield__strlabel { font-size: 12px; font-weight: 700; min-width: 58px; text-align: right; }

.gfield__hint { font-size: 12.5px; font-weight: 500; color: var(--lg-text-ter); margin-top: 8px; line-height: 1.35; }
</style>
