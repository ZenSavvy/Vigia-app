<template>
  <div class="lgl">
    <header class="lgl-bar">
      <button class="lgl-bar__back" type="button" @click="goBack">
        <span class="material-symbols-outlined">arrow_back</span>
      </button>
      <span class="lgl-bar__title">{{ title }}</span>
      <button class="lgl-bar__mode" type="button" @click="toggle">
        <span class="material-symbols-outlined">{{ isNight ? 'light_mode' : 'dark_mode' }}</span>
      </button>
    </header>

    <main class="lgl-doc">
      <p class="lgl-doc__kicker">{{ MARCA.appName }}</p>
      <h1 class="lgl-doc__title">{{ title }}</h1>
      <p class="lgl-doc__meta">Última actualización: {{ updated }}</p>

      <div class="lgl-body">
        <slot />
      </div>

      <footer class="lgl-foot">
        <NuxtLink class="lgl-foot__link" :to="otherHref">
          <span class="material-symbols-outlined">description</span>
          {{ otherLabel }}
        </NuxtLink>
        <p class="lgl-foot__legal">© {{ year }} {{ EMPRESA }}. Todos los derechos reservados.</p>
      </footer>
    </main>
  </div>
</template>

<script setup lang="ts">
// Armazón de los documentos legales. Vive fuera de `middleware: 'auth'` a
// propósito: Apple y Google exigen que la política de privacidad se pueda
// abrir SIN cuenta, desde la ficha de la tienda, y quien quiere darse de baja
// suele ya no poder entrar.
import { EMPRESA } from '~/utils/legal'

const props = defineProps<{
  title: string
  updated: string
  otherHref: string
  otherLabel: string
}>()

const { isNight, toggle } = useTheme()
const router = useRouter()
const year = new Date().getFullYear()

// Si se llegó desde la ficha de la tienda no hay historial que devolver:
// en ese caso el botón lleva al login en vez de no hacer nada.
function goBack() {
  if (import.meta.client && window.history.length > 1) router.back()
  else router.push('/login')
}

useHead({ title: `${props.title} · ${MARCA.nombre}` })
</script>

<!-- Sin `scoped`: el contenido del documento entra por <slot>, y un estilo
     scoped de este componente NO alcanza a los nodos que compila la página
     padre. Por eso las clases van prefijadas `lgl-`. -->
<style lang="scss">
.lgl {
  min-height: 100dvh;
  background: var(--app-bg);
  color: var(--c-text);
}

.lgl-bar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 8px;
  height: var(--header-height);
  padding: 0 8px;
  background: var(--c-header-bg);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--c-border);

  &__back,
  &__mode {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border: none;
    border-radius: 9px;
    background: transparent;
    color: var(--c-text);
    cursor: pointer;

    &:active { background: var(--c-chip); }
  }

  &__title {
    flex: 1;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }
}

.lgl-doc {
  max-width: 720px;
  margin: 0 auto;
  padding: 28px var(--app-pad) 64px;

  &__kicker {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--accent);
  }

  &__title {
    margin-top: 6px;
    font-size: 28px;
    font-weight: 800;
    letter-spacing: -0.02em;
    line-height: 1.15;
  }

  &__meta {
    margin-top: 8px;
    font-size: 13px;
    color: var(--c-text-ter);
  }
}

.lgl-body {
  margin-top: 28px;
  font-size: 15px;
  line-height: 1.65;
  color: var(--c-text-sec);

  h2 {
    margin: 34px 0 10px;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--c-text);
    scroll-margin-top: calc(var(--header-height) + 12px);
  }

  h3 {
    margin: 22px 0 6px;
    font-size: 15px;
    font-weight: 650;
    color: var(--c-text);
  }

  p { margin: 10px 0; }

  ul {
    margin: 10px 0;
    padding-left: 20px;
    list-style: disc;
  }

  li { margin: 6px 0; }

  strong { color: var(--c-text); font-weight: 600; }

  a {
    color: var(--accent);
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  /* Tarjeta para lo que la gente busca de verdad: cómo darse de baja, a quién
     escribir. Que salte a la vista ahorra un correo de soporte. */
  .lgl-note {
    display: flex;
    gap: 12px;
    margin: 18px 0;
    padding: 14px 16px;
    border: 1px solid var(--c-border);
    border-radius: 10px;
    background: var(--c-surface);
    box-shadow: var(--c-shadow);

    .material-symbols-outlined { color: var(--accent); }
    p:first-child { margin-top: 0; }
    p:last-child { margin-bottom: 0; }
  }

  table {
    width: 100%;
    margin: 14px 0;
    border-collapse: collapse;
    font-size: 14px;
  }

  th, td {
    padding: 9px 10px;
    text-align: left;
    vertical-align: top;
    border-bottom: 1px solid var(--c-border);
  }

  th {
    font-weight: 650;
    color: var(--c-text);
  }
}

/* Las tablas de terceros no caben en 360 px: que ruede la tabla, no la página. */
.lgl-scroll {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;

  table { min-width: 460px; }
}

.lgl-foot {
  margin-top: 44px;
  padding-top: 20px;
  border-top: 1px solid var(--c-border);

  &__link {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 600;
    color: var(--accent);
    text-decoration: none;
  }

  &__legal {
    margin-top: 12px;
    font-size: 12px;
    color: var(--c-text-ter);
  }
}
</style>
