import type { Ref, ComputedRef } from 'vue'

// Fetches a URL that requires Authorization (Bearer token) and returns a blob
// object URL safe to use as <img src>. Handles cleanup on unmount.
export function useAuthImage(url: Ref<string> | ComputedRef<string>) {
  const authStore = useAuthStore()
  const config = useRuntimeConfig()

  const src = ref('')
  const loading = ref(false)
  const error = ref(false)
  let activeObjectUrl = ''

  const cleanup = () => {
    if (activeObjectUrl) {
      URL.revokeObjectURL(activeObjectUrl)
      activeObjectUrl = ''
    }
  }

  watch(
    url,
    async (newUrl) => {
      cleanup()
      src.value = ''
      error.value = false

      if (!newUrl) return

      loading.value = true
      try {
        const fullUrl = newUrl.startsWith('http')
          ? newUrl
          : `${config.public.apiBase}${newUrl}`

        const res = await fetch(fullUrl, {
          headers: authStore.token ? { Authorization: `Bearer ${authStore.token}` } : {},
        })

        if (!res.ok) {
          error.value = true
          return
        }

        const blob = await res.blob()
        activeObjectUrl = URL.createObjectURL(blob)
        src.value = activeObjectUrl
      } catch {
        error.value = true
      } finally {
        loading.value = false
      }
    },
    { immediate: true },
  )

  onUnmounted(cleanup)

  return { src, loading, error }
}
