// Notificaciones in-app (patrón DB + polling, sin Pusher/FCM).
// Estado compartido vía useState; el badge se refresca por polling del contador.
interface Notif {
  id: string
  title: string
  body: string
  kind: 'info' | 'success' | 'warning' | 'error'
  icon: string
  action_url: string | null
  read: boolean
  created_at: string
}

// timer a nivel de módulo (SPA, un solo cliente) para no duplicar el polling.
let pollTimer: ReturnType<typeof setInterval> | null = null

export function useNotifications() {
  const api = useApi()
  const authStore = useAuthStore()

  const unreadCount = useState<number>('notif-unread', () => 0)
  const items = useState<Notif[]>('notif-items', () => [])
  const loading = useState<boolean>('notif-loading', () => false)

  async function fetchCount() {
    if (!authStore.isAuthenticated) return
    try {
      const res = await api.get<{ unread_count: number }>('/api/v1/notifications/unread-count')
      unreadCount.value = res.unread_count ?? 0
    } catch { /* silencioso */ }
  }

  async function fetchList() {
    if (!authStore.isAuthenticated) return
    loading.value = true
    try {
      const res = await api.get<{ data: Notif[]; unread_count: number }>('/api/v1/notifications')
      items.value = res.data || []
      unreadCount.value = res.unread_count ?? 0
    } catch { /* silencioso */ }
    finally { loading.value = false }
  }

  async function markRead(id: string) {
    try { await api.post(`/api/v1/notifications/${id}/read`, {}) } catch { /* ignore */ }
    items.value = items.value.filter(n => n.id !== id)
    unreadCount.value = Math.max(0, unreadCount.value - 1)
  }

  async function markAllRead() {
    try { await api.post('/api/v1/notifications/mark-all-read', {}) } catch { /* ignore */ }
    items.value = []
    unreadCount.value = 0
  }

  function startPolling(intervalMs = 20000) {
    if (pollTimer || !process.client) return
    fetchCount()
    pollTimer = setInterval(() => {
      if (!document.hidden) fetchCount()
    }, intervalMs)
  }

  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null }
  }

  return { unreadCount, items, loading, fetchCount, fetchList, markRead, markAllRead, startPolling, stopPolling }
}
