<template>
  <div class="auth-page">
    <div class="auth-brand">
      <div class="auth-brand__logo">
        <span class="material-symbols-outlined">lock_reset</span>
      </div>
      <div class="auth-brand__name">{{ MARCA.appName }}</div>
    </div>

    <div class="auth-card">
      <h1 class="auth-card__title">Recuperar contraseña</h1>
      <p class="auth-card__sub">Introduce tu correo electrónico para recibir las instrucciones de recuperación.</p>

      <div v-if="sent" class="success-card">
        <span class="material-symbols-outlined">mark_email_read</span>
        <p>Revisa tu correo, te enviamos el enlace de recuperación.</p>
      </div>

      <template v-else>
        <div class="field">
          <label class="field__label">Correo electrónico</label>
          <div class="field__input-wrap">
            <span class="material-symbols-outlined field__icon">mail</span>
            <input
              v-model="email"
              type="email"
              class="field__input"
              placeholder="ejemplo@correo.com"
              @keyup.enter="handleSubmit"
            />
          </div>
        </div>

        <p v-if="error" class="rc-error">
          <span class="material-symbols-outlined">error</span>{{ error }}
        </p>

        <button class="btn-primary" :disabled="loading" @click="handleSubmit">
          <span class="material-symbols-outlined" :class="{ 'rc-spin': loading }">
            {{ loading ? 'progress_activity' : 'send' }}
          </span>
          {{ loading ? 'Enviando…' : 'Enviar instrucciones' }}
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
definePageMeta({ layout: 'auth' })

const api = useApi()

const email = ref('')
const sent = ref(false)
const loading = ref(false)
const error = ref('')

// OJO: esta pantalla antes solo ponía `sent = true` sin llamar al API — le
// decía al usuario "te enviamos el enlace" sin enviar absolutamente nada.
async function handleSubmit() {
  error.value = ''
  const value = email.value.trim()
  if (!value) {
    error.value = 'Escribe tu correo electrónico'
    return
  }
  // Antes bastaba con que hubiera algo: "name@" daba el acuse de "te enviamos
  // el enlace" sin que ningún buzón pudiera recibirlo.
  if (!isValidEmail(value)) {
    error.value = EMAIL_INVALID_MSG
    return
  }

  loading.value = true
  try {
    await api.post('/api/v1/auth/forgot-password', { email: value })
    sent.value = true
  } catch (e: any) {
    // El backend responde igual exista o no la cuenta (no filtrar qué correos
    // están registrados), así que un error aquí es real: red o rate limit.
    error.value = e?.status === 429
      ? 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.'
      : (e?.message || 'No pudimos enviar el correo. Inténtalo de nuevo.')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.rc-error { display: flex; align-items: center; gap: 0.375rem; font-size: 0.82rem; color: #d33; margin: 0 0 0.75rem; }
.rc-error .material-symbols-outlined { font-size: 18px; }
.rc-spin { animation: rc-rotate 1s linear infinite; }
@keyframes rc-rotate { to { transform: rotate(360deg); } }

.auth-page {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem 1.5rem;
  gap: 1.5rem;
  background: var(--bg-light);
}

.auth-brand {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}
.auth-brand__logo {
  width: 64px;
  height: 64px;
  border-radius: 1.25rem;
  background: var(--bg-dark);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 24px rgba(26, 18, 20,0.25);
  .material-symbols-outlined {
    font-size: 32px;
    color: var(--primary);
    font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24;
  }
}
.auth-brand__name { font-size: 1.3rem; font-weight: 800; color: var(--text-dark); }

.auth-card {
  background: var(--white);
  border: 1px solid var(--border);
  border-radius: 1.25rem;
  padding: 1.75rem 1.5rem;
  width: 100%;
  max-width: 400px;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.auth-card__title { font-size: 1.25rem; font-weight: 700; color: var(--text-dark); }
.auth-card__sub { font-size: 0.85rem; color: var(--text-muted); line-height: 1.5; margin-top: -0.25rem; }

.field { display: flex; flex-direction: column; gap: 0.375rem; }
.field__label { font-size: 0.8rem; font-weight: 500; color: var(--text-muted); }
.field__input-wrap { position: relative; display: flex; align-items: center; }
.field__icon {
  position: absolute;
  left: 0.875rem;
  font-size: 18px;
  color: var(--text-light);
  pointer-events: none;
}
.field__input {
  width: 100%;
  padding: 0.875rem 1rem 0.875rem 2.75rem;
  background: var(--surface);
  border: 1.5px solid var(--border);
  border-radius: 0.75rem;
  font-family: var(--font-primary);
  font-size: 0.9rem;
  color: var(--text-dark);
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
  &::placeholder { color: var(--text-light); }
  &:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(122, 30, 58,0.1); background: var(--white); }
}

.success-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  background: rgba(52,199,89,0.08);
  border: 1px solid rgba(52,199,89,0.2);
  border-radius: 0.875rem;
  padding: 1.5rem;
  text-align: center;
  .material-symbols-outlined { font-size: 36px; color: var(--success); font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24; }
  p { font-size: 0.875rem; color: var(--text-muted); }
}

.back-link {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  font-size: 0.875rem;
  color: var(--text-muted);
  text-decoration: none;
  padding: 0.25rem 0;
  &:hover { color: var(--primary); }
  .material-symbols-outlined { font-size: 18px; }
}
</style>
