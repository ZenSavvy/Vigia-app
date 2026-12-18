<template>
  <header class="app-header">
    <!-- Sub-page: back button -->
    <button v-if="isSubPage" class="app-header__back" @click="goBack">
      <span class="material-symbols-outlined">arrow_back_ios</span>
    </button>

    <!-- Root tabs: la marca logo -->
    <div v-else class="app-header__logo">
      <div class="app-header__logo-text">
        <MarcaLogo class="brand" :width="84" :label="MARCA.nombre" />
        <span class="subtitle">App</span>
      </div>
    </div>

    <div class="app-header__title">
      <h1>{{ title }}</h1>
      <span v-if="subtitle" class="location">{{ subtitle }}</span>
    </div>

    <div class="app-header__actions">
      <AppNotificationBell v-if="!isSubPage" />
      <!-- Spacer to keep title centered on sub-pages -->
      <div v-else style="width: 36px;" />
    </div>
  </header>
</template>

<script setup lang="ts">
const route  = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const hour = new Date().getHours()
const greeting = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches'
const firstName = computed(() => authStore.user?.name?.split(' ')[0] ?? '')

const ROOT_TABS = new Set(['/accesos', '/camaras', '/perfil'])

const isSubPage = computed(() => !ROOT_TABS.has(route.path) && route.path !== '/')

function goBack() {
  const segments = route.path.split('/').filter(Boolean)
  if (segments.length > 1) {
    router.push('/' + segments.slice(0, -1).join('/'))
  } else {
    router.back()
  }
}

const titles: Record<string, { title: string; subtitle: string | null }> = {
  '/accesos':                    { title: 'Accesos',              subtitle: null },
  '/accesos/invitar-visitante':  { title: 'Registrar Visitante',  subtitle: null },
  '/accesos/mi-qr':              { title: 'Mi QR de Acceso',      subtitle: null },
  '/accesos/caseta':             { title: 'Accesos',              subtitle: null },
  '/accesos/historial':          { title: 'Historial de Accesos', subtitle: null },
  '/invitaciones':               { title: 'Mis Visitas',          subtitle: null },
  '/camaras':                    { title: 'Cámaras',              subtitle: null },
  '/perfil':                     { title: 'Perfil',               subtitle: null },
  '/perfil/datos-personales':    { title: 'Datos Personales',     subtitle: null },
  '/perfil/suscripcion':         { title: 'Plan & Suscripción',   subtitle: null },
}

const current = computed(() => {
  if (route.path === '/') return { title: `${greeting}, ${firstName.value}`, subtitle: null }
  return titles[route.path] ?? { title: MARCA.nombre, subtitle: null }
})
const title = computed(() => current.value.title)
const subtitle = computed(() => {
  if (authStore.currentUnit) {
    const u = authStore.currentUnit
    return u.building ? `${u.building} • Depto ${u.unit_number}` : `Depto ${u.unit_number}`
  }
  return current.value.subtitle
})
</script>
