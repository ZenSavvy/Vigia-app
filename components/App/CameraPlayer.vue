<template>
  <div class="cam-player">
    <video
      ref="videoRef"
      class="cam-player__video"
      autoplay
      muted
      playsinline
      :poster="undefined"
    />
    <div v-if="state === 'loading'" class="cam-player__overlay">
      <span class="material-symbols-outlined spinning">progress_activity</span>
    </div>
    <div v-else-if="state === 'error'" class="cam-player__overlay cam-player__overlay--error">
      <span class="material-symbols-outlined">videocam_off</span>
      <span>Sin señal</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import Hls from 'hls.js'

const props = defineProps<{ src: string; active?: boolean }>()

const videoRef = ref<HTMLVideoElement | null>(null)
const state = ref<'loading' | 'playing' | 'error'>('loading')
let hls: Hls | null = null

function destroy() {
  if (hls) { hls.destroy(); hls = null }
  if (videoRef.value) { videoRef.value.pause(); videoRef.value.src = '' }
}

function init() {
  const video = videoRef.value
  if (!video || !props.src) return

  destroy()

  if (Hls.isSupported()) {
    hls = new Hls({ lowLatencyMode: true, liveSyncDurationCount: 1 })
    hls.loadSource(props.src)
    hls.attachMedia(video)
    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      state.value = 'playing'
      video.play().catch(() => {})
    })
    hls.on(Hls.Events.ERROR, (_e, data) => {
      if (data.fatal) state.value = 'error'
    })
  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = props.src
    video.addEventListener('loadedmetadata', () => { state.value = 'playing'; video.play() }, { once: true })
    video.addEventListener('error', () => { state.value = 'error' }, { once: true })
  } else {
    state.value = 'error'
  }
}

// Watch the ref directly with flush:'post' — works correctly inside Teleport+Transition
// where onMounted fires before the DOM element is actually committed
watch(videoRef, (el) => {
  if (el && props.active !== false) init()
}, { flush: 'post' })

onUnmounted(destroy)
watch(() => props.src, init)
watch(() => props.active, (val) => {
  if (val) init()
  else destroy()
})
</script>

<style scoped>
.cam-player { position: relative; width: 100%; height: 100%; background: #06070c; }
.cam-player__video { width: 100%; height: 100%; object-fit: cover; display: block; }
.cam-player__overlay {
  position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 0.375rem;
  background: rgba(0,0,0,0.5);
  .material-symbols-outlined { font-size: 28px; color: rgba(255,255,255,0.4); }
  span:last-child { font-size: 0.65rem; color: rgba(255,255,255,0.4); }
  &--error .material-symbols-outlined { color: rgba(255,59,48,0.6); }
}
@keyframes spin { to { transform: rotate(360deg); } }
.spinning { animation: spin 1s linear infinite; }
</style>
