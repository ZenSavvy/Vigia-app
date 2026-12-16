<template>
  <!-- Dos capas, una encima de otra. La URL nueva (cada reconexión, ver
       useVideoEnVivo) carga en la capa oculta y solo cuando llega su primer
       cuadro pasa al frente; hasta entonces se sigue viendo el último cuadro
       de la anterior. Con un solo <img> que se volvía a montar, el recuadro
       quedaba en negro un par de segundos cada 45 s. Cada capa conserva su
       URL: mover una URL de un <img> a otro abría otra conexión. -->
  <div class="video-en-vivo">
    <template v-for="(capa, i) in capas" :key="i">
      <img
        v-if="capa.src"
        :ref="(el) => { elementos[i] = el as HTMLImageElement | null }"
        :src="capa.src"
        :alt="i === visible ? alt : ''"
        :aria-hidden="i !== visible"
        class="video-en-vivo__capa"
        :class="{ 'video-en-vivo__capa--oculta': i !== visible }"
        :style="{ objectFit: ajuste }"
        @load="alCargar(i)"
        @error="alFallar(i)"
      >
    </template>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  src: string
  alt?: string
  ajuste?: 'cover' | 'contain'
}>(), { alt: '', ajuste: 'cover' })

const emit = defineEmits<{ load: [], error: [] }>()

const capas = reactive([{ src: props.src }, { src: '' }])
const visible = ref(0)
const elementos: (HTMLImageElement | null)[] = [null, null]
let respaldo: ReturnType<typeof setTimeout> | null = null

watch(() => props.src, (nueva) => {
  if (!nueva || nueva === capas[visible.value].src) return
  const oculta = 1 - visible.value
  capas[oculta].src = nueva
  // Respaldo: no todos los navegadores avisan `load` en un MJPEG. Si a los
  // 5 s la capa nueva ya tiene imagen, pasa al frente igual.
  if (respaldo) clearTimeout(respaldo)
  respaldo = setTimeout(() => {
    if ((elementos[oculta]?.naturalWidth ?? 0) > 0) alCargar(oculta)
  }, 5000)
})

function alCargar(i: number) {
  if (i !== visible.value) {
    visible.value = i
    capas[1 - i].src = '' // suelta la conexión vieja
    if (respaldo) { clearTimeout(respaldo); respaldo = null }
  }
  emit('load')
}

function alFallar(i: number) {
  // Falló la conexión nueva: se queda la anterior y la página decide si
  // reintenta. Si falló la visible y no hay otra cargando, no hay video.
  if (i !== visible.value) capas[i].src = ''
  emit('error')
}

onUnmounted(() => { if (respaldo) clearTimeout(respaldo) })
</script>

<style scoped lang="scss">
.video-en-vivo { position: absolute; inset: 0; }
.video-en-vivo__capa { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.video-en-vivo__capa--oculta { opacity: 0; pointer-events: none; }
</style>
