import {
  computed,
  inject,
  provide,
  ref,
  watch,
  type ComputedRef,
  type InjectionKey,
  type Ref,
} from 'vue'
import { countActiveFilters } from '@/utils/filterFeedback'

type FilterFeedback = {
  filters: () => Record<string, any>
  count: ComputedRef<number>
  search: Ref<string>
  clearToken: Ref<number>
  /** Tabelas montadas que exibem a limpeza junto da própria busca. */
  tableControls: Ref<number>
  clear: () => void
  open?: () => void
}
const key: InjectionKey<FilterFeedback> = Symbol('filter-feedback')
export function provideFilterFeedback(options: {
  filters: () => Record<string, any>
  clear: () => void
  open?: () => void
  ignore?: string[]
  count?: () => number
  search?: Ref<string>
  /** Painéis com rascunhos só atualizam a indicação ao iniciar uma consulta. */
  appliedOn?: Ref<boolean>
}) {
  const search = options.search ?? ref('')
  const clearToken = ref(0)
  const appliedCount = ref<number>()
  const readCount = () => options.count?.() ?? countActiveFilters(options.filters(), options.ignore)
  if (options.appliedOn)
    watch(
      options.appliedOn,
      (active) => {
        if (active || appliedCount.value === undefined) appliedCount.value = readCount()
      },
      { immediate: true, flush: 'sync' },
    )
  const feedback: FilterFeedback = {
    filters: options.filters,
    search,
    clearToken,
    tableControls: ref(0),
    open: options.open,
    count: computed(
      () => (appliedCount.value ?? readCount()) + Number(Boolean(search.value.trim())),
    ),
    clear() {
      search.value = ''
      clearToken.value++
      appliedCount.value = undefined
      options.clear()
    },
  }
  provide(key, feedback)
  return feedback
}
export function useFilterFeedback() {
  return inject(key, null)
}
/** A busca da versão móvel participa da mesma contagem e da mesma limpeza. */
export function useMobileFilterFeedback(search: Ref<string>) {
  const feedback = useFilterFeedback()
  if (feedback) {
    watch(
      search,
      (value) => {
        feedback.search.value = value
      },
      { immediate: true },
    )
    watch(
      feedback.clearToken,
      () => {
        search.value = ''
      },
      { flush: 'sync' },
    )
  }
}
