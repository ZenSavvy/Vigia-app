<template>
  <div class="screen--narrow">
    <!-- ── Header con progreso ──────────────────────── -->
    <header class="vheader">
      <div class="vheader__row">
        <button class="vheader__back" @click="back">
          <span class="material-symbols-outlined">chevron_left</span>
        </button>
        <div class="vheader__titles">
          <div class="vheader__title">{{ steps[step].title }}</div>
          <div class="vheader__hint">{{ steps[step].hint }}</div>
        </div>
        <span class="vheader__count">{{ step + 1 }} de {{ steps.length }}</span>
      </div>
      <div class="vheader__bars">
        <div v-for="(s, i) in steps" :key="s.key" class="vheader__bar" :class="{ 'vheader__bar--on': i <= step }" />
      </div>
    </header>

    <main class="vbody">
      <!-- ── Pase en vivo ───────────────────────────── -->
      <div class="pass">
        <div class="pass__band">
          <div class="pass__bandtop">
            <span class="pass__eyebrow">Pase de visitante</span>
            <span class="pass__state"><span class="pass__statedot" /> Borrador</span>
          </div>
          <div class="pass__who">
            <div class="pass__avatar">
              <template v-if="form.visitor_name.trim()">{{ initials(form.visitor_name) }}</template>
              <span v-else class="material-symbols-outlined">person</span>
            </div>
            <div class="pass__whotext">
              <div class="pass__name" :class="{ 'pass__name--empty': !form.visitor_name.trim() }">{{ form.visitor_name.trim() || 'Sin nombre' }}</div>
              <div class="pass__dest">Destino · {{ unitLabel }}</div>
            </div>
          </div>
        </div>
        <div class="pass__notch pass__notch--left" />
        <div class="pass__notch pass__notch--right" />
        <div class="pass__stub">
          <div class="pass__stubcol">
            <div class="pass__stublabel">Válido hasta</div>
            <div class="pass__stubval">{{ validLabel }}</div>
          </div>
          <div class="pass__stubdiv" />
          <div class="pass__stubcol">
            <div class="pass__stublabel">Entradas</div>
            <div class="pass__stubval">{{ entriesLabel }}</div>
          </div>
        </div>
      </div>

      <!-- ── Paso 1: ¿Quién? ────────────────────────── -->
      <div v-if="step === 0" :key="'s0'" class="vstep">
        <template v-if="frecuentes.length">
          <div class="vfield-label">Frecuentes</div>
          <div class="freq-grid">
            <button
              v-for="f in frecuentes"
              :key="f.name"
              class="freq"
              :class="{ 'freq--on': form.visitor_name.trim().toLowerCase() === f.name.toLowerCase() }"
              @click="form.visitor_name = f.name"
            >
              <span class="freq__avatar">{{ initials(f.name) }}</span>
              <span class="freq__text">
                <span class="freq__name">{{ f.name.split(' ')[0] }}</span>
                <span class="freq__tag">{{ f.tag }}</span>
              </span>
            </button>
          </div>
        </template>

        <div class="vfield-label">{{ frecuentes.length ? 'O escribe el nombre' : 'Nombre del visitante' }}</div>
        <div class="vinput">
          <span class="material-symbols-outlined">person</span>
          <input v-model="form.visitor_name" placeholder="Ej. Juan Pérez" >
          <button v-if="form.visitor_name" class="vinput__clear" @click="form.visitor_name = ''">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
      </div>

      <!-- ── Paso 2: ¿Cuándo? ───────────────────────── -->
      <div v-else-if="step === 1" :key="'s1'" class="vstep">
        <div class="vfield-label">¿Cuándo llega?</div>
        <div class="when-toggle">
          <button :class="['when-btn', startMode === 'now' ? 'when-btn--on' : '']" @click="startMode = 'now'">
            <span class="material-symbols-outlined">lock_open</span> Llega ahora
          </button>
          <button :class="['when-btn', startMode === 'sched' ? 'when-btn--on' : '']" @click="startMode = 'sched'">
            <span class="material-symbols-outlined">event</span> Programar
          </button>
        </div>
        <input v-if="startMode === 'sched'" v-model="startDate" type="datetime-local" class="vdatetime">

        <div class="vfield-label" style="margin-top:22px;">¿Por cuánto tiempo?</div>
        <div class="dur-grid">
          <button
            v-for="(d, i) in durations"
            :key="d.label"
            :class="['dur', i === durIdx ? 'dur--on' : '']"
            @click="durIdx = i"
          >
            <span class="material-symbols-outlined">{{ d.icon }}</span>
            <span class="dur__label">{{ d.label }}</span>
          </button>
        </div>
        <input v-if="durations[durIdx].custom" v-model="customDate" type="datetime-local" class="vdatetime" style="margin-top:11px;">
      </div>

      <!-- ── Paso 3: ¿Cómo? ─────────────────────────── -->
      <div v-else :key="'s2'" class="vstep">
        <div class="vfield-label">¿Cuántas veces puede entrar?</div>
        <div class="entry-grid">
          <button :class="['entry', entryMode === 'once' ? 'entry--on' : '']" @click="entryMode = 'once'">
            <span class="entry__icon"><span class="material-symbols-outlined">lock</span></span>
            <span class="entry__title">Una vez</span>
            <span class="entry__sub">El pase se cierra al entrar</span>
          </button>
          <button :class="['entry', entryMode === 'multi' ? 'entry--on' : '']" @click="entryMode = 'multi'">
            <span class="entry__icon"><span class="material-symbols-outlined">repeat</span></span>
            <span class="entry__title">Varias veces</span>
            <span class="entry__sub">Tú defines cuántas</span>
          </button>
        </div>
        <div v-if="entryMode === 'multi'" class="stepper">
          <button class="stepper__btn" @click="count = Math.max(2, count - 1)">
            <span class="material-symbols-outlined">remove</span>
          </button>
          <div class="stepper__val">
            <div class="stepper__num">{{ count }}</div>
            <div class="stepper__lbl">Entradas</div>
          </div>
          <button class="stepper__btn" @click="count = Math.min(20, count + 1)">
            <span class="material-symbols-outlined">add</span>
          </button>
        </div>

        <div class="vfield-label" style="margin-top:22px;">Motivo · opcional</div>
        <div class="vinput">
          <span class="material-symbols-outlined">edit</span>
          <input v-model="form.reason" placeholder="Ej. Cumpleaños, mantenimiento…">
        </div>

        <p v-if="error" class="verror">{{ error }}</p>
      </div>
    </main>

    <!-- ── Footer sticky ───────────────────────────── -->
    <footer class="vfooter">
      <button class="vfooter__cta" :disabled="!canNext || loading" @click="next">
        <span v-if="loading" class="material-symbols-outlined spin">progress_activity</span>
        <template v-else-if="isLast">
          <span class="material-symbols-outlined">verified</span> Crear pase
        </template>
        <template v-else>
          Continuar <span class="material-symbols-outlined">chevron_right</span>
        </template>
      </button>
      <div v-if="!canNext && step === 0" class="vfooter__note">Escribe un nombre para continuar</div>
    </footer>

    <!-- ── Pase final ──────────────────────────────── -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="created" class="final">
          <div class="final__scroll">
            <div class="final__check"><span class="material-symbols-outlined">check</span></div>
            <div class="final__title">¡Pase creado!</div>
            <div class="final__sub">Comparte el QR o el código para que pueda ingresar</div>

            <div class="ticket">
              <div class="ticket__band">
                <span class="ticket__eyebrow">Pase de visitante</span>
                <div class="ticket__name">{{ form.visitor_name }}</div>
                <div class="ticket__dest">Destino · {{ unitLabel }}{{ form.reason ? ` · ${form.reason}` : '' }}</div>
              </div>
              <div class="ticket__notch ticket__notch--left" />
              <div class="ticket__notch ticket__notch--right" />
              <div class="ticket__stub">
                <div v-if="qrBlobSrc" class="ticket__qr">
                  <img :src="qrBlobSrc" alt="QR del pase" >
                </div>
                <div class="ticket__codelabel">Código de acceso</div>
                <div class="ticket__code">{{ accessCode }}</div>
                <div class="ticket__meta">
                  <div class="ticket__metacol">
                    <div class="ticket__metalabel">Válido hasta</div>
                    <div class="ticket__metaval">{{ validLabel }}</div>
                  </div>
                  <div class="ticket__metadiv" />
                  <div class="ticket__metacol">
                    <div class="ticket__metalabel">Entradas</div>
                    <div class="ticket__metaval">{{ entriesLabel }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="final__actions">
            <button class="final__done" @click="finish">Listo</button>
            <button class="final__share" @click="shareCode">
              <span class="material-symbols-outlined">ios_share</span> Compartir pase
            </button>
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

const unitLabel = computed(() => {
  const u = authStore.currentUnit
  if (!u) return 'Mi unidad'
  return u.building ? `${u.building} · Depto ${u.unit_number}` : `Depto ${u.unit_number}`
})

const pad = (n: number) => String(n).padStart(2, '0')
const steps = [
  { key: 'who', title: '¿Quién viene?', hint: 'Elige un frecuente o escribe el nombre' },
  { key: 'when', title: '¿Cuándo y cuánto?', hint: 'Define la ventana de acceso' },
  { key: 'how', title: '¿Cómo entra?', hint: 'Una visita o varias entradas' },
]
const durations = [
  { label: '2 horas', h: 2, icon: 'schedule' },
  { label: '4 horas', h: 4, icon: 'schedule' },
  { label: '8 horas', h: 8, icon: 'schedule' },
  { label: 'Todo el día', h: 24, icon: 'event' },
  { label: '3 días', h: 72, icon: 'event' },
  { label: 'Personalizar', custom: true, icon: 'edit_calendar' },
] as Array<{ label: string; h?: number; icon: string; custom?: boolean }>

const step = ref(0)
const form = reactive({ visitor_name: '', reason: '' })
const startMode = ref<'now' | 'sched'>('now')
const startDate = ref('')
const durIdx = ref(1)
const customDate = ref('')
const entryMode = ref<'once' | 'multi'>('once')
const count = ref(3)

const frecuentes = ref<Array<{ name: string; tag: string }>>([])

// ── Cálculo de fechas ──
const fromDate = computed(() => (startMode.value === 'sched' && startDate.value ? new Date(startDate.value) : new Date()))
const validUntilDate = computed(() => {
  const d = durations[durIdx.value]
  if (d.custom) return customDate.value ? new Date(customDate.value) : null
  return new Date(fromDate.value.getTime() + (d.h || 0) * 3600 * 1000)
})
function fmtDay(d: Date) {
  const t = new Date(); const tm = new Date(Date.now() + 86400000)
  if (d.toDateString() === t.toDateString()) return 'Hoy'
  if (d.toDateString() === tm.toDateString()) return 'Mañana'
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })
}
function fmtTime(d: Date) {
  let h = d.getHours(); const m = pad(d.getMinutes())
  const ap = h < 12 ? 'a.m.' : 'p.m.'; h = h % 12 || 12
  return `${h}:${m} ${ap}`
}
const validLabel = computed(() => validUntilDate.value ? `${fmtDay(validUntilDate.value)}, ${fmtTime(validUntilDate.value)}` : 'Elige fecha')
const entriesLabel = computed(() => entryMode.value === 'once' ? '1 entrada' : `${count.value} entradas`)

const validSteps = computed(() => [
  form.visitor_name.trim().length > 0,
  !!validUntilDate.value && (startMode.value !== 'sched' || !!startDate.value),
  true,
])
const canNext = computed(() => validSteps.value[step.value])
const isLast = computed(() => step.value === steps.length - 1)

// ── Estado de creación ──
const loading = ref(false)
const error = ref('')
const created = ref(false)
const accessCode = ref('')
const qrImageUrl = ref('')
const { src: qrBlobSrc } = useAuthImage(qrImageUrl)

function back() {
  if (step.value > 0) step.value--
  else router.back()
}
async function next() {
  if (!canNext.value) return
  if (isLast.value) await handleCreate()
  else step.value++
}

async function handleCreate() {
  error.value = ''
  const communityId = authStore.currentMembership?.community_id
  const unitId = authStore.currentMembership?.unit_id
  if (!communityId || !unitId) { error.value = 'No tienes una unidad activa'; return }

  // Calcular fechas FRESCAS aquí (no del computed cacheado): para "Llega ahora"
  // esto garantiza que valid_from sea el instante real del envío, no el momento
  // en que se abrió el formulario.
  const dur = durations[durIdx.value]
  // "Llega ahora": restamos 2 min de gracia para que el pase sea válido al
  // instante (cubre la sincronización cloud→portero y micro-desfases de reloj).
  const NOW_GRACE_MS = 2 * 60 * 1000
  const from = (startMode.value === 'sched' && startDate.value)
    ? new Date(startDate.value)
    : new Date(Date.now() - NOW_GRACE_MS)
  const until = dur.custom
    ? (customDate.value ? new Date(customDate.value) : null)
    : new Date(from.getTime() + (dur.h || 0) * 3600 * 1000)
  if (!until) { error.value = 'Elige una fecha de fin válida'; return }
  if (until <= from) { error.value = 'La fecha de fin debe ser posterior al inicio'; return }

  loading.value = true
  try {
    const maxUses = entryMode.value === 'once' ? 1 : count.value
    const res = await api.post<{ data: any; access_code: string; qr_image_url?: string }>(
      `/api/v1/communities/${communityId}/invitations`,
      {
        data: {
          unit_id: unitId,
          type: 'numeric',
          visitor_name: form.visitor_name.trim(),
          reason: form.reason.trim() || undefined,
          valid_from: from.toISOString(),
          valid_until: until.toISOString(),
          single_use: maxUses === 1,
          max_uses: maxUses,
        },
      },
    )
    accessCode.value = res.access_code || res.data?.code || ''
    qrImageUrl.value = res.qr_image_url || res.data?.qr_image_url || ''
    created.value = true
  } catch (e: any) {
    error.value = e?.message || 'No se pudo crear el pase'
    toast.error(error.value)
  } finally {
    loading.value = false
  }
}

async function shareCode() {
  const text = `Acceso para ${form.visitor_name}:\nCódigo: ${accessCode.value}\nVálido hasta ${validLabel.value}`
  try {
    if (navigator.share) await navigator.share({ title: `Acceso para ${form.visitor_name}`, text })
    else { await navigator.clipboard.writeText(accessCode.value); toast.success('Copiado') }
  } catch { /* cancelado */ }
}

function finish() {
  created.value = false
  router.push('/invitaciones')
}

onMounted(async () => {
  const communityId = authStore.currentMembership?.community_id
  if (!communityId) return
  try {
    const res = await api.get<{ data: any[] }>(`/api/v1/communities/${communityId}/invitations`)
    const seen = new Set<string>()
    const freq: Array<{ name: string; tag: string }> = []
    for (const inv of res.data) {
      const name = (inv.visitor_name || '').trim()
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase())
        freq.push({ name, tag: inv.reason || 'Visita' })
      }
      if (freq.length >= 4) break
    }
    frecuentes.value = freq
  } catch { /* sin frecuentes */ }
})
</script>

<style scoped lang="scss">
/* ── Header ── */
.vheader {
  position: sticky; top: 0; z-index: 30;
  padding-top: calc(env(safe-area-inset-top) + 14px);
  background: var(--c-header-bg); backdrop-filter: blur(20px) saturate(180%); -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-bottom: 1px solid var(--c-border);
}
.vheader__row { display: flex; align-items: center; gap: 12px; padding: 8px 16px 6px; }
.vheader__back {
  width: 40px; height: 40px; border-radius: 999px; flex-shrink: 0; background: var(--c-chip); border: 1px solid var(--c-border);
  display: flex; align-items: center; justify-content: center; cursor: pointer;
  .material-symbols-outlined { font-size: 22px; color: var(--c-text); }
}
.vheader__titles { flex: 1; min-width: 0; }
.vheader__title { font-size: 17px; font-weight: 800; color: var(--c-text); letter-spacing: -0.3px; }
.vheader__hint { font-size: 12.5px; color: var(--c-text-sec); font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vheader__count { font-size: 12.5px; font-weight: 700; color: var(--c-text-sec); flex-shrink: 0; }
.vheader__bars { display: flex; gap: 6px; padding: 0 16px 12px; }
.vheader__bar { flex: 1; height: 4px; border-radius: 999px; background: var(--c-border-2); transition: background 0.3s; &--on { background: var(--accent); } }

/* ── Body ── */
.vbody { padding: 16px 16px 120px; }

/* ── Pase en vivo ── */
.pass { position: relative; border-radius: 16px; overflow: hidden; box-shadow: 0 12px 30px rgba(0, 0, 0, 0.12); margin-bottom: 22px; }
.pass__band { background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 80%, black)); padding: 15px 18px 17px; color: #fff; }
.pass__bandtop { display: flex; align-items: center; justify-content: space-between; }
.pass__eyebrow { font-size: 10.5px; font-weight: 800; letter-spacing: 1.4px; text-transform: uppercase; opacity: 0.9; }
.pass__state { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: rgba(255, 255, 255, 0.22); }
.pass__statedot { width: 6px; height: 6px; border-radius: 999px; background: #fff; opacity: 0.55; }
.pass__who { display: flex; align-items: center; gap: 13px; margin-top: 14px; }
.pass__avatar {
  width: 46px; height: 46px; border-radius: 9px; background: rgba(255, 255, 255, 0.2); display: flex; align-items: center; justify-content: center;
  font-size: 17px; font-weight: 800; flex-shrink: 0; .material-symbols-outlined { font-size: 22px; }
}
.pass__whotext { min-width: 0; }
.pass__name { font-size: 18px; font-weight: 800; letter-spacing: -0.3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; &--empty { opacity: 0.6; } }
.pass__dest { font-size: 12.5px; font-weight: 500; opacity: 0.85; margin-top: 1px; }
.pass__notch { position: absolute; width: 16px; height: 16px; border-radius: 999px; background: var(--app-bg); top: calc(15px + 17px + 14px + 46px + 17px - 8px); &--left { left: -8px; } &--right { right: -8px; } }
.pass__stub { background: var(--c-surface); border-top: 2px dashed var(--c-border-2); padding: 13px 18px; display: flex; gap: 18px; }
.pass__stubcol { flex: 1; }
.pass__stublabel { font-size: 9.5px; font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase; color: var(--c-text-ter); }
.pass__stubval { font-size: 13.5px; font-weight: 700; color: var(--c-text); margin-top: 2px; }
.pass__stubdiv { width: 1px; background: var(--c-border); }

/* ── Steps ── */
.vstep { animation: stepin 0.28s cubic-bezier(.2, .9, .3, 1); }
@keyframes stepin { from { opacity: 0; transform: translateX(12px); } to { opacity: 1; transform: none; } }
.vfield-label { font-size: 11px; font-weight: 800; letter-spacing: 0.7px; text-transform: uppercase; color: var(--c-text-sec); margin-bottom: 10px; }

.freq-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 22px; }
.freq {
  display: flex; align-items: center; gap: 11px; padding: 11px 12px; border-radius: 11px; cursor: pointer; text-align: left;
  background: var(--c-surface); border: 1.5px solid var(--c-border); box-shadow: var(--c-shadow); transition: all 0.14s;
  &--on { background: color-mix(in srgb, var(--accent) 8%, transparent); border-color: var(--accent); box-shadow: none; }
}
.freq__avatar {
  width: 38px; height: 38px; border-radius: 11px; flex-shrink: 0; display: flex; align-items: center; justify-content: center;
  font-size: 14.5px; font-weight: 800; color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent);
}
.freq--on .freq__avatar { color: #fff; background: var(--accent); }
.freq__text { min-width: 0; }
.freq__name { display: block; font-size: 13.5px; font-weight: 700; color: var(--c-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.freq__tag { display: block; font-size: 11.5px; color: var(--c-text-sec); }

.vinput {
  display: flex; align-items: center; gap: 13px; padding: 15px 16px; border-radius: 12px;
  background: var(--c-surface); border: 1px solid var(--c-border); box-shadow: var(--c-shadow);
  > .material-symbols-outlined { font-size: 21px; color: var(--c-text-sec); }
  input { width: 100%; border: none; outline: none; background: transparent; color: var(--c-text); font-size: 16px; font-weight: 600; font-family: inherit; &::placeholder { color: var(--c-text-ter); font-weight: 500; } }
}
.vinput__clear {
  border: none; background: var(--c-chip); width: 26px; height: 26px; border-radius: 999px; display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0;
  .material-symbols-outlined { font-size: 15px; color: var(--c-text-sec); }
}

.when-toggle { display: flex; gap: 10px; }
.when-btn {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; height: 50px; border-radius: 10px; cursor: pointer;
  background: var(--c-surface); border: 1.5px solid var(--c-border); color: var(--c-text); font-size: 14.5px; font-weight: 700; box-shadow: var(--c-shadow); transition: all 0.14s;
  .material-symbols-outlined { font-size: 18px; color: var(--c-text-sec); }
  &--on { background: color-mix(in srgb, var(--accent) 8%, transparent); border-color: var(--accent); color: var(--accent); box-shadow: none; .material-symbols-outlined { color: var(--accent); } }
}
.vdatetime {
  margin-top: 8px; width: 100%; padding: 13px 14px; border-radius: 9px; border: 1px solid var(--c-border-2);
  background: var(--c-surface); color: var(--c-text); font-size: 14.5px; font-family: inherit; outline: none;
}

.dur-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 9px; }
.dur {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: 13px 4px; border-radius: 10px; cursor: pointer;
  background: var(--c-surface); border: 1.5px solid var(--c-border); color: var(--c-text); box-shadow: var(--c-shadow); transition: all 0.14s;
  .material-symbols-outlined { font-size: 19px; color: var(--c-text-sec); }
  &__label { font-size: 12.5px; font-weight: 700; text-align: center; line-height: 1.1; }
  &--on {
    background: var(--accent); border-color: var(--accent); color: #fff;
    box-shadow: 0 4px 14px color-mix(in srgb, var(--accent) 27%, transparent);
    .material-symbols-outlined { color: #fff; }
  }
}

.entry-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 11px; }
.entry {
  text-align: left; padding: 14px; border-radius: 12px; cursor: pointer;
  background: var(--c-surface); border: 1.5px solid var(--c-border); box-shadow: var(--c-shadow); transition: all 0.14s;
  &--on { background: color-mix(in srgb, var(--accent) 8%, transparent); border-color: var(--accent); box-shadow: none; }
  &__icon {
    width: 36px; height: 36px; border-radius: 10px; background: var(--c-chip); display: flex; align-items: center; justify-content: center; margin-bottom: 10px;
    .material-symbols-outlined { font-size: 18px; color: var(--c-text-sec); }
  }
  &--on &__icon { background: var(--accent); .material-symbols-outlined { color: #fff; } }
  &__title { display: block; font-size: 14.5px; font-weight: 700; color: var(--c-text); }
  &--on &__title { color: var(--accent); }
  &__sub { display: block; font-size: 12px; color: var(--c-text-sec); margin-top: 2px; line-height: 1.3; }
}
.stepper { display: flex; align-items: center; justify-content: space-between; margin-top: 11px; padding: 10px; border-radius: 10px; background: var(--c-surface); border: 1px solid var(--c-border); }
.stepper__btn {
  width: 46px; height: 46px; border-radius: 9px; border: 1px solid var(--c-border-2); background: var(--c-chip); cursor: pointer; display: flex; align-items: center; justify-content: center;
  .material-symbols-outlined { font-size: 20px; color: var(--c-text); }
}
.stepper__val { text-align: center; }
.stepper__num { font-size: 26px; font-weight: 800; color: var(--accent); line-height: 1; }
.stepper__lbl { font-size: 10px; font-weight: 800; letter-spacing: 0.9px; color: var(--c-text-sec); text-transform: uppercase; margin-top: 3px; }

.verror { margin-top: 14px; font-size: 13px; color: var(--c-danger); text-align: center; }

/* ── Footer ── */
/* Barra de borde a borde; el botón se queda al ancho del formulario. Antes la
   barra entera medía 480px y en escritorio flotaba como un recorte. */
.vfooter {
  position: fixed; bottom: 0; left: 0; right: 0; z-index: 250;
  padding: 12px 16px calc(14px + env(safe-area-inset-bottom));
  background: var(--c-nav-bg); backdrop-filter: blur(20px) saturate(180%); -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-top: 1px solid var(--c-border);
}
.vfooter > * { max-width: 640px; margin-inline: auto; }
.vfooter__cta {
  width: 100%; height: 54px; border-radius: 12px; border: none; cursor: pointer;
  background: var(--accent); color: #fff; font-size: 16.5px; font-weight: 800;
  display: flex; align-items: center; justify-content: center; gap: 9px;
  box-shadow: 0 6px 18px color-mix(in srgb, var(--accent) 28%, transparent);
  .material-symbols-outlined { font-size: 21px; }
  &:disabled { background: var(--c-chip); color: var(--c-text-ter); box-shadow: none; cursor: not-allowed; }
}
.vfooter__note { text-align: center; font-size: 12.5px; color: var(--c-text-ter); margin-top: 8px; }

/* ── Pase final ── */
.final { position: fixed; inset: 0; z-index: 600; background: var(--app-bg); display: flex; flex-direction: column; }
.final__scroll { flex: 1; overflow-y: auto; padding: calc(env(safe-area-inset-top) + 48px) 22px 22px; display: flex; flex-direction: column; align-items: center; }
.final__check {
  width: 64px; height: 64px; border-radius: 999px; background: var(--c-success-bg); display: flex; align-items: center; justify-content: center;
  animation: pop 0.4s cubic-bezier(.2, .9, .3, 1);
  .material-symbols-outlined { font-size: 34px; color: var(--c-success); }
}
@keyframes pop { from { transform: scale(0.5); opacity: 0; } to { transform: scale(1); opacity: 1; } }
.final__title { font-size: 21px; font-weight: 800; color: var(--c-text); letter-spacing: -0.3px; margin-top: 14px; }
.final__sub { font-size: 13.5px; color: var(--c-text-sec); margin-top: 4px; text-align: center; }

.ticket { width: 100%; max-width: 320px; margin-top: 22px; border-radius: 17px; overflow: hidden; box-shadow: 0 16px 40px rgba(0, 0, 0, 0.15); position: relative; }
.ticket__band { background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 80%, black)); color: #fff; padding: 20px 22px; }
.ticket__eyebrow { font-size: 10.5px; font-weight: 800; letter-spacing: 1.4px; text-transform: uppercase; opacity: 0.9; }
.ticket__name { font-size: 23px; font-weight: 800; letter-spacing: -0.4px; margin-top: 8px; }
.ticket__dest { font-size: 13px; opacity: 0.88; margin-top: 2px; }
.ticket__notch { position: absolute; width: 20px; height: 20px; border-radius: 999px; background: var(--app-bg); top: 104px; &--left { left: -10px; } &--right { right: -10px; } }
.ticket__stub { background: var(--c-surface); border-top: 2px dashed var(--c-border-2); padding: 22px 22px 24px; display: flex; flex-direction: column; align-items: center; }
.ticket__qr { padding: 12px; border-radius: 12px; background: #fff; border: 1px solid var(--c-border-2); img { display: block; width: 150px; height: 150px; object-fit: contain; } }
.ticket__codelabel { margin-top: 14px; font-size: 11px; font-weight: 800; letter-spacing: 0.8px; color: var(--c-text-sec); text-transform: uppercase; }
.ticket__code { font-size: 26px; font-weight: 800; color: var(--c-text); letter-spacing: 4px; font-variant-numeric: tabular-nums; margin-top: 2px; }
.ticket__meta { display: flex; width: 100%; gap: 16px; margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--c-border); }
.ticket__metacol { flex: 1; }
.ticket__metalabel { font-size: 9.5px; font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase; color: var(--c-text-ter); }
.ticket__metaval { font-size: 13.5px; font-weight: 700; color: var(--c-text); margin-top: 2px; }
.ticket__metadiv { width: 1px; background: var(--c-border); }

.final__actions {
  flex-shrink: 0; display: flex; gap: 11px; padding: 12px 16px calc(30px + env(safe-area-inset-bottom));
  background: var(--c-nav-bg); backdrop-filter: blur(20px) saturate(180%); border-top: 1px solid var(--c-border);
}
.final__done { flex: 1; height: 52px; border-radius: 11px; border: 1px solid var(--c-border-2); background: var(--c-surface); color: var(--c-text); font-size: 15px; font-weight: 700; cursor: pointer; }
.final__share {
  flex: 1.5; height: 52px; border-radius: 11px; border: none; background: var(--accent); color: #fff; font-size: 15px; font-weight: 800;
  display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; box-shadow: 0 4px 14px color-mix(in srgb, var(--accent) 28%, transparent);
  .material-symbols-outlined { font-size: 18px; }
}

.spin { display: inline-block; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
