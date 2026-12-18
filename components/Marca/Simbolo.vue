<template>
  <svg class="marca-simbolo" viewBox="-394.9 -769.7 789.7 789.7" :width="size" :height="size" :role="label ? 'img' : undefined" :aria-label="label" :aria-hidden="label ? undefined : 'true'" focusable="false"><path d="M91.4 -184.7L-189.6 -761.7L-332.2 -698.3L-91.4 -103.3Z" fill="var(--logo-ghost)"/><path d="M91.4 -103.3L332.2 -698.3L189.6 -761.7L-91.4 -184.7Z" fill="var(--logo-main)"/><circle cx="0" cy="-144" r="156" fill="var(--logo-main)"/><circle cx="0" cy="-144" r="56.2" fill="var(--logo-bg)"/></svg>
</template>

<script setup lang="ts">
/*
 * Símbolo Vaivén (la pluma sola), versión reducida del manual para tamaños
 * chicos. Copia de control-acceso-web/src/components/Mark.astro.
 */
withDefaults(defineProps<{ size?: number | string; label?: string }>(), { size: 32, label: undefined })
</script>

<style scoped>
.marca-simbolo { display: block; flex-shrink: 0; overflow: visible; }
</style>
