import { computed, onScopeDispose, ref } from 'vue'

/** Mantém a última resposta visível e só permite publicar a consulta mais recente. */
export function useViewRequest() {
  const loading = ref(true)
  const hasLoaded = ref(false)
  const error = ref('')
  const initialLoading = computed(() => loading.value && !hasLoaded.value)
  let sequence = 0
  let controller: AbortController | undefined
  let disposed = false

  async function run<T>(fetch: (signal: AbortSignal) => Promise<T>, apply: (value: T) => void) {
    if (disposed) return false
    const id = ++sequence
    controller?.abort()
    controller = new AbortController()
    loading.value = true
    error.value = ''
    try {
      const value = await fetch(controller.signal)
      if (id !== sequence || disposed) return false
      apply(value)
      hasLoaded.value = true
      return true
    } catch {
      if (id === sequence && !disposed) {
        error.value = hasLoaded.value
          ? 'Não foi possível atualizar. Os dados exibidos são da última consulta concluída e podem corresponder aos filtros anteriores.'
          : 'Não foi possível carregar os dados.'
      }
      return false
    } finally {
      if (id === sequence && !disposed) loading.value = false
    }
  }

  onScopeDispose(() => {
    disposed = true
    sequence++
    controller?.abort()
  })
  return { loading, hasLoaded, error, initialLoading, run }
}
