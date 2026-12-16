/**
 * Helpers de formato y etiquetas — FUENTE ÚNICA.
 *
 * Existe porque estos helpers estaban copiados por toda la app y ya habían
 * DIVERGIDO entre sí:
 *   · `initials` tenía 3 implementaciones distintas (unas partían con
 *     split(' ') y otras con split(/\s+/), así que un nombre con doble
 *     espacio daba iniciales distintas según la pantalla).
 *   · `methodLabel` estaba en 4 pantallas y TODAS incompletas: ninguna
 *     cubría `facial`, `rfid_card` ni `pin_code`, que sí existen en el
 *     backend (AccessLog::METHODS) — se mostraba la llave cruda.
 *
 * Nuxt los auto-importa. No vuelvas a escribirlos en una pantalla.
 */

/** Iniciales para avatares. Tolera espacios de más y nombres vacíos. */
export function initials(name?: string | null): string {
  const parts = (name || '?').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return parts.map(w => w[0]).slice(0, 2).join('').toUpperCase()
}

/** Rol dentro de la unidad. Debe cubrir UnitMember::ROLES del backend. */
const ROLE_LABELS: Record<string, string> = {
  owner: 'Propietario',
  resident: 'Residente',
  family: 'Familiar',
  tenant: 'Inquilino',
}
export function roleLabel(role?: string | null): string {
  return ROLE_LABELS[role ?? ''] ?? 'Residente'
}

/**
 * Método de acceso. Cubre AccessLog::METHODS completo — si agregas uno en el
 * backend, agrégalo AQUÍ o la app mostrará la llave cruda.
 */
const METHOD_LABELS: Record<string, string> = {
  dynamic_qr:    'Código QR',
  invitation_qr: 'QR de invitación',
  numeric_code:  'Código numérico',
  manual_app:    'Apertura manual',
  rfid_card:     'Tarjeta',
  pin_code:      'PIN en portero',
  facial:        'Reconocimiento facial',
}
export function methodLabel(method?: string | null): string {
  return METHOD_LABELS[method ?? ''] ?? (method || 'Desconocido')
}

/** Tipo de evento de acceso. Cubre AccessLog::EVENT_TYPES. */
const EVENT_LABELS: Record<string, string> = {
  entry:         'Entrada',
  exit:          'Salida',
  access_denied: 'Acceso denegado',
  manual_open:   'Apertura remota',
  visitor_call:  'Llamada de visitante',
  ai_alert:      'Alerta de cámara',
}
export function eventLabel(event?: string | null): string {
  return EVENT_LABELS[event ?? ''] ?? (event || '—')
}

// ── Fechas ─────────────────────────────────────────────────────────
// Todo en es-MX. Se exponen variantes explícitas en vez de un `formatDate`
// con mil banderas: cada pantalla elige la que necesita y se lee mejor.

export function formatDate(value?: string | Date | null): string {
  const d = toDate(value)
  return d ? d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
}

export function formatDateLong(value?: string | Date | null): string {
  const d = toDate(value)
  return d ? d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) : ''
}

export function formatTime(value?: string | Date | null): string {
  const d = toDate(value)
  return d ? d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) : ''
}

export function formatDateTime(value?: string | Date | null): string {
  const d = toDate(value)
  if (!d) return ''
  return d.toLocaleDateString('es-MX', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

/** "Hoy · 14:30", "Ayer · 09:15" o la fecha. Para feeds. */
export function formatRelativeDay(value?: string | Date | null): string {
  const d = toDate(value)
  if (!d) return ''

  const hoy = new Date()
  const ayer = new Date(hoy)
  ayer.setDate(ayer.getDate() - 1)

  if (d.toDateString() === hoy.toDateString())  return `Hoy · ${formatTime(d)}`
  if (d.toDateString() === ayer.toDateString()) return `Ayer · ${formatTime(d)}`
  return formatDate(d)
}

export function formatMoney(amount?: number | null, currency = 'MXN'): string {
  if (amount == null) return '—'
  return new Intl.NumberFormat('es-MX', {
    style: 'currency', currency, minimumFractionDigits: 0,
  }).format(amount)
}

function toDate(value?: string | Date | null): Date | null {
  if (!value) return null
  const d = value instanceof Date ? value : new Date(value)
  return isNaN(d.getTime()) ? null : d
}
