// La versión que se enseña en Perfil.
//
// Estaba escrita a mano ("2.4.0") y no coincidía con ningún build publicado: el
// residente que la citaba para reportar un problema daba un número inexistente.
// En la app nativa se le pregunta al sistema —es exactamente lo que aparece en
// la ficha de la tienda— y en web se usa la horneada en el build.
export function useAppVersion() {
  const config = useRuntimeConfig()
  const version = ref(String(config.public.appVersion || ''))

  onMounted(async () => {
    if (!isNativeApp()) return
    try {
      const { App } = await import('@capacitor/app')
      const info = await App.getInfo()
      version.value = info.build ? `${info.version} (${info.build})` : info.version
    } catch { /* se queda con la del build */ }
  })

  return version
}
