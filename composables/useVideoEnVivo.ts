// Reglas del video MJPEG de los porteros (`/devices/:id/live`), compartidas
// por Inicio, Accesos y Cámaras.
//
// El API reparte una sola conexión por portero (AkuvoxVideoRelay), pero cada
// <img> con esa URL ocupa un hilo del servidor mientras esté abierta; con
// muchos a la vez el API deja de atender lo demás, incluido abrir la puerta.
// Por eso:
//
// 1. Con la app en segundo plano no se pide video: `activo` se apaga, el v-if
//    quita el <img> y el navegador cierra la conexión.
// 2. El API cierra cada stream a los 55 s y el <img> se quedaría con el último
//    cuadro congelado, diciendo "EN VIVO". `ciclo` cambia antes; usado como
//    :key, vuelve a montar el <img> y reconecta.
//
// 45 s: el API cierra cada stream a los 55 s, porque Cloud Run no le avisa
// cuando el navegador se va y un stream abandonado ocupaba un hilo 300 s.
const RECONECTAR_CADA_MS = 45 * 1000

export function useVideoEnVivo() {
  const activo = ref(true)
  const ciclo = ref(0)
  let reloj: ReturnType<typeof setInterval> | null = null

  function alCambiarVisibilidad() {
    activo.value = document.visibilityState === 'visible'
    // Al volver, conexión nueva: la anterior ya se cerró.
    if (activo.value) ciclo.value++
  }

  onMounted(() => {
    activo.value = document.visibilityState === 'visible'
    document.addEventListener('visibilitychange', alCambiarVisibilidad)
    reloj = setInterval(() => { if (activo.value) ciclo.value++ }, RECONECTAR_CADA_MS)
  })
  onUnmounted(() => {
    document.removeEventListener('visibilitychange', alCambiarVisibilidad)
    if (reloj) clearInterval(reloj)
  })

  // Un error del <img> casi siempre es pasajero: el API reparte una sola
  // conexión por portero, y abrir la puerta o leer el historial la cortan unos
  // segundos mientras usan el túnel. Rendirse al primer error dejaba "Cámara
  // sin señal" hasta recargar (2026-10-17). Se reintenta solo, con
  // espera creciente; solo después de MAX_REINTENTOS se muestra el aviso.
  const fallas = ref(0)
  const reintentando = ref(false)
  let temporizador: ReturnType<typeof setTimeout> | null = null

  /** Llamar en @error. Devuelve false cuando ya hay que mostrar el aviso. */
  function alFallar(): boolean {
    if (fallas.value >= MAX_REINTENTOS) { reintentando.value = false; return false }
    fallas.value++
    reintentando.value = true
    if (temporizador) clearTimeout(temporizador)
    temporizador = setTimeout(() => { reintentando.value = false; ciclo.value++ }, 2000 * fallas.value)
    return true
  }
  /** Llamar en @load (llegó un cuadro) o al reintentar a mano. */
  function reiniciarFallas() { fallas.value = 0 }

  onUnmounted(() => { if (temporizador) clearTimeout(temporizador) })

  return { activo, ciclo, reintentando, alFallar, reiniciarFallas }
}

const MAX_REINTENTOS = 4
