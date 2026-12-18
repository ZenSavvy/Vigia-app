<template>
  <div class="auth-page">
    <div class="auth-brand">
      <div class="auth-brand__logo">
        <span class="material-symbols-outlined">key</span>
      </div>
      <div class="auth-brand__name">{{ MARCA.appName }}</div>
    </div>

    <div class="auth-card">
      <!-- Enlace inválido: no tiene caso mostrar el formulario -->
      <template v-if="!token">
        <h1 class="auth-card__title">Enlace inválido</h1>
        <p class="auth-card__sub">
          Este enlace no es válido o está incompleto. Solicita uno nuevo desde la
          pantalla de recuperación.
        </p>
        <NuxtLink to="/recuperar-contrasena" class="btn-primary rp-btn-link">
          <span class="material-symbols-outlined">lock_reset</span>
          Solicitar enlace nuevo
        </NuxtLink>
      </template>

      <!-- Listo -->
      <template v-else-if="done">
        <!-- Quien llega aquí casi siempre viene del correo de bienvenida: la
             liga abrió el navegador y no la app. Si solo decía "inicia
             sesión", la persona se quedaba en la web creyendo que era la app
             (2026-10-12). Lo primero es mandarla de vuelta. -->
        <div class="success-card">
          <span class="material-symbols-outlined">check_circle</span>
          <p>
            Tu contraseña quedó lista. <strong>Regresa a {{ MARCA.appName }}</strong> y entra
            con tu correo y tu nueva contraseña.
          </p>
        </div>
        <a v-if="!enLaApp && HAY_TIENDAS" :href="tienda || APP_STORE_URL" target="_blank" rel="noopener" class="btn-primary rp-btn-link">
          <span class="material-symbols-outlined">download</span>
          ¿Aún no la tienes? Descárgala
        </a>
        <p v-if="!enLaApp && !tienda && HAY_TIENDAS" class="rp-stores">
          <a :href="APP_STORE_URL" target="_blank" rel="noopener">App Store</a> ·
          <a :href="PLAY_STORE_URL" target="_blank" rel="noopener">Google Play</a>
        </p>
        <NuxtLink to="/login" class="rp-web-link">
          {{ enLaApp ? 'Iniciar sesión' : 'Prefiero entrar desde aquí' }}
        </NuxtLink>
      </template>

      <!-- Formulario -->
      <template v-else>
        <h1 class="auth-card__title">Nueva contraseña</h1>
        <p class="auth-card__sub">Elige una contraseña de al menos 8 caracteres.</p>

        <div class="field">
          <label class="field__label">Nueva contraseña</label>
          <div class="field__input-wrap">
            <span class="material-symbols-outlined field__icon">lock</span>
            <input
              v-model="password"
              :type="show ? 'text' : 'password'"
              class="field__input"
              placeholder="••••••••"
              @keyup.enter="submit"
            />
            <button class="rp-eye" type="button" @click="show = !show">
              <span class="material-symbols-outlined">{{ show ? 'visibility_off' : 'visibility' }}</span>
            </button>
          </div>
        </div>

        <div class="field">
          <label class="field__label">Confirmar contraseña</label>
          <div class="field__input-wrap">
            <span class="material-symbols-outlined field__icon">lock</span>
            <input
              v-model="confirmation"
              :type="show ? 'text' : 'password'"
              class="field__input"
              placeholder="••••••••"
              @keyup.enter="submit"
            />
          </div>
        </div>

        <p v-if="error" class="rp-error">
          <span class="material-symbols-outlined">error</span>{{ error }}
        </p>

        <button class="btn-primary" :disabled="loading" @click="submit">
          <span class="material-symbols-outlined" :class="{ 'rp-spin': loading }">
            {{ loading ? 'progress_activity' : 'check' }}
          </span>
          {{ loading ? 'Guardando…' : 'Guardar contraseña' }}
        </button>
      </template>

      <NuxtLink to="/login" class="back-link">
        <span class="material-symbols-outlined">arrow_back</span>
        Volver al inicio de sesión
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { isNativeApp } from '~/utils/storage'
import { APP_STORE_URL, HAY_TIENDAS, PLAY_STORE_URL, tiendaDePlataforma } from '~/composables/useInstallPrompt'

definePageMeta({ layout: 'auth' })

const api = useApi()
const route = useRoute()

const enLaApp = isNativeApp()
const tienda = tiendaDePlataforma()

// El token llega en la URL del correo: /restablecer-contrasena?token=...
const token = computed(() => (route.query.token as string) || '')

const password = ref('')
const confirmation = ref('')
const show = ref(false)
const loading = ref(false)
const done = ref(false)
const error = ref('')

async function submit() {
  error.value = ''

  // Validar aquí evita un viaje al servidor y consumir el rate limit
  // por errores de dedo. El backend valida igual: esto es comodidad, no
  // seguridad.
  if (password.value.length < 8) {
    error.value = 'La contraseña debe tener al menos 8 caracteres'
    return
  }
  if (password.value !== confirmation.value) {
    error.value = 'Las contraseñas no coinciden'
    return
  }

  loading.value = true
  try {
    await api.post('/api/v1/auth/reset-password', {
      token: token.value,
      password: password.value,
      password_confirmation: confirmation.value,
    })
    done.value = true
  } catch (e: any) {
    error.value = e?.status === 429
      ? 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.'
      : (e?.message || 'No pudimos actualizar tu contraseña')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.rp-error { display: flex; align-items: center; gap: 0.375rem; font-size: 0.82rem; color: #d33; margin: 0; }
.rp-error .material-symbols-outlined { font-size: 18px; }
.rp-spin { animation: rp-rotate 1s linear infinite; }
@keyframes rp-rotate { to { transform: rotate(360deg); } }

.rp-eye {
  position: absolute; right: 0.75rem; background: none; border: none;
  cursor: pointer; color: var(--text-light); display: flex; padding: 0.25rem;
}
.rp-eye .material-symbols-outlined { font-size: 20px; }

.rp-btn-link { text-decoration: none; justify-content: center; }

.auth-page {
  min-height: 100dvh;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  padding: 2rem 1.5rem; gap: 1.5rem;
  background: var(--bg-light);
}

.auth-brand { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 0.5rem; }
.auth-brand__logo {
  width: 64px; height: 64px; border-radius: 1.25rem;
  background: var(--bg-dark);
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 8px 24px rgba(26, 18, 20,0.25);
}
.auth-brand__logo .material-symbols-outlined {
  font-size: 32px; color: var(--primary);
  font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24;
}
.auth-brand__name { font-size: 1.3rem; font-weight: 800; color: var(--text-dark); }

.auth-card {
  background: var(--white); border: 1px solid var(--border);
  border-radius: 1.25rem; padding: 1.75rem 1.5rem;
  width: 100%; max-width: 400px;
  display: flex; flex-direction: column; gap: 1rem;
}
.auth-card__title { font-size: 1.25rem; font-weight: 700; color: var(--text-dark); }
.auth-card__sub { font-size: 0.85rem; color: var(--text-muted); line-height: 1.5; margin-top: -0.25rem; }

.field { display: flex; flex-direction: column; gap: 0.375rem; }
.field__label { font-size: 0.8rem; font-weight: 500; color: var(--text-muted); }
.field__input-wrap { position: relative; display: flex; align-items: center; }
.field__icon { position: absolute; left: 0.875rem; font-size: 18px; color: var(--text-light); pointer-events: none; }
.field__input {
  width: 100%;
  padding: 0.875rem 2.75rem 0.875rem 2.75rem;
  background: var(--surface);
  border: 1.5px solid var(--border);
  border-radius: 0.75rem;
  font-family: var(--font-primary);
  font-size: 0.9rem; color: var(--text-dark);
  outline: none; transition: border-color 0.2s, box-shadow 0.2s;
}
.field__input::placeholder { color: var(--text-light); }
.field__input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(122, 30, 58,0.1);
  background: var(--white);
}

.success-card {
  display: flex; flex-direction: column; align-items: center; gap: 0.75rem;
  background: rgba(52,199,89,0.08); border: 1px solid rgba(52,199,89,0.2);
  border-radius: 0.875rem; padding: 1.5rem; text-align: center;
}
.success-card .material-symbols-outlined {
  font-size: 36px; color: var(--success);
  font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24;
}
.success-card p { font-size: 0.875rem; color: var(--text-muted); }
.success-card strong { color: var(--c-text); }
.rp-stores { margin: 10px 0 0; text-align: center; font-size: 0.85rem; color: var(--text-muted);
  a { color: var(--primary); font-weight: 600; text-decoration: none; } }
.rp-web-link { display: block; margin-top: 14px; text-align: center; font-size: 0.85rem;
  color: var(--text-muted); text-decoration: underline; }

.back-link {
  display: flex; align-items: center; justify-content: center; gap: 0.375rem;
  font-size: 0.875rem; color: var(--text-muted); text-decoration: none; padding: 0.25rem 0;
}
.back-link:hover { color: var(--primary); }
.back-link .material-symbols-outlined { font-size: 18px; }
</style>
