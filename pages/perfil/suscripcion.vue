<template>
  <div>
    <AppPageHeader title="Suscripción" back-to="/perfil" />

    <main class="screen-body">
      <div v-if="loading" class="t-loading">
        <span class="material-symbols-outlined t-spin">progress_activity</span>
        Cargando tu suscripción…
      </div>

      <template v-else>
        <!-- Aviso de cobro fallido: lo más urgente que puede ver aquí. -->
        <section v-if="state.in_grace_period" class="t-block">
          <div class="t-alert t-alert--warn">
            <span class="material-symbols-outlined">error</span>
            <div>
              <div class="t-alert__title">No pudimos cobrar tu tarjeta</div>
              <div class="t-alert__text">
                Tu acceso sigue activo unos días más. Actualiza tu método de pago para no perderlo.
              </div>
            </div>
          </div>
        </section>

        <section v-else-if="justPaid" class="t-block">
          <div class="t-alert t-alert--ok">
            <span class="material-symbols-outlined">check_circle</span>
            <div>
              <div class="t-alert__title">¡Listo, ya estás suscrito!</div>
              <div class="t-alert__text">Si aún ves restricciones, recarga en unos segundos.</div>
            </div>
          </div>
        </section>

        <!-- ── Suscripción activa ─────────────────────────────── -->
        <section v-if="state.entitled" class="t-block">
          <div class="plan-card">
            <div class="plan-card__badge">
              <span class="material-symbols-outlined">workspace_premium</span>
              {{ statusLabel }}
            </div>
            <div class="plan-card__name">{{ state.plan?.name }}</div>
            <div class="plan-card__price">
              <span class="plan-card__amount">{{ formatMoney(state.plan?.amount) }}</span>
              <span class="plan-card__period">/ {{ periodShort(state.plan) }}</span>
            </div>
            <div v-if="state.current_period_end" class="plan-card__renewal">
              <span class="material-symbols-outlined">autorenew</span>
              {{ state.cancel_at_period_end ? 'Termina el' : 'Renueva el' }}
              {{ formatDateLong(state.current_period_end) }}
            </div>
          </div>
        </section>

        <!-- ── Sin suscripción: el muro ───────────────────────── -->
        <section v-else class="t-block">
          <div class="t-state">
            <span class="material-symbols-outlined t-state__icon">lock</span>
            <h2 class="t-state__title">Activa tu suscripción</h2>
            <p class="t-state__text">
              Necesitas un plan activo para abrir la puerta, generar tu QR, invitar visitas
              y ver las cámaras.
            </p>
          </div>
        </section>

        <!-- ── Planes disponibles ─────────────────────────────── -->
        <template v-if="!state.entitled">
          <section v-for="plan in payablePlans" :key="plan.code" class="t-block">
            <div class="t-section">
              <div class="t-section__title">{{ plan.name }}</div>
              <div class="sus__price">
                <span class="sus__amount">{{ formatMoney(plan.amount) }}</span>
                <span class="sus__period">/{{ periodShort(plan) }}</span>
              </div>
              <div v-if="plan.months_covered > 1" class="sus__equivalent">
                equivale a {{ formatMoney(Math.round(plan.monthly_equivalent_cents / 100)) }} al mes
              </div>
            </div>

            <div class="t-card t-list sus__features">
              <div v-if="plan.description" class="t-row">
                <span class="t-row__text"><span class="t-row__sub">{{ plan.description }}</span></span>
              </div>
              <div v-for="f in plan.features" :key="f" class="t-row">
                <span class="t-row__icon t-row__icon--accent">
                  <span class="material-symbols-outlined">check</span>
                </span>
                <span class="t-row__text"><span class="t-row__label">{{ featureLabel(f) }}</span></span>
              </div>
            </div>

            <button class="t-btn t-btn--primary sus__cta" :disabled="busy" @click="subscribe(plan.code)">
              <span class="material-symbols-outlined" :class="{ 't-spin': busy }">
                {{ busy ? 'progress_activity' : 'credit_card' }}
              </span>
              {{ busy ? 'Abriendo pago seguro…' : `Suscribirme por ${formatMoney(plan.amount)} / ${periodShort(plan)}` }}
            </button>
          </section>

          <section v-if="!payablePlans.length" class="t-block">
            <div class="t-state">
              <span class="material-symbols-outlined t-state__icon">sell</span>
              <p class="t-state__text">No hay planes disponibles por ahora. Contacta a la administración.</p>
            </div>
          </section>
        </template>

        <!-- ── Gestión (requiere cuenta en Stripe) ────────────── -->
        <section v-if="state.has_billing_account" class="t-block">
          <div class="t-section"><div class="t-section__title">Facturación</div></div>

          <div class="t-card t-list">
            <button class="t-row t-row--btn" :disabled="busy" @click="openPortal">
              <span class="t-row__icon"><span class="material-symbols-outlined">receipt_long</span></span>
              <span class="t-row__text">
                <span class="t-row__label">Método de pago y facturas</span>
                <span class="t-row__sub">Cambia tu tarjeta, descarga facturas o cancela desde el portal seguro de Stripe</span>
              </span>
              <span class="material-symbols-outlined t-row__chevron">open_in_new</span>
            </button>
          </div>
        </section>

        <!-- ── Historial ──────────────────────────────────────── -->
        <section v-if="payments.length" class="t-block t-block--last">
          <div class="t-section"><div class="t-section__title">Pagos recientes</div></div>

          <div class="t-card t-list">
            <a
              v-for="p in payments"
              :key="p.id"
              class="t-row"
              :class="{ 't-row--btn': p.hosted_invoice_url }"
              :href="p.hosted_invoice_url || undefined"
              target="_blank"
              rel="noopener"
            >
              <span class="t-row__icon" :class="p.status === 'paid' ? '' : 't-row__icon--danger'">
                <span class="material-symbols-outlined">{{ p.status === 'paid' ? 'check_circle' : 'error' }}</span>
              </span>
              <span class="t-row__text">
                <span class="t-row__label">{{ formatMoney(p.amount) }} {{ p.currency?.toUpperCase() }}</span>
                <span class="t-row__sub">
                  {{ p.status === 'paid' ? 'Pagado' : 'Rechazado' }} ·
                  {{ formatDateLong(p.paid_at || p.created_at) }}
                </span>
              </span>
              <span v-if="p.hosted_invoice_url" class="material-symbols-outlined t-row__chevron">chevron_right</span>
            </a>
          </div>
        </section>

        <section v-if="error" class="t-block t-block--last">
          <div class="t-alert t-alert--danger">
            <span class="material-symbols-outlined">error</span>
            <div>{{ error }}</div>
          </div>
        </section>
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'resident', middleware: 'auth' })

const api = useApi()
const route = useRoute()

const loading = ref(true)
const busy = ref(false)
const error = ref('')
const state = ref<any>({})
const plans = ref<any[]>([])
const payments = ref<any[]>([])

// Stripe nos devuelve aquí con ?checkout=success. El estado real llega por
// webhook, que puede tardar un instante — por eso el mensaje pide recargar
// en vez de afirmar que ya quedó.
const justPaid = computed(() => route.query.checkout === 'success')

// El plan 'free' representa "sin suscripción", no es contratable.
const payablePlans = computed(() => plans.value.filter(p => !p.free))

const statusLabel = computed(() => {
  if (state.value.cancel_at_period_end) return 'Cancelada'
  return state.value.status === 'trialing' ? 'Periodo de prueba' : 'Plan activo'
})

const FEATURE_LABELS: Record<string, string> = {
  invitations_unlimited:   'Invitaciones ilimitadas para visitantes',
  cameras_live:            'Cámaras en vivo',
  cameras_recordings:      'Acceso a grabaciones',
  access_history_extended: 'Historial de accesos completo',
  notifications_push:      'Notificaciones en tu teléfono',
}
function featureLabel(code: string) {
  return FEATURE_LABELS[code] ?? code
}

function formatMoney(amount?: number) {
  if (amount == null) return '—'
  return new Intl.NumberFormat('es-MX', {
    style: 'currency', currency: 'MXN', minimumFractionDigits: 0,
  }).format(amount)
}

// El periodo en corto, para ponerlo después del precio.
//
// Antes esto era un ternario sobre `interval`, que solo distinguía mes de año.
// Un plan trimestral es `interval: month` con `interval_count: 3`, así que
// decía "/mes" y cobraba tres. El API ya manda `period_label` calculado; esto
// solo lo acorta para que quepa al lado del monto.
function periodShort(plan?: any) {
  if (!plan) return 'mes'
  const meses = plan.months_covered ?? (plan.interval === 'year' ? 12 : 1)
  if (meses === 1)  return 'mes'
  if (meses === 12) return 'año'
  return `${meses} meses`
}

async function load() {
  loading.value = true
  try {
    const [billing, planList] = await Promise.all([
      api.get<{ data: any }>('/api/v1/billing'),
      api.get<{ data: any[] }>('/api/v1/billing/plans'),
    ])
    state.value = billing.data
    plans.value = planList.data

    // El historial solo existe si alguna vez hubo cobro.
    if (state.value.has_billing_account) {
      const res = await api.get<{ data: any[] }>('/api/v1/billing/payments')
      payments.value = res.data
    }
  } catch (e: any) {
    error.value = e.message || 'No pudimos cargar tu suscripción'
  } finally {
    loading.value = false
  }
}

async function subscribe(planCode: string) {
  busy.value = true
  error.value = ''
  try {
    const res = await api.post<{ data: { url: string } }>('/api/v1/billing/checkout-session', {
      plan_code: planCode,
      success_url: `${window.location.origin}/perfil/suscripcion?checkout=success`,
      cancel_url:  `${window.location.origin}/perfil/suscripcion?checkout=cancel`,
    })
    // Checkout hospedado por Stripe: la plataforma nunca ve la tarjeta.
    window.location.href = res.data.url
  } catch (e: any) {
    error.value = e.message || 'No pudimos abrir el pago'
    busy.value = false
  }
}

async function openPortal() {
  busy.value = true
  error.value = ''
  try {
    const res = await api.post<{ data: { url: string } }>('/api/v1/billing/portal-session', {
      return_url: `${window.location.origin}/perfil/suscripcion`,
    })
    window.location.href = res.data.url
  } catch (e: any) {
    error.value = e.message || 'No pudimos abrir el portal de facturación'
    busy.value = false
  }
}

onMounted(load)
</script>

<style scoped lang="scss">
/* Solo la tarjeta del plan activo, que es la pieza destacada de esta pantalla.
   Todo lo demás sale de los primitivos t-* de main.scss. */
.plan-card {
  background: linear-gradient(135deg, var(--accent) 0%, var(--primary-dark) 100%);
  border-radius: 13px;
  padding: 22px;
  color: #fff;
}
.plan-card__badge {
  display: inline-flex; align-items: center; gap: 6px;
  background: rgba(255, 255, 255, 0.2); padding: 4px 11px; border-radius: 999px;
  font-size: 12px; font-weight: 700; margin-bottom: 14px;
  .material-symbols-outlined { font-size: 15px; }
}
.plan-card__name { font-size: 20px; font-weight: 800; letter-spacing: -0.3px; margin-bottom: 6px; }
.plan-card__price { display: flex; align-items: baseline; gap: 5px; margin-bottom: 12px; }
.plan-card__amount { font-size: 38px; font-weight: 800; letter-spacing: -1px; }
.plan-card__period { font-size: 14px; opacity: 0.75; }
.plan-card__renewal {
  display: flex; align-items: center; gap: 6px; font-size: 12.5px; opacity: 0.82;
  .material-symbols-outlined { font-size: 16px; }
}

.sus__price { display: flex; align-items: baseline; gap: 3px; white-space: nowrap; }
.sus__amount { font-size: 20px; font-weight: 800; color: var(--c-text); letter-spacing: -0.4px; }
.sus__period { font-size: 12.5px; color: var(--c-text-sec); }
/* Prepagar solo se ve como ahorro si se enseña contra qué comparar. */
.sus__equivalent { font-size: 12px; color: var(--c-text-sec); text-align: right; margin-top: 2px; }
.sus__features { margin-bottom: 12px; }
</style>
