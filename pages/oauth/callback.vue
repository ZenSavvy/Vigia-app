<template>
  <div class="oc">
    <div class="oc__box">
      <span v-if="!error" class="material-symbols-outlined spin">progress_activity</span>
      <span v-else class="material-symbols-outlined oc__err">error</span>
      <p>{{ error || 'Conectando con Google…' }}</p>
      <NuxtLink v-if="error" to="/login" class="oc__back">Volver</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
// Donde aterriza Google después del consentimiento. La MISMA ruta se abre en
// dos contextos distintos y hace algo diferente en cada uno:
//
//  1. Dentro del navegador que la app abrió (state=google-mobile). Aquí no hay
//     sesión ni store que valga: este documento vive en Safari, no en la app.
//     Lo único que hace es saltar al esquema propio, que es lo que cierra el
//     navegador y despierta a la app con el código.
//
//  2. Dentro de la app, cuando el enlace profundo del paso 1 la trae de vuelta
//     (o en el navegador de escritorio, donde nunca hubo rebote). Aquí sí se
//     canjea el código y se entra.
//
// Se distingue por `isNativeApp()`, no por el `state`: en el paso 2 la app ya
// es nativa y no debe volver a rebotar — sin eso se haría un bucle.
definePageMeta({ layout: 'auth' })

const route = useRoute()
const router = useRouter()
const { exchangeGoogleCode } = useSocialAuth()
const { afterAuth } = usePostAuth()

const error = ref('')

onMounted(async () => {
  const code = route.query.code as string | undefined
  const state = route.query.state as string | undefined

  // Google avisa aquí mismo si el usuario canceló o negó el permiso.
  if (route.query.error) {
    router.replace('/login')
    return
  }

  if (!code) {
    router.replace('/login')
    return
  }

  // Paso 1: rebote. Solo desde el navegador, y solo si el flujo salió de la app.
  if (!isNativeApp() && state === 'google-mobile') {
    window.location.href = `${MARCA.appId}://oauth/callback${window.location.search}`
    return
  }

  // Paso 2: canje.
  try {
    const res = await exchangeGoogleCode(code)
    await afterAuth(res.is_new_user)
  } catch (e: any) {
    error.value = e?.message || 'No pudimos completar el inicio con Google'
  }
})
</script>

<style scoped lang="scss">
.oc {
  min-height: 100dvh; display: flex; align-items: center; justify-content: center;
  background: linear-gradient(165deg, var(--lg-bg), var(--lg-bg2));
  font-family: var(--font-primary); padding: 24px;
}
.oc__box {
  display: flex; flex-direction: column; align-items: center; gap: 14px;
  color: var(--lg-text-sec); font-size: 15px; font-weight: 600; text-align: center;
  .material-symbols-outlined { font-size: 34px; color: var(--lg-accent); }
}
.oc__err { color: var(--lg-danger, #e5484d) !important; }
.oc__back {
  margin-top: 4px; color: var(--lg-accent); font-weight: 700; text-decoration: none; font-size: 14.5px;
}
.spin { animation: ocSpin 1s linear infinite; }
@keyframes ocSpin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .spin { animation: none; } }
</style>
