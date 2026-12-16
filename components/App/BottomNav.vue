<template>
  <nav class="bottom-nav">
    <NuxtLink
      v-for="item in itemsVisibles"
      :key="item.to"
      :to="item.to"
      class="bottom-nav__item"
      :class="{ active: isActive(item) }"
    >
      <span class="material-symbols-outlined" :class="{ filled: isActive(item) }">{{ item.icon }}</span>
      <span class="label">{{ item.label }}</span>
    </NuxtLink>
  </nav>
</template>

<script setup lang="ts">
const route = useRoute()

const items = [
  { to: '/',             icon: 'home',       label: 'Inicio',  match: ['/'] },
  { to: '/accesos',      icon: 'key',        label: 'Accesos', match: ['/accesos'] },
  { to: '/camaras',      icon: 'videocam',   label: 'Cámaras', match: ['/camaras'] },
  { to: '/invitaciones', icon: 'how_to_reg', label: 'Visitas', match: ['/invitaciones', '/accesos/invitar-visitante'] },
  { to: '/perfil',       icon: 'person',     label: 'Perfil',  match: ['/perfil'] },
]

// El tab de Cámaras no se dibuja si la comunidad no tiene ninguna: entrar para
// encontrar una pantalla vacía no le sirve a nadie. Con una basta.
const { tieneCamaras, revisar } = useCameras()
onMounted(revisar)

const itemsVisibles = computed(() =>
  items.filter((i) => i.to !== '/camaras' || tieneCamaras.value),
)

function isActive(item: { to: string; match: string[] }) {
  if (item.to === '/') return route.path === '/'
  return item.match.some((m) => route.path === m || route.path.startsWith(m + '/'))
}
</script>
