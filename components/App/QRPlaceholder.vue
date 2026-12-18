<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <!-- Top-left finder pattern -->
    <rect x="10" y="10" width="30" height="30" rx="3" fill="#1C1416"/>
    <rect x="15" y="15" width="20" height="20" rx="2" fill="#FFFCF8"/>
    <rect x="19" y="19" width="12" height="12" rx="1" fill="#1C1416"/>

    <!-- Top-right finder pattern -->
    <rect x="60" y="10" width="30" height="30" rx="3" fill="#1C1416"/>
    <rect x="65" y="15" width="20" height="20" rx="2" fill="#FFFCF8"/>
    <rect x="69" y="19" width="12" height="12" rx="1" fill="#1C1416"/>

    <!-- Bottom-left finder pattern -->
    <rect x="10" y="60" width="30" height="30" rx="3" fill="#1C1416"/>
    <rect x="15" y="65" width="20" height="20" rx="2" fill="#FFFCF8"/>
    <rect x="19" y="69" width="12" height="12" rx="1" fill="#1C1416"/>

    <!-- Data modules (simplified pattern) -->
    <rect x="48" y="10" width="6" height="6" rx="1" fill="#1C1416"/>
    <rect x="48" y="20" width="6" height="6" rx="1" fill="#1C1416"/>
    <rect x="10" y="48" width="6" height="6" rx="1" fill="#1C1416"/>
    <rect x="20" y="48" width="6" height="6" rx="1" fill="#1C1416"/>
    <rect x="48" y="48" width="6" height="6" rx="1" fill="#7A1E3A"/>
    <rect x="58" y="48" width="6" height="6" rx="1" fill="#1C1416"/>
    <rect x="68" y="48" width="6" height="6" rx="1" fill="#1C1416"/>
    <rect x="78" y="48" width="6" height="6" rx="1" fill="#1C1416"/>
    <rect x="48" y="58" width="6" height="6" rx="1" fill="#1C1416"/>
    <rect x="58" y="58" width="6" height="6" rx="1" fill="#1C1416"/>
    <rect x="78" y="58" width="6" height="6" rx="1" fill="#1C1416"/>
    <rect x="48" y="68" width="6" height="6" rx="1" fill="#1C1416"/>
    <rect x="68" y="68" width="6" height="6" rx="1" fill="#1C1416"/>
    <rect x="58" y="78" width="6" height="6" rx="1" fill="#1C1416"/>
    <rect x="78" y="78" width="6" height="6" rx="1" fill="#1C1416"/>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ size?: number }>()
</script>
