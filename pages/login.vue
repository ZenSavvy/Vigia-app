<template>
  <div class="aurora" :class="{ 'is-night': isNight }">
    <AuthAuroraBg />

    <button class="aurora__mode" type="button" @click="toggle">
      <span class="material-symbols-outlined">{{ isNight ? 'light_mode' : 'dark_mode' }}</span>
    </button>

    <div class="aurora__content">
      <!-- Brand -->
      <div class="brand" style="animation-delay:40ms">
        <div class="brand__tile">
          <span class="material-symbols-outlined">apartment</span>
        </div>
        <div class="brand__text">
          <div class="brand__welcome">Bienvenido a</div>
          <div class="brand__name">{{ MARCA.nombre }} <span>App</span></div>
          <div class="brand__sub">Ingresa para gestionar tu residencia</div>
        </div>
      </div>

      <!-- Glass card -->
      <div class="glasscard" style="animation-delay:140ms">
        <div v-if="error" class="auth-error">
          <span class="material-symbols-outlined">error</span> {{ error }}
        </div>

        <AuthGlassField
          v-model="form.email"
          label="Correo electrónico"
          icon="mail"
          type="email"
          placeholder="ejemplo@correo.com"
          :disabled="loading"
          animate
          :delay="220"
        />
        <AuthGlassField
          v-model="form.password"
          label="Contraseña"
          icon="lock"
          type="password"
          placeholder="••••••••"
          :disabled="loading"
          animate
          :delay="290"
          @enter="handleLogin"
        />

        <div class="remember" style="animation-delay:350ms">
          <button type="button" class="remember__check" @click="form.remember = !form.remember">
            <span class="remember__box" :class="{ 'remember__box--on': form.remember }">
              <span v-if="form.remember" class="material-symbols-outlined">check</span>
            </span>
            Recordarme
          </button>
          <NuxtLink to="/recuperar-contrasena" class="remember__forgot">¿Olvidaste tu contraseña?</NuxtLink>
        </div>

        <button class="lg-primary" style="animation-delay:410ms" :disabled="loading" @click="handleLogin">
          <span class="lg-primary__shine" />
          <span class="lg-primary__label">
            <span v-if="loading" class="material-symbols-outlined spin">progress_activity</span>
            {{ loading ? 'Ingresando…' : 'Iniciar sesión' }}
            <span v-if="!loading" class="material-symbols-outlined">arrow_forward</span>
          </span>
        </button>

        <div v-if="googleEnabled || appleEnabled" class="lg-divider" style="animation-delay:470ms">
          <span class="lg-divider__line" /><span class="lg-divider__label">o continúa con</span><span class="lg-divider__line" />
        </div>

        <div v-if="googleEnabled || appleEnabled" class="social" style="animation-delay:530ms">
          <button v-if="googleEnabled" type="button" class="social__btn" :disabled="socialBusy" @click="withGoogle">
            <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.1 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.1 29.5 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
              <path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35 26.7 36 24 36c-5.3 0-9.7-3.1-11.3-7.4l-6.5 5C9.6 39.6 16.2 44 24 44z" />
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4 5.5l6.3 5.3C41.4 35.6 44 30.3 44 24c0-1.3-.1-2.3-.4-3.5z" />
            </svg>
            Google
          </button>
          <button v-if="appleEnabled" type="button" class="social__btn" :disabled="socialBusy" @click="withApple">
            <svg width="19" height="19" viewBox="0 0 24 24" :fill="isNight ? '#fff' : '#13151b'" aria-hidden="true">
              <path d="M16.4 12.7c0-2.4 2-3.6 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.6.9s-1.9-.9-3.1-.8c-1.6 0-3 .9-3.9 2.4-1.6 2.9-.4 7.1 1.2 9.4.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.5-1-2.5-3.9zM14 5.4c.6-.8 1-1.9.9-3-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.8-1.2z" />
            </svg>
            Apple
          </button>
        </div>
      </div>

      <div class="aurora__footer" style="animation-delay:600ms">
        ¿No tienes cuenta? <NuxtLink to="/registro">Regístrate</NuxtLink>
        <!-- Los legales cuelgan del login porque es la única pantalla que se
             ve sin sesión: quien revisa la app en la tienda entra por aquí. -->
        <div class="aurora__legal">
          <NuxtLink to="/privacidad">Aviso de privacidad</NuxtLink>
          <span>·</span>
          <NuxtLink to="/terminos">Términos</NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'auth' })

const authStore = useAuthStore()
const api = useApi()
const { isNight, toggle } = useTheme()

const form = reactive({ email: '', password: '', remember: false })
const loading = ref(false)
const error = ref('')

// Login social. El destino post-login es compartido con /registro: ver
// usePostAuth.
const { googleEnabled, appleEnabled, signInWithGoogle, signInWithApple } = useSocialAuth()
const { afterAuth } = usePostAuth()
const socialBusy = ref(false)

async function withGoogle() { await social(signInWithGoogle) }
async function withApple() { await social(signInWithApple) }

async function social(run: () => Promise<any>) {
  if (socialBusy.value) return
  socialBusy.value = true
  error.value = ''
  try {
    const res = await run()
    // Google en la app no devuelve sesión aquí: se sale al navegador y vuelve
    // por /oauth/callback. Ese camino termina allá, no acá.
    if (!res) return
    await afterAuth(res.is_new_user)
  } catch (e: any) {
    // Cerrar la ventana del proveedor no es un error que merezca alarma roja.
    if (e?.message !== 'cancelado') error.value = e?.message || 'No pudimos iniciar sesión'
  } finally {
    socialBusy.value = false
  }
}

async function handleLogin() {
  error.value = ''
  loading.value = true
  try {
    const res = await api.post<{ session_token: string; data: { user: any } }>(
      '/api/v1/auth/login',
      { user: { email: form.email, password: form.password } },
    )
    await authStore.setSession(res.session_token, res.data.user)
    await afterAuth()
  } catch (e: any) {
    error.value = e.message || 'Credenciales incorrectas'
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
  padding: calc(env(safe-area-inset-top) + 76px) 24px calc(env(safe-area-inset-bottom) + 40px);
}

/* brand */
.brand { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 14px; animation: lgRise 0.7s cubic-bezier(.2,.8,.2,1) both; }
.brand__tile {
  width: 66px; height: 66px; border-radius: 14px; position: relative; flex-shrink: 0;
  background: var(--lg-tile-bg); border: 1px solid var(--lg-tile-border);
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 10px 30px color-mix(in srgb, var(--lg-accent) 25%, transparent), 0 2px 8px rgba(0, 0, 0, 0.3);
  .material-symbols-outlined { font-size: 33px; color: var(--lg-accent); }
}
.brand__welcome { font-size: 14px; font-weight: 600; color: var(--lg-text-sec); letter-spacing: 0.2px; }
.brand__name { font-size: 30px; font-weight: 800; color: var(--lg-text); letter-spacing: -0.8px; margin-top: 3px; span { color: var(--lg-accent); } }
.brand__sub { font-size: 14.5px; font-weight: 500; color: var(--lg-text-sec); margin-top: 7px; }

/* glass card */
.glasscard {
  margin-top: 30px; position: relative; border-radius: 22px; padding: 22px;
  background: var(--lg-card); border: 1px solid var(--lg-card-border);
  backdrop-filter: blur(28px) saturate(180%); -webkit-backdrop-filter: blur(28px) saturate(180%);
  box-shadow: 0 30px 70px rgba(30, 51, 120, 0.18), inset 0 1px 2px var(--lg-card-hi);
  display: flex; flex-direction: column; gap: 16px;
  animation: lgRise 0.7s cubic-bezier(.2,.8,.2,1) both;
}
.is-night .glasscard { box-shadow: 0 30px 70px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.14); }

.auth-error {
  display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-radius: 9px;
  background: rgba(229, 96, 77, 0.14); color: #e5604d; border: 1px solid rgba(229, 96, 77, 0.3); font-size: 13.5px; font-weight: 600;
  .material-symbols-outlined { font-size: 18px; }
}

/* remember row */
.remember { display: flex; align-items: center; justify-content: space-between; animation: lgRise 0.7s cubic-bezier(.2,.8,.2,1) both; }
.remember__check { display: flex; align-items: center; gap: 9px; border: none; background: transparent; cursor: pointer; padding: 0; font-size: 14px; font-weight: 600; color: var(--lg-text-sec); }
.remember__box {
  width: 22px; height: 22px; border-radius: 7px; flex-shrink: 0; background: var(--lg-field); border: 1.5px solid var(--lg-field-border);
  display: flex; align-items: center; justify-content: center; transition: all 0.15s;
  &--on { background: var(--lg-accent); border-color: var(--lg-accent); }
  .material-symbols-outlined { font-size: 15px; color: #fff; }
}
.remember__forgot { border: none; background: transparent; cursor: pointer; font-size: 14px; font-weight: 700; color: var(--lg-accent); text-decoration: none; }

/* primary button */
.lg-primary {
  position: relative; overflow: hidden; width: 100%; height: 58px; border: none; cursor: pointer; border-radius: 12px;
  color: #fff; font-size: 17px; font-weight: 700; letter-spacing: 0.2px;
  background: linear-gradient(135deg, var(--lg-accent-soft), var(--lg-accent) 52%, var(--lg-accent-deep));
  box-shadow: 0 12px 30px color-mix(in srgb, var(--lg-accent) 40%, transparent), inset 0 1px 1px rgba(255, 255, 255, 0.4);
  display: flex; align-items: center; justify-content: center;
  animation: lgRise 0.7s cubic-bezier(.2,.8,.2,1) both;
  transition: transform 0.15s;
  &:active { transform: translateY(1px); }
  &:disabled { opacity: 0.7; cursor: wait; }
}
.lg-primary__shine { position: absolute; top: 0; bottom: 0; width: 40%; left: -50%; background: linear-gradient(100deg, transparent, rgba(255, 255, 255, 0.45), transparent); animation: lgShine 3.2s ease-in-out infinite; pointer-events: none; }
.lg-primary__label { position: relative; display: flex; align-items: center; gap: 10px; .material-symbols-outlined { font-size: 20px; } }

/* divider */
.lg-divider { display: flex; align-items: center; gap: 14px; animation: lgRise 0.7s cubic-bezier(.2,.8,.2,1) both; }
.lg-divider__line { flex: 1; height: 1px; background: var(--lg-divider); }
.lg-divider__label { font-size: 12.5px; font-weight: 600; color: var(--lg-text-ter); white-space: nowrap; letter-spacing: 0.3px; }

/* social */
.social { display: flex; gap: 12px; animation: lgRise 0.7s cubic-bezier(.2,.8,.2,1) both; }
.social__btn {
  flex: 1; height: 54px; border-radius: 11px; cursor: pointer; background: var(--lg-social); border: 1.5px solid var(--lg-social-border);
  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  display: flex; align-items: center; justify-content: center; gap: 9px;
  font-size: 15px; font-weight: 700; color: var(--lg-text); font-family: inherit;
  box-shadow: inset 0 1px 1px var(--lg-card-hi);
}

.aurora__footer {
  margin-top: auto; padding-top: 26px; text-align: center; font-size: 14.5px; color: var(--lg-text-sec); font-weight: 500;
  animation: lgRise 0.7s cubic-bezier(.2,.8,.2,1) both;
  a { color: var(--lg-accent); font-weight: 700; text-decoration: none; }
}

.aurora__legal {
  margin-top: 10px; display: flex; align-items: center; justify-content: center; gap: 8px;
  font-size: 12.5px; color: var(--lg-text-ter, var(--lg-text-sec));
  a { color: inherit; font-weight: 500; text-decoration: underline; text-underline-offset: 2px; }
}

.spin { display: inline-block; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

@media (prefers-reduced-motion: reduce) {
  .brand, .glasscard, .remember, .lg-primary, .lg-divider, .social, .aurora__footer, :deep(.gfield--animate) { animation: none !important; }
  .lg-primary__shine, .aurorabg__blob { animation: none !important; }
}
</style>
