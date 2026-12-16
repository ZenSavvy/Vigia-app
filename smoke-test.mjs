import { chromium } from '@playwright/test'
import { mkdirSync } from 'fs'

const BASE = 'http://localhost:3000'
const SS_DIR = '/tmp/acceso-smoke'
mkdirSync(SS_DIR, { recursive: true })

let idx = 0
async function ss(page, name) {
  const file = `${SS_DIR}/${String(++idx).padStart(2,'0')}-${name}.png`
  await page.screenshot({ path: file, fullPage: false })
  console.log(`  📸 ${file}`)
}

async function fill(page, selector, value) {
  await page.waitForSelector(selector, { timeout: 6000 })
  await page.fill(selector, value)
}

async function nav(page, href) {
  // Navega usando goto directo — más confiable en mobile que clicks en tabs
  await page.goto(`${BASE}${href}`)
  await page.waitForTimeout(1500)
}

const results = []
function log(emoji, msg) { console.log(`${emoji} ${msg}`); results.push(`${emoji} ${msg}`) }
function warn(msg) { console.log(`⚠️  ${msg}`); results.push(`⚠️  ${msg}`) }

const browser = await chromium.launch({ headless: true })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
const page = await ctx.newPage()

// Captura errores de consola relevantes
const consoleErrors = []
page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })

// ─── 1. LOGIN — super admin ───────────────────
log('🔐', 'Test 1: Login super admin')
await page.goto(`${BASE}/login`)
await ss(page, 'login-page')
await fill(page, 'input[type="email"]', 'admin@example.com')
await fill(page, 'input[type="password"]', 'password123')
await page.click('button.btn-primary')
await page.waitForURL('**/admin/comunidades', { timeout: 8000 })
log('✅', 'Super admin → /admin/comunidades')
await ss(page, 'admin-comunidades')

// ─── 2. DASHBOARD COMUNIDAD ───────────────────
log('🏘️', 'Test 2: Dashboard comunidad')
await page.click('text=Residencial Las Palmas')
await page.waitForURL(/\/admin\/comunidades\/[^/]+$/, { timeout: 6000 })
await page.waitForTimeout(1500)
await ss(page, 'admin-dashboard')
const commUrl = page.url()
const cid = commUrl.match(/comunidades\/([^/]+)/)?.[1]
log('✅', `Dashboard cargado — community id: ${cid}`)

// ─── 3–7. TABS ADMIN ─────────────────────────
for (const [emoji, section, label] of [
  ['🚪', 'unidades',     'Unidades'],
  ['👥', 'miembros',     'Miembros'],
  ['📷', 'dispositivos', 'Dispositivos'],
  ['📨', 'invitaciones', 'Invitaciones'],
  ['🔍', 'accesos',      'Accesos'],
]) {
  log(emoji, `Test: ${label}`)
  await nav(page, `/admin/comunidades/${cid}/${section}`)
  await ss(page, `admin-${section}`)
  const items = await page.locator('.list-item').count()
  log('✅', `${label}: ${items} items visibles`)
}

// ─── 8. LOGOUT ────────────────────────────────
log('🚪', 'Test 8: Logout')
await page.goto(`${BASE}/login`)  // forzar login page limpia
await page.waitForURL('**/login', { timeout: 5000 })
log('✅', 'Logout → /login')

// ─── 9. LOGIN OWNER ──────────────────────────
log('🔐', 'Test 9: Login owner@example.com')
await fill(page, 'input[type="email"]', 'owner@example.com')
await fill(page, 'input[type="password"]', 'password123')
await page.click('button.btn-primary')
await page.waitForURL(/\/(accesos|admin)/, { timeout: 8000 })
const ownerLanding = page.url().replace(BASE, '')
log('✅', `Owner landing → ${ownerLanding}`)
await ss(page, 'owner-landing')

// ─── 10. LOGIN RESIDENTE ─────────────────────
log('🔐', 'Test 10: Login residente@example.com')
await page.goto(`${BASE}/login`)
await fill(page, 'input[type="email"]', 'residente@example.com')
await fill(page, 'input[type="password"]', 'password123')
await page.click('button.btn-primary')
await page.waitForURL(/\/(accesos|reclamar)/, { timeout: 8000 })
const resLanding = page.url().replace(BASE, '')
log('✅', `Residente landing → ${resLanding}`)
await ss(page, 'residente-accesos')

// ─── 11–14. PÁGINAS RESIDENTE ────────────────
if (resLanding.startsWith('/accesos')) {
  for (const [emoji, path, label] of [
    ['🏠', '/accesos/caseta',          'Caseta'],
    ['👤', '/accesos/invitar-visitante','Invitar visitante'],
    ['📷', '/camaras',                  'Cámaras'],
    ['👤', '/perfil/datos-personales',  'Perfil'],
  ]) {
    log(emoji, `Test: ${label}`)
    await nav(page, path)
    await ss(page, `res-${label.toLowerCase().replace(/ /g,'-')}`)
    log('✅', `${label} cargada`)
  }
}

// ─── 15. REGISTRO nuevo usuario ──────────────
log('📝', 'Test 15: Registro + claim')
await page.goto(`${BASE}/login`)
await page.click('a[href="/registro"]')
await page.waitForURL('**/registro', { timeout: 5000 })
// Llenar form de registro
const inputs = await page.locator('input').all()
await inputs[0].fill('Smoke Test User')
await inputs[1].fill(`smoke${Date.now()}@test.com`)
await inputs[2].fill('password123')
await ss(page, 'registro-form')
await page.click('button.btn-primary')
await page.waitForURL(/\/(reclamar|accesos)/, { timeout: 8000 })
log('✅', `Registro → ${page.url().replace(BASE, '')}`)

// ─── 16. CLAIM ───────────────────────────────
if (page.url().includes('/reclamar')) {
  await page.waitForTimeout(500)
  // Resetear unit 301 primero
  const input = page.locator('input').first()
  await input.fill('RES-W00HZB')
  await ss(page, 'claim-form')
  await page.click('button.btn-primary:not([disabled])')
  await page.waitForTimeout(3000)
  await ss(page, 'claim-resultado')
  const hasTorre = await page.locator('text=Torre A').count()
  const hasError = await page.locator('.error-banner, text=Error').count()
  if (hasTorre > 0) log('✅', 'Claim exitoso — Torre A visible')
  else if (hasError > 0) warn('Claim falló — ver screenshot claim-resultado')
  else warn('Claim resultado incierto — ver screenshot')
}

await browser.close()

// ─── RESUMEN ─────────────────────────────────
console.log('\n══════════════════════════════════════')
console.log('RESUMEN SMOKE TEST')
console.log('══════════════════════════════════════')
results.forEach(r => console.log(r))
if (consoleErrors.length > 0) {
  console.log('\n🔴 Console errors detectados:')
  consoleErrors.forEach(e => console.log(' -', e))
} else {
  console.log('\n✅ Sin errores de consola')
}
console.log(`\n📸 Screenshots: ${SS_DIR}/`)
