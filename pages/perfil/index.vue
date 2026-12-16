<template>
  <div class="screen--narrow">
    <AppTopHeader title="Perfil" :subtitle="unitLabel" :notif="0" />

    <main class="screen-body">
      <!-- ── Identidad ──────────────────────────────── -->
      <section class="t-block">
        <div class="t-card phero">
          <div class="phero__avatarwrap">
            <div class="phero__avatar">{{ initials(userName) }}</div>
            <span class="phero__badge"><span class="material-symbols-outlined">check</span></span>
          </div>
          <div class="phero__info">
            <div class="phero__name">{{ userName }}</div>
            <span class="phero__role"><span class="material-symbols-outlined">verified</span> {{ memberRole }}</span>
            <div class="phero__unit">{{ unitLabel || communityName }}</div>
          </div>
          <button class="phero__edit" aria-label="Editar datos" @click="goEdit">
            <span class="material-symbols-outlined">edit</span>
          </button>
        </div>
      </section>

      <!-- ── Mi hogar ───────────────────────────────── -->
      <section class="t-block">
        <div class="t-section"><div class="t-section__title">Mi hogar</div></div>

        <div class="t-card t-list">
          <div v-for="m in members" :key="m.id" class="t-row">
            <span class="t-row__icon phero__initials">{{ initials(m.name) }}</span>
            <span class="t-row__text">
              <span class="t-row__label">{{ m.name }}</span>
              <span class="t-row__sub">{{ roleLabel(m.role) }}</span>
            </span>
            <!-- UnitMember solo tiene 'active' e 'inactive'. Antes se comparaba
                 contra 'pending', que nunca existió: una membresía dada de baja
                 se mostraba como "Activo". -->
            <span class="t-chip" :class="m.status === 'active' ? 't-chip--success' : 't-chip--warn'">
              {{ m.status === 'active' ? 'Activo' : 'Inactivo' }}
            </span>
          </div>
          <button class="t-row t-row--btn" @click="goInvite">
            <span class="t-row__icon t-row__icon--accent"><span class="material-symbols-outlined">person_add</span></span>
            <span class="t-row__text"><span class="t-row__label perfil__accent">Invitar a mi hogar</span></span>
            <span class="material-symbols-outlined t-row__chevron">chevron_right</span>
          </button>
        </div>
      </section>

      <!-- ── Cuenta ─────────────────────────────────── -->
      <!-- La pantalla de suscripción existía desde F2 pero NADIE la enlazaba:
           solo se llegaba a ella rebotando en el muro de pago (402). -->
      <section class="t-block">
        <div class="t-section"><div class="t-section__title">Cuenta</div></div>

        <div class="t-card t-list">
          <NuxtLink class="t-row t-row--btn" to="/perfil/datos-personales">
            <span class="t-row__icon"><span class="material-symbols-outlined">badge</span></span>
            <span class="t-row__text">
              <span class="t-row__label">Datos personales</span>
              <span class="t-row__sub">Nombre, correo y teléfono</span>
            </span>
            <span class="material-symbols-outlined t-row__chevron">chevron_right</span>
          </NuxtLink>

          <NuxtLink class="t-row t-row--btn" to="/perfil/suscripcion">
            <span class="t-row__icon"><span class="material-symbols-outlined">workspace_premium</span></span>
            <span class="t-row__text">
              <span class="t-row__label">Suscripción</span>
              <span class="t-row__sub">{{ billingSub }}</span>
            </span>
            <span v-if="billingBadge" class="t-chip" :class="`t-chip--${billingBadge.tone}`">
              {{ billingBadge.text }}
            </span>
            <span class="material-symbols-outlined t-row__chevron">chevron_right</span>
          </NuxtLink>

          <NuxtLink class="t-row t-row--btn" to="/perfil/cambiar-contrasena">
            <span class="t-row__icon"><span class="material-symbols-outlined">lock</span></span>
            <span class="t-row__text">
              <span class="t-row__label">Cambiar contraseña</span>
              <span class="t-row__sub">Cierra la sesión en todos tus dispositivos</span>
            </span>
            <span class="material-symbols-outlined t-row__chevron">chevron_right</span>
          </NuxtLink>
        </div>
      </section>

      <!-- ── Ajustes ────────────────────────────────── -->
      <section class="t-block">
        <div class="t-section"><div class="t-section__title">Ajustes</div></div>

        <div class="t-card t-list">
          <div class="t-row">
            <span class="t-row__icon"><span class="material-symbols-outlined">dark_mode</span></span>
            <span class="t-row__text">
              <span class="t-row__label">Modo oscuro</span>
              <span class="t-row__sub">{{ isNight ? 'Activado' : 'Tema claro' }}</span>
            </span>
            <button class="t-switch" :class="{ 't-switch--on': isNight }" role="switch" :aria-checked="isNight" @click="toggle">
              <span class="t-switch__thumb" />
            </button>
          </div>
          <div class="t-row">
            <span class="t-row__icon"><span class="material-symbols-outlined">notifications</span></span>
            <span class="t-row__text">
              <span class="t-row__label">Notificaciones</span>
              <span class="t-row__sub">Accesos, visitas y avisos</span>
            </span>
            <button
              v-if="pushStatus !== 'unsupported'"
              class="t-switch"
              :class="{ 't-switch--on': notif }"
              role="switch"
              :aria-checked="notif"
              :disabled="pushStatus === 'denied'"
              @click="togglePush"
            >
              <span class="t-switch__thumb" />
            </button>
            <span v-else class="t-row__value">No disponible</span>
          </div>
        </div>
      </section>

      <!-- ── Soporte ────────────────────────────────── -->
      <!-- Cada fila abre algo real (llamada, correo, sitio). Si la comunidad
           no tiene datos de contacto configurados, la fila NO se muestra: un
           botón que no hace nada es peor que no tenerlo. -->
      <section v-if="hasSupport" class="t-block">
        <div class="t-section"><div class="t-section__title">Soporte</div></div>

        <div class="t-card t-list">
          <a v-if="community?.contact_phone" class="t-row t-row--btn" :href="`tel:${community.contact_phone}`">
            <span class="t-row__icon"><span class="material-symbols-outlined">call</span></span>
            <span class="t-row__text">
              <span class="t-row__label">Llamar a administración</span>
              <span class="t-row__sub">{{ community.contact_phone }}</span>
            </span>
            <span class="material-symbols-outlined t-row__chevron">chevron_right</span>
          </a>
          <a v-if="community?.contact_email" class="t-row t-row--btn" :href="contactMailto">
            <span class="t-row__icon"><span class="material-symbols-outlined">mail</span></span>
            <span class="t-row__text">
              <span class="t-row__label">Escribir a administración</span>
              <span class="t-row__sub">{{ community.contact_email }}</span>
            </span>
            <span class="material-symbols-outlined t-row__chevron">chevron_right</span>
          </a>
          <a v-if="community?.contact_email" class="t-row t-row--btn" :href="reportMailto">
            <span class="t-row__icon"><span class="material-symbols-outlined">bug_report</span></span>
            <span class="t-row__text">
              <span class="t-row__label">Reportar un problema</span>
              <span class="t-row__sub">Incluye tu unidad automáticamente</span>
            </span>
            <span class="material-symbols-outlined t-row__chevron">chevron_right</span>
          </a>
          <a v-if="community?.support_url" class="t-row t-row--btn" :href="community.support_url"
             target="_blank" rel="noopener">
            <span class="t-row__icon"><span class="material-symbols-outlined">help</span></span>
            <span class="t-row__text"><span class="t-row__label">Centro de ayuda</span></span>
            <span class="material-symbols-outlined t-row__chevron">open_in_new</span>
          </a>
        </div>
      </section>

      <!-- ── Legal ──────────────────────────────────── -->
      <!-- Van dentro de la app y no a un enlace externo: Apple revisa que el
           aviso de privacidad se pueda leer sin salir de la aplicación. -->
      <section class="t-block">
        <div class="t-section"><div class="t-section__title">Legal</div></div>

        <div class="t-card t-list">
          <NuxtLink class="t-row t-row--btn" to="/privacidad">
            <span class="t-row__icon"><span class="material-symbols-outlined">shield_person</span></span>
            <span class="t-row__text"><span class="t-row__label">Aviso de privacidad</span></span>
            <span class="material-symbols-outlined t-row__chevron">chevron_right</span>
          </NuxtLink>
          <NuxtLink class="t-row t-row--btn" to="/terminos">
            <span class="t-row__icon"><span class="material-symbols-outlined">gavel</span></span>
            <span class="t-row__text"><span class="t-row__label">Términos de servicio</span></span>
            <span class="material-symbols-outlined t-row__chevron">chevron_right</span>
          </NuxtLink>
        </div>
      </section>

      <!-- ── Cerrar sesión y baja ───────────────────── -->
      <!-- Cerrar sesión y eliminar la cuenta van en tarjetas separadas a
           propósito: pegados, un dedo apurado confunde uno con el otro. -->
      <section class="t-block">
        <div class="t-card t-list">
          <button class="t-row t-row--btn t-row--danger" @click="confirmLogout = true">
            <span class="t-row__icon t-row__icon--danger"><span class="material-symbols-outlined">logout</span></span>
            <span class="t-row__text"><span class="t-row__label">Cerrar sesión</span></span>
          </button>
        </div>
      </section>

      <section class="t-block">
        <NuxtLink class="t-btn t-btn--link" to="/perfil/eliminar-cuenta">Eliminar mi cuenta</NuxtLink>
      </section>

      <div class="perfil__version">{{ MARCA.appName }} · Versión {{ appVersion }}</div>
    </main>

    <!-- Cerrar sesión estaba a un toque de distancia, y volver a entrar
         significa teclear la contraseña otra vez. -->
    <Teleport to="body">
      <Transition name="sheet">
        <div v-if="confirmLogout" class="sheet-overlay" @click.self="confirmLogout = false">
          <div class="csheet">
            <div class="csheet__handle" />
            <div class="csheet__icon"><span class="material-symbols-outlined">logout</span></div>
            <div class="csheet__title">¿Cerrar sesión?</div>
            <div class="csheet__sub">Tendrás que escribir tu correo y contraseña para volver a entrar.</div>
            <button class="csheet__cta" :disabled="loggingOut" @click="handleLogout">
              <span v-if="loggingOut" class="material-symbols-outlined t-spin">progress_activity</span>
              {{ loggingOut ? 'Cerrando…' : 'Cerrar sesión' }}
            </button>
            <button class="csheet__cancel" :disabled="loggingOut" @click="confirmLogout = false">Cancelar</button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'resident', middleware: 'auth' })

const authStore = useAuthStore()
const api = useApi()
const router = useRouter()
const toast = useToast()
const appVersion = useAppVersion()
const { isNight, toggle } = useTheme()

// Push (FCM): web push en el navegador, APNs/FCM nativo dentro de la app
const { status: pushStatus, refreshStatus, enable: enablePush, disable: disablePush } = usePush()
const notif = computed(() => pushStatus.value === 'granted')

async function togglePush() {
  if (pushStatus.value === 'granted') {
    await disablePush()
    pushStatus.value = 'default'
    toast.info('Notificaciones desactivadas en este dispositivo')
  } else {
    const ok = await enablePush()
    if (ok) toast.success('Notificaciones activadas')
    else if (pushStatus.value === 'denied') toast.info('Permiso bloqueado. Actívalo en el navegador.')
  }
}

const communityName = ref(MARCA.nombre)
// Datos de contacto de la comunidad. Sin ellos, la sección de soporte no se
// dibuja: es preferible a mostrar botones muertos.
const community = ref<any>(null)
const hasSupport = computed(() => !!(
  community.value?.contact_phone || community.value?.contact_email || community.value?.support_url
))
const unitNumber = computed(() => authStore.currentMembership?.unit_number || '')

const contactMailto = computed(() => {
  const asunto = encodeURIComponent(`Consulta · ${unitNumber.value ? `Unidad ${unitNumber.value}` : MARCA.nombre}`)
  return `mailto:${community.value?.contact_email}?subject=${asunto}`
})

// El reporte trae unidad y usuario prellenados: quien reporta un problema no
// debería tener que explicar quién es.
const reportMailto = computed(() => {
  const asunto = encodeURIComponent(`Reporte de problema · ${unitNumber.value ? `Unidad ${unitNumber.value}` : MARCA.nombre}`)
  const cuerpo = encodeURIComponent(
    `\n\n---\nUnidad: ${unitNumber.value || 'sin asignar'}\nUsuario: ${authStore.user?.email || ''}`
  )
  return `mailto:${community.value?.contact_email}?subject=${asunto}&body=${cuerpo}`
})
const members = ref<any[]>([])

// Estado de la suscripción, solo para el resumen de la fila. Se carga aparte y
// sin bloquear: si falla, la fila queda con el texto neutro y sigue llevando a
// la pantalla de suscripción, que es donde se ve el detalle real.
const billing = ref<any>(null)
const billingSub = computed(() => {
  const b = billing.value
  if (!b) return 'Ver tu plan y facturación'
  if (!b.entitled) return 'Sin plan activo'
  if (b.in_grace_period) return 'Tu último cobro falló'
  if (b.cancel_at_period_end) return `Termina el ${formatDateLong(b.current_period_end)}`
  return b.plan?.name || 'Plan activo'
})
const billingBadge = computed(() => {
  const b = billing.value
  if (!b) return null
  if (b.in_grace_period) return { text: 'Pago fallido', tone: 'danger' }
  if (!b.entitled) return { text: 'Inactiva', tone: 'muted' }
  if (b.cancel_at_period_end) return { text: 'Cancelada', tone: 'warn' }
  return { text: 'Activa', tone: 'success' }
})

const userName = computed(() => authStore.user?.name || 'Residente')
const memberRole = computed(() => {
  const role = authStore.currentMembership?.role
  if (role === 'owner') return 'Propietario'
  if (role === 'resident') return 'Residente'
  return 'Miembro'
})
const unitLabel = computed(() => {
  const u = authStore.currentUnit
  if (!u) return ''
  return u.building ? `${u.building} · Depto ${u.unit_number}` : `Depto ${u.unit_number}`
})

function roleLabel(r: string) {
  return { owner: 'Propietario', resident: 'Residente', family: 'Familiar', tenant: 'Inquilino' }[r] ?? 'Residente'
}
// El icono es un lápiz: si al llegar la pantalla estuviera en solo lectura,
// habría que tocar "Editar" otra vez para hacer lo que el lápiz ya prometía.
function goEdit() { router.push('/perfil/datos-personales?editar=1') }
// Iba a /accesos/invitar-visitante, que es el pase temporal para VISITAS —
// otra cosa, con otra caducidad y otros permisos. Sumar a alguien al hogar es
// acceso permanente y se hace por invitación al correo.
function goInvite() { router.push('/perfil/mi-hogar') }

const confirmLogout = ref(false)
const loggingOut = ref(false)

async function handleLogout() {
  if (loggingOut.value) return
  loggingOut.value = true
  try { await api.del('/api/v1/auth/logout') } catch { /* ignore */ }
  await authStore.logout()
  confirmLogout.value = false
  loggingOut.value = false
  router.push('/login')
}

onMounted(async () => {
  refreshStatus()

  // Fuera del `if (!m)`: la suscripción es del usuario, no de la unidad, y
  // alguien sin membresía también necesita ver su plan.
  api.get<{ data: any }>('/api/v1/billing')
    .then((res) => { billing.value = res.data })
    .catch(() => { /* la fila queda con el texto neutro */ })

  const m = authStore.currentMembership
  if (!m) return

  // Datos de contacto de la comunidad, para la sección de soporte.
  api.get<{ data: any }>(`/api/v1/communities/${m.community_id}`)
    .then((res) => { community.value = res.data })
    .catch(() => { /* sin contacto, la sección no se dibuja */ })

  try {
    const res = await api.get<{ data: any[] }>(`/api/v1/communities/${m.community_id}/units/${m.unit_id}/members`)
    members.value = (res.data || []).map(normalizeUnitMember)
  } catch {
    members.value = [normalizeUnitMember({ id: 'me', user_name: userName.value, role: m.role })]
  }
})
</script>

<style scoped lang="scss">
/* Solo la tarjeta de identidad, que es única de esta pantalla. Las filas,
   secciones, chips e interruptores salen de los primitivos t-* de main.scss. */
.phero { padding: 18px; display: flex; align-items: center; gap: 15px; }
.phero__avatarwrap { position: relative; flex-shrink: 0; }
.phero__avatar {
  width: 68px; height: 68px; border-radius: 14px; display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 73%, transparent));
  color: #fff; font-size: 25px; font-weight: 800; letter-spacing: -0.5px;
  box-shadow: 0 6px 16px color-mix(in srgb, var(--accent) 27%, transparent);
}
.phero__badge {
  position: absolute; bottom: -3px; right: -3px; width: 24px; height: 24px; border-radius: 999px;
  background: var(--c-success); border: 3px solid var(--c-surface);
  display: flex; align-items: center; justify-content: center;
  .material-symbols-outlined { font-size: 12px; color: #fff; }
}
.phero__info { flex: 1; min-width: 0; }
.phero__name { font-size: 20px; font-weight: 800; color: var(--c-text); letter-spacing: -0.4px; }
.phero__role {
  display: inline-flex; align-items: center; gap: 6px; margin-top: 5px; padding: 3px 10px; border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 8%, transparent);
  font-size: 12px; font-weight: 700; color: var(--accent);
  .material-symbols-outlined { font-size: 13px; }
}
.phero__unit { font-size: 12.5px; color: var(--c-text-sec); margin-top: 7px; }
.phero__edit {
  width: 38px; height: 38px; border-radius: 11px; flex-shrink: 0;
  background: var(--c-chip); border: 1px solid var(--c-border);
  display: flex; align-items: center; justify-content: center; cursor: pointer;
  .material-symbols-outlined { font-size: 17px; color: var(--c-text); }
}

/* Las iniciales reutilizan la caja del icono de fila, con texto en vez de símbolo. */
.phero__initials { font-size: 14px; font-weight: 800; color: var(--c-text-sec); }

/* Hoja de confirmación (cerrar sesión). */
.sheet-overlay {
  position: fixed; inset: 0; z-index: 500;
  background: rgba(0, 0, 0, 0.5); backdrop-filter: blur(4px);
  display: flex; align-items: flex-end; justify-content: center;
}
.csheet {
  width: 100%; max-width: var(--app-w);
  background: var(--c-surface); color: var(--c-text);
  border-radius: 16px 16px 0 0;
  padding: 10px 20px calc(20px + env(safe-area-inset-bottom));
  display: flex; flex-direction: column; align-items: center; text-align: center;
}
.csheet__handle { width: 40px; height: 4px; border-radius: 999px; background: var(--c-border-2); margin-bottom: 18px; }
.csheet__icon {
  width: 48px; height: 48px; border-radius: 11px; display: grid; place-items: center;
  background: var(--c-danger-bg); color: var(--c-danger); margin-bottom: 12px;
  .material-symbols-outlined { font-size: 24px; }
}
.csheet__title { font-size: 17px; font-weight: 700; }
.csheet__sub { font-size: 13.5px; color: var(--c-text-sec); margin-top: 6px; line-height: 1.45; }
.csheet__cta {
  width: 100%; margin-top: 20px; height: 50px; border: 0; border-radius: 10px; cursor: pointer;
  background: var(--c-danger); color: #fff; font-size: 15.5px; font-weight: 700; font-family: inherit;
  display: flex; align-items: center; justify-content: center; gap: 8px;
  &:disabled { opacity: 0.7; cursor: wait; }
}
.csheet__cancel {
  width: 100%; margin-top: 8px; height: 50px; border: 0; border-radius: 10px; cursor: pointer;
  background: transparent; color: var(--c-text-sec); font-size: 15.5px; font-weight: 650; font-family: inherit;
}
.sheet-enter-active, .sheet-leave-active { transition: opacity 0.22s ease; }
.sheet-enter-active .csheet, .sheet-leave-active .csheet { transition: transform 0.26s cubic-bezier(.2,.8,.2,1); }
.sheet-enter-from, .sheet-leave-to { opacity: 0; }
.sheet-enter-from .csheet, .sheet-leave-to .csheet { transform: translateY(100%); }

.perfil__accent { color: var(--accent); font-weight: 700; }
.perfil__version { text-align: center; margin-top: 18px; padding-bottom: 8px; font-size: 11.5px; color: var(--c-text-ter); }
</style>
