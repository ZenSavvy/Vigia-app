<template>
  <!-- Sin membresía: no aplica el gate -->
  <slot v-if="!authStore.currentMembership" />

  <!-- Cargando community -->
  <div v-else-if="loading" class="gate-loading">
    <span class="material-symbols-outlined spin">progress_activity</span>
  </div>

  <!-- Módulo no configurado aún -->
  <div v-else-if="!hasModule" class="gate-wall">
    <div class="gate-wall__icon" :style="{ background: iconBg }">
      <span class="material-symbols-outlined" :style="{ color: iconColor }">{{ icon }}</span>
    </div>
    <h3 class="gate-wall__title">{{ title }}</h3>
    <p class="gate-wall__body">
      Tu administrador está configurando este módulo.<br>
      Estará disponible muy pronto.
    </p>
    <div class="gate-wall__badge">
      <span class="material-symbols-outlined">build</span>
      En configuración
    </div>
  </div>

  <!-- Módulo activo: renderiza contenido normal -->
  <slot v-else />
</template>

<script setup lang="ts">
const props = defineProps<{
  module: 'access' | 'cameras' | 'residents' | 'reports'
}>()

const authStore = useAuthStore()
const api = useApi()

// Carga la community de forma reactiva y cacheada por community_id
const communityId = computed(() => authStore.currentMembership?.community_id ?? '')
const community = useState<any>(`community-${communityId.value}`, () => null)
const loading = ref(false)

onMounted(async () => {
  if (!communityId.value || community.value) return
  loading.value = true
  try {
    const res = await api.get<{ data: any }>(`/api/v1/communities/${communityId.value}`)
    community.value = res.data
  } finally {
    loading.value = false
  }
})

const hasModule = computed(() => {
  if (!community.value) return false
  // 'residents' siempre está activo (core del sistema)
  if (props.module === 'residents') return true

  // `features` son las funciones que el usuario entiende ("accesos",
  // "cámaras"); las calcula el backend a partir de los módulos.
  //
  // Antes esto miraba `modules` directo y preguntaba por 'access', que dejó de
  // existir al pasar al vocabulario canónico (ahora son devices, invitations,
  // access_logs). Resultado: la pantalla de accesos se bloqueaba sola en una
  // comunidad que tenía todo habilitado. 'cameras' se salvó de casualidad,
  // porque se llama igual en ambos vocabularios.
  const features: string[] | undefined = community.value.features
  if (Array.isArray(features)) return features.includes(props.module)

  // Respaldo para un backend que todavía no manda `features`.
  const mods: string[] = community.value.modules ?? []
  return mods.length === 0 || mods.includes(props.module)
})

// Metadatos visuales por módulo
const META: Record<string, { icon: string; iconBg: string; iconColor: string; title: string }> = {
  access: {
    icon: 'lock',
    iconBg: 'rgba(122, 30, 58,0.12)',
    iconColor: '#7A1E3A',
    title: 'Control de accesos',
  },
  cameras: {
    icon: 'videocam',
    iconBg: 'rgba(122, 30, 58,0.12)',
    iconColor: '#C2607A',
    title: 'Videovigilancia',
  },
  residents: {
    icon: 'groups',
    iconBg: 'rgba(52,199,89,0.12)',
    iconColor: '#34c759',
    title: 'Gestión de residentes',
  },
  reports: {
    icon: 'bar_chart',
    iconBg: 'rgba(175,82,222,0.12)',
    iconColor: '#af52de',
    title: 'Reportes y bitácora',
  },
}

const meta = computed(() => META[props.module] ?? META.access)
const icon = computed(() => meta.value.icon)
const iconBg = computed(() => meta.value.iconBg)
const iconColor = computed(() => meta.value.iconColor)
const title = computed(() => meta.value.title)
</script>

<style scoped>
.gate-loading {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 4rem 1rem;
  color: var(--text-muted);
  .material-symbols-outlined { font-size: 32px; }
}

.gate-wall {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 3.5rem 2rem;
  gap: 0.875rem;
}

.gate-wall__icon {
  width: 72px;
  height: 72px;
  border-radius: 1.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 0.375rem;
  .material-symbols-outlined {
    font-size: 36px;
    font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24;
  }
}

.gate-wall__title {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--text-dark);
  margin: 0;
}

.gate-wall__body {
  font-size: 0.85rem;
  color: var(--text-muted);
  line-height: 1.55;
  margin: 0;
  max-width: 280px;
}

.gate-wall__badge {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--text-muted);
  border-radius: 999px;
  padding: 0.375rem 0.875rem;
  font-size: 0.75rem;
  font-weight: 600;
  margin-top: 0.5rem;
  .material-symbols-outlined { font-size: 15px; }
}

@keyframes spin { to { transform: rotate(360deg); } }
.spin { display: inline-block; animation: spin 0.8s linear infinite; }
</style>
