<template>
  <div class="aurora" :class="{ 'is-night': isNight }">
    <AuthAuroraBg />

    <button class="aurora__mode" type="button" @click="toggle">
      <span class="material-symbols-outlined">{{ isNight ? 'light_mode' : 'dark_mode' }}</span>
    </button>

    <div class="aurora__content">
      <!-- Header -->
      <div class="rheader" style="animation-delay:40ms">
        <div class="rheader__tile"><span class="material-symbols-outlined">apartment</span></div>
        <div>
          <div class="rheader__title">Crea tu cuenta</div>
          <div class="rheader__sub">Únete a <span>{{ MARCA.appName }}</span> y gestiona tu residencia</div>
        </div>
      </div>

      <!-- Glass card -->
      <div class="glasscard" style="animation-delay:140ms">
        <div v-if="error" class="auth-error">
          <span class="material-symbols-outlined">error</span> {{ error }}
        </div>

        <AuthGlassField v-model="form.name" label="Nombre completo" icon="person" placeholder="Tu nombre" :disabled="loading" animate :delay="220" />
        <AuthGlassField v-model="form.email" label="Correo electrónico" icon="mail" type="email" placeholder="ejemplo@correo.com" :disabled="loading" animate :delay="285" />
        <AuthGlassField v-model="form.password" label="Contraseña" icon="lock" type="password" placeholder="Mínimo 8 caracteres" :disabled="loading" strength animate :delay="350" @enter="handleRegister" />

        <div class="terms" style="animation-delay:415ms">
          <button type="button" class="terms__box" :class="{ 'terms__box--on': accepted }" @click="accepted = !accepted">
            <span v-if="accepted" class="material-symbols-outlined">check</span>
          </button>
          <div class="terms__text">
            Acepto los
            <NuxtLink to="/terminos" target="_blank">Términos de servicio</NuxtLink>
            y la
            <NuxtLink to="/privacidad" target="_blank">Política de privacidad</NuxtLink>
          </div>
        </div>

        <button class="lg-primary" style="animation-delay:475ms" :disabled="loading" @click="handleRegister">
          <span class="lg-primary__shine" />
          <span class="lg-primary__label">
            <span v-if="loading" class="material-symbols-outlined spin">progress_activity</span>
            {{ loading ? 'Creando cuenta…' : 'Crear cuenta' }}
            <span v-if="!loading" class="material-symbols-outlined">arrow_forward</span>
          </span>
        </button>

        <div v-if="googleEnabled || appleEnabled" class="lg-divider" style="animation-delay:535ms">
          <span class="lg-divider__line" /><span class="lg-divider__label">o regístrate con</span><span class="lg-divider__line" />
        </div>

        <div v-if="googleEnabled || appleEnabled" class="social" style="animation-delay:595ms">
          <button v-if="googleEnabled" type="button" class="social__btn" :disabled="socialBusy || loading" @click="withGoogle">
            <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.1 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.1 29.5 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
              <path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35 26.7 36 24 36c-5.3 0-9.7-3.1-11.3-7.4l-6.5 5C9.6 39.6 16.2 44 24 44z" />
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4 5.5l6.3 5.3C41.4 35.6 44 30.3 44 24c0-1.3-.1-2.3-.4-3.5z" />
            </svg>
            Google
          </button>
          <button v-if="appleEnabled" type="button" class="social__btn" :disabled="socialBusy || loading" @click="withApple">
            <svg width="19" height="19" viewBox="0 0 24 24" :fill="isNight ? '#fff' : '#1C1416'" aria-hidden="true">
              <path d="M16.4 12.7c0-2.4 2-3.6 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.6.9s-1.9-.9-3.1-.8c-1.6 0-3 .9-3.9 2.4-1.6 2.9-.4 7.1 1.2 9.4.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.5-1-2.5-3.9zM14 5.4c.6-.8 1-1.9.9-3-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.8-1.2z" />
            </svg>
            Apple
          </button>
        </div>
      </div>

      <div class="aurora__footer" style="animation-delay:560ms">
        ¿Ya tienes cuenta? <NuxtLink to="/login">Inicia sesión</NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'auth' })

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const api = useApi()
const { isNight, toggle } = useTheme()

// Los mismos proveedores que /login. Crear la cuenta y entrar son el mismo
// endpoint del lado del servidor (responde `is_new_user`), así que aquí no hay
// un camino de registro aparte: cambia el texto, no el flujo.
const { googleEnabled, appleEnabled, signInWithGoogle, signInWithApple } = useSocialAuth()
const { afterAuth } = usePostAuth()

const form = reactive({ name: '', email: '', password: '' })
const accepted = ref(false)
const loading = ref(false)
const socialBusy = ref(false)
const error = ref('')

async function withGoogle() { await social(signInWithGoogle) }
async function withApple() { await social(signInWithApple) }

async function social(run: () => Promise<any>) {
  if (socialBusy.value || loading.value) return
  // El checkbox está a la vista en esta pantalla y aplica igual venga la cuenta
  // de un formulario o de un proveedor: no se crea una cuenta sin aceptar.
  if (!accepted.value) { error.value = 'Debes aceptar los términos y la política de privacidad.'; return }

  socialBusy.value = true
  error.value = ''
  try {
    const res = await run()
    // Google en la app no devuelve sesión aquí: se sale al navegador y vuelve
    // por /oauth/callback. Ese camino termina allá, no acá.
    if (!res) return
    // Google y Apple ya entregan el correo verificado, así que este camino se
    // salta /verificar-correo-pendiente y entra directo.
    await afterAuth(res.is_new_user)
  } catch (e: any) {
    // Cerrar la ventana del proveedor no es un error que merezca alarma roja.
    if (e?.message !== 'cancelado') error.value = e?.message || 'No pudimos crear tu cuenta'
  } finally {
    socialBusy.value = false
  }
}

async function handleRegister() {
  error.value = ''
  if (!form.name.trim()) { error.value = 'El nombre es requerido.'; return }
  if (!form.email.trim()) { error.value = 'El correo es requerido.'; return }
  if (form.password.length < 8) { error.value = 'La contraseña debe tener al menos 8 caracteres.'; return }
  if (!accepted.value) { error.value = 'Debes aceptar los términos y la política de privacidad.'; return }

  loading.value = true
  try {
    const res = await api.post<{ session_token: string; data: { user: any } }>(
      '/api/v1/auth/register',
      { data: { name: form.name, email: form.email, password: form.password } },
    )
    await authStore.setSession(res.session_token, res.data.user)
    // El destino tiene que sobrevivir a un salto que no controlamos: el
    // usuario sale de la app, abre su correo y vuelve por el enlace de
    // verificación, que NO lleva el destino. Por eso se guarda en el
    // dispositivo y no solo en la URL.
    const next = route.query.next as string | undefined
    if (next?.startsWith('/')) {
      try { localStorage.setItem('acc_post_auth_next', next) } catch { /* modo privado */ }
    }
    router.push('/verificar-correo-pendiente')
  } catch (e: any) {
    error.value = e.message || 'Error al crear la cuenta'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
.aurora {
  position: relative; min-height: 100dvh; overflow: hidden;
  background: linear-gradient(165deg, var(--lg-bg), var(--lg-bg2));
  font-family: var(--font-primary);
}
.aurora__mode {
  position: absolute; top: calc(env(safe-area-inset-top) + 16px); right: 18px; z-index: 5;
  width: 40px; height: 40px; border-radius: 999px; cursor: pointer;
  background: var(--lg-field); border: 1.5px solid var(--lg-field-border);
  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  display: flex; align-items: center; justify-content: center; color: var(--lg-text);
  .material-symbols-outlined { font-size: 20px; }
}
.aurora__content {
  position: relative; z-index: 2; min-height: 100dvh; display: flex; flex-direction: column;
  /* El fondo va a todo lo ancho; el formulario no. En escritorio un campo
     estirado a la pantalla no se lee: se queda en ~440px centrado. */
  width: 100%; max-width: 488px; margin: 0 auto;
  padding: calc(env(safe-area-inset-top) + 52px) 24px calc(env(safe-area-inset-bottom) + 40px);
}

/* divisor + social — mismos tokens que /login */
.lg-divider { display: flex; align-items: center; gap: 14px; animation: lgRise 0.7s cubic-bezier(.2,.8,.2,1) both; }
.lg-divider__line { flex: 1; height: 1px; background: var(--lg-divider); }
.lg-divider__label { font-size: 12.5px; font-weight: 600; color: var(--lg-text-ter); white-space: nowrap; letter-spacing: 0.3px; }

.social { display: flex; gap: 12px; animation: lgRise 0.7s cubic-bezier(.2,.8,.2,1) both; }
.social__btn {
  flex: 1; height: 54px; border-radius: 11px; cursor: pointer; background: var(--lg-social); border: 1.5px solid var(--lg-social-border);
  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  display: flex; align-items: center; justify-content: center; gap: 9px;
  font-size: 15px; font-weight: 700; color: var(--lg-text); font-family: inherit;
  box-shadow: inset 0 1px 1px var(--lg-card-hi);
}

/* header */
.rheader { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 14px; animation: lgRise 0.7s cubic-bezier(.2,.8,.2,1) both; }
.rheader__tile {
  width: 60px; height: 60px; border-radius: 13px; position: relative; flex-shrink: 0;
  background: var(--lg-tile-bg); border: 1px solid var(--lg-tile-border);
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 10px 30px color-mix(in srgb, var(--lg-accent) 25%, transparent), 0 2px 8px rgba(0, 0, 0, 0.3);
  .material-symbols-outlined { font-size: 30px; color: var(--lg-accent); }
}
.rheader__title { font-size: 28px; font-weight: 800; color: var(--lg-text); letter-spacing: -0.7px; }
.rheader__sub { font-size: 14.5px; font-weight: 500; color: var(--lg-text-sec); margin-top: 6px; span { color: var(--lg-accent); font-weight: 700; } }

/* glass card */
.glasscard {
  margin-top: 22px; position: relative; border-radius: 22px; padding: 22px;
  background: var(--lg-card); border: 1px solid var(--lg-card-border);
  backdrop-filter: blur(28px) saturate(180%); -webkit-backdrop-filter: blur(28px) saturate(180%);
  box-shadow: 0 30px 70px rgba(58, 30, 40, 0.18), inset 0 1px 2px var(--lg-card-hi);
  display: flex; flex-direction: column; gap: 12px;
  animation: lgRise 0.7s cubic-bezier(.2,.8,.2,1) both;
}
.is-night .glasscard { box-shadow: 0 30px 70px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.14); }

.auth-error {
  display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-radius: 9px;
  background: rgba(229, 96, 77, 0.14); color: #e5604d; border: 1px solid rgba(229, 96, 77, 0.3); font-size: 13.5px; font-weight: 600;
  .material-symbols-outlined { font-size: 18px; }
}

/* terms */
.terms { display: flex; align-items: flex-start; gap: 11px; margin-top: 2px; animation: lgRise 0.7s cubic-bezier(.2,.8,.2,1) both; }
.terms__box {
  margin-top: 1px; width: 22px; height: 22px; border-radius: 7px; flex-shrink: 0; cursor: pointer;
  background: var(--lg-field); border: 1.5px solid var(--lg-field-border);
  display: flex; align-items: center; justify-content: center; transition: all 0.15s;
  &--on { background: var(--lg-accent); border-color: var(--lg-accent); }
  .material-symbols-outlined { font-size: 15px; color: #fff; }
}
.terms__text { font-size: 13.5px; font-weight: 500; color: var(--lg-text-sec); line-height: 1.4; a { color: var(--lg-accent); font-weight: 700; text-decoration: none; } }

/* primary button (shared look with login) */
.lg-primary {
  position: relative; overflow: hidden; width: 100%; height: 58px; border: none; cursor: pointer; border-radius: 12px; margin-top: 2px;
  color: var(--lg-on-accent, #FFFCF8); font-size: 17px; font-weight: 700; letter-spacing: 0.2px;
  background: linear-gradient(135deg, var(--lg-accent-soft), var(--lg-accent) 52%, var(--lg-accent-deep));
  box-shadow: 0 12px 30px color-mix(in srgb, var(--lg-accent) 40%, transparent), inset 0 1px 1px rgba(255, 255, 255, 0.4);
  display: flex; align-items: center; justify-content: center;
  animation: lgRise 0.7s cubic-bezier(.2,.8,.2,1) both; transition: transform 0.15s;
  &:active { transform: translateY(1px); }
  &:disabled { opacity: 0.7; cursor: wait; }
}
.lg-primary__shine { position: absolute; top: 0; bottom: 0; width: 40%; left: -50%; background: linear-gradient(100deg, transparent, rgba(255, 255, 255, 0.45), transparent); animation: lgShine 3.2s ease-in-out infinite; pointer-events: none; }
.lg-primary__label { position: relative; display: flex; align-items: center; gap: 10px; .material-symbols-outlined { font-size: 20px; } }

.aurora__footer {
  margin-top: auto; padding-top: 24px; text-align: center; font-size: 14.5px; color: var(--lg-text-sec); font-weight: 500;
  animation: lgRise 0.7s cubic-bezier(.2,.8,.2,1) both;
  a { color: var(--lg-accent); font-weight: 700; text-decoration: none; }
}

.spin { display: inline-block; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

@media (prefers-reduced-motion: reduce) {
  .rheader, .glasscard, .terms, .lg-primary, .lg-divider, .social, .aurora__footer, :deep(.gfield--animate) { animation: none !important; }
  .lg-primary__shine, .aurorabg__blob { animation: none !important; }
}
</style>
