// Guard del build nativo. Corre entre `nuxt generate` y `cap sync`.
//
// El apiBase se HORNEA en el HTML generado. Si alguien corre `nuxt generate` a
// secas (o `build:mobile:local`), el `.env` mete `http://localhost:3001` y el
// binario resultante no puede hablar con nada: dentro del teléfono localhost es
// el teléfono. Ese build pasa el simulador con el backend corriendo en la Mac y
// muere en manos del revisor de App Store con un "Load failed".
//
// Rechazo de la v1.0(2) por Apple (2026-08-29, guideline 2.1a): exactamente eso.
import { readFileSync } from 'node:fs'

const HTML = '.output/public/index.html'
const html = readFileSync(HTML, 'utf8')
const apiBase = html.match(/apiBase:"([^"]*)"/)?.[1]

const fail = (msg) => {
  console.error(`\n✗ build nativo abortado: ${msg}\n`)
  process.exit(1)
}

if (!apiBase) fail(`no encontré apiBase en ${HTML} — ¿cambió el formato del runtime config?`)
if (/localhost|127\.0\.0\.1|0\.0\.0\.0|192\.168\.|10\.\d+\.|172\.(1[6-9]|2\d|3[01])\./.test(apiBase)) {
  fail(`apiBase apunta a una dirección local (${apiBase}). Usa \`yarn build:mobile\`, no \`nuxt generate\` ni \`build:mobile:local\`.`)
}
if (!apiBase.startsWith('https://')) fail(`apiBase no es https (${apiBase}). iOS bloquea http por ATS.`)

// El login con Google en la app depende de dos valores horneados. Si faltan, el
// botón simplemente no se dibuja — un fallo silencioso que solo se nota cuando
// alguien pregunta por qué desapareció.
const googleId = html.match(/googleClientId:"([^"]*)"/)?.[1]
const googleRedirect = html.match(/googleRedirectUrl:"([^"]*)"/)?.[1]
if (!googleId || !googleRedirect) {
  console.warn(`\n⚠  Google quedó apagado en este build (clientId: ${googleId || 'vacío'}, redirect: ${googleRedirect || 'vacío'}). El botón no se dibujará.\n`)
} else {
  console.log(`✓ Google: ${googleId.slice(0, 24)}… → ${googleRedirect}`)
}

console.log(`✓ apiBase del build nativo: ${apiBase}`)

// La versión que Perfil enseña tiene que ser la del binario. Estuvo escrita a
// mano y quedó en 2.4.0 mientras la tienda publicaba 1.0: quien reportaba un
// problema citaba un número que no existía.
const appVersion = html.match(/appVersion:"([^"]*)"/)?.[1]
const gradle = readFileSync('android/app/build.gradle', 'utf8')
const androidVersion = gradle.match(/versionName\s+"([^"]+)"/)?.[1]
const iosVersion = readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8')
  .match(/MARKETING_VERSION = ([^;]+);/)?.[1]?.trim()

if (!appVersion) fail(`no encontré appVersion en ${HTML}`)
if (androidVersion && appVersion !== androidVersion) {
  fail(`la versión de la app (${appVersion}) no coincide con versionName de Android (${androidVersion}).`)
}
if (iosVersion && appVersion !== iosVersion) {
  fail(`la versión de la app (${appVersion}) no coincide con MARKETING_VERSION de iOS (${iosVersion}).`)
}
console.log(`✓ versión: ${appVersion} (android ${androidVersion}, ios ${iosVersion})`)
