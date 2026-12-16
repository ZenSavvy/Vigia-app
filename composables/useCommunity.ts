export function useCommunity(communityId: string) {
  const api = useApi()
  // useState caches per key — shared across tabs, cleared on full navigation
  const community = useState<any>(`community-${communityId}`, () => null)
  const loading = ref(!community.value)

  onMounted(async () => {
    if (community.value) { loading.value = false; return }
    loading.value = true
    try {
      const res = await api.get<{ data: any }>(`/api/v1/communities/${communityId}`)
      community.value = res.data
    } catch { /* hero won't render, page still works */ }
    finally { loading.value = false }
  })

  return { community, loading }
}
