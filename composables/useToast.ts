// useToast — global success/error toast queue for the resident app.
export type ToastKind = 'success' | 'error' | 'info'

export interface ToastItem {
  id: number
  message: string
  kind: ToastKind
}

let seq = 0

export function useToast() {
  const toasts = useState<ToastItem[]>('toasts', () => [])

  function show(message: string, kind: ToastKind = 'success', ms = 2600) {
    const id = ++seq
    toasts.value = [...toasts.value, { id, message, kind }]
    if (import.meta.client) {
      setTimeout(() => dismiss(id), ms)
    }
  }

  function dismiss(id: number) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  const success = (m: string) => show(m, 'success')
  const error = (m: string) => show(m, 'error')
  const info = (m: string) => show(m, 'info')

  return { toasts, show, dismiss, success, error, info }
}
