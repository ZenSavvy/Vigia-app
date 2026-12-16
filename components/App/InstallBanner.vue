<template>
  <Transition name="ib">
    <div v-if="visible" class="ib" :class="{ 'ib--raised': raised }" role="dialog" :aria-label="`Instalar ${MARCA.appName}`">
      <div class="ib__card">
        <img class="ib__icon" src="/favicon.svg" alt="" width="48" height="48">

        <div class="ib__text">
          <div class="ib__title">Usa {{ MARCA.nombre }} desde la app</div>
          <div class="ib__sub">
            <template v-if="tienda">Ahí abres la puerta y recibes las llamadas del portero.</template>
            <template v-else>Descárgala en tu celular desde la App Store o Google Play.</template>
          </div>
          <!-- En computadora no hay una tienda "correcta": se ofrecen las dos. -->
          <div v-if="!tienda" class="ib__stores">
            <a :href="APP_STORE_URL" target="_blank" rel="noopener">App Store</a>
            <span aria-hidden="true">·</span>
            <a :href="PLAY_STORE_URL" target="_blank" rel="noopener">Google Play</a>
          </div>
        </div>

        <a v-if="tienda" class="ib__cta" :href="tienda" target="_blank" rel="noopener">Descargar</a>

        <button class="ib__close" aria-label="Ahora no" @click="dismiss">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { APP_STORE_URL, PLAY_STORE_URL, tiendaDePlataforma } from '~/composables/useInstallPrompt'

// `raised` levanta el banner por encima de la barra de navegación. En las
// pantallas que no la tienen (login, registro) va pegado abajo.
withDefaults(defineProps<{ raised?: boolean }>(), { raised: true })

const { visible, plataforma, init, dismiss } = useInstallPrompt()
const tienda = computed(() => tiendaDePlataforma(plataforma.value))

onMounted(init)
</script>

<style scoped lang="scss">
// Va por encima de la barra de navegación, no encima del contenido: tapar el
// botón de abrir la puerta con un anuncio sería justo lo contrario de lo que
// la persona vino a hacer.
.ib {
  position: fixed;
  left: 0;
  right: 0;
  bottom: calc(env(safe-area-inset-bottom) + 14px);
  z-index: 60;
  padding: 0 var(--app-pad);
  pointer-events: none;
}

// Con barra de navegación, el banner se sienta encima de ella.
.ib--raised { bottom: calc(var(--nav-height) + env(safe-area-inset-bottom) + 10px); }

.ib__card {
  pointer-events: auto;
  max-width: var(--app-w);
  margin: 0 auto;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 13px;
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  box-shadow: var(--c-shadow);
}

.ib__icon { border-radius: 11px; flex-shrink: 0; }

.ib__text { flex: 1; min-width: 0; }
.ib__title { font-size: 14.5px; font-weight: 650; color: var(--c-text); }
.ib__sub { font-size: 12.5px; line-height: 1.45; color: var(--c-text-sec); margin-top: 1px; }

.ib__stores {
  display: flex;
  gap: 6px;
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--c-text-ter);

  a { color: var(--accent); font-weight: 600; text-decoration: none; }
}

.ib__cta {
  flex-shrink: 0;
  text-decoration: none;
  border: 0;
  border-radius: 999px;
  padding: 9px 16px;
  font-size: 13.5px;
  font-weight: 650;
  color: #fff;
  background: var(--accent);
  cursor: pointer;
}

.ib__close {
  flex-shrink: 0;
  border: 0;
  background: transparent;
  color: var(--c-text-ter);
  cursor: pointer;
  display: grid;
  place-items: center;
  padding: 2px;

  .material-symbols-outlined { font-size: 20px; }
}

.ib-enter-active, .ib-leave-active { transition: transform .28s ease, opacity .28s ease; }
.ib-enter-from, .ib-leave-to { transform: translateY(14px); opacity: 0; }
</style>
