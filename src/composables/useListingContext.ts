import { computed, inject, onBeforeUnmount, provide, reactive, ref, watch, type InjectionKey, type Ref } from 'vue'

type ListingStore<T> = {
  filters: T
  tableSearch?: string
  clearSearchToken?: number
  setTableSearch?: (value: string) => void
  clearTableSearch?: () => void
  resetSelectedIds?: () => void
}

type ListingContext = {
  filters: Record<string, any>
  clienteId?: number
  stateKey?: string
  tableSearch: Ref<string>
  clearSearchToken: Ref<number>
  setTableSearch: (value: string) => void
  clearTableSearch: () => void
}

const listingContextKey: InjectionKey<ListingContext> = Symbol('listing-context')

function defaultContext<T extends Record<string, any>>(store: ListingStore<T>): ListingContext {
  return {
    filters: store.filters,
    tableSearch: computed(() => store.tableSearch || ''),
    clearSearchToken: computed(() => store.clearSearchToken || 0),
    setTableSearch: value => store.setTableSearch?.(value),
    clearTableSearch: () => store.clearTableSearch?.(),
  }
}

/** A mesma tela pode operar no cadastro do cliente sem alterar seus filtros globais. */
export function provideListingContext<T extends Record<string, any>>(
  store: ListingStore<T>,
  options: { name: string; clienteId?: number; defaults: T },
) {
  const context = defaultContext(store)
  if (options.clienteId) {
    store.resetSelectedIds?.()
    onBeforeUnmount(() => store.resetSelectedIds?.())
    const filters = reactive({ ...options.defaults, update: store.filters.update })
    // Busca, limpeza e restauração do estado da tabela nunca removem o cliente.
    Object.defineProperty(filters, 'clienteId', {
      enumerable: true,
      get: () => options.clienteId,
      set: () => {},
    })
    watch(() => store.filters.update, value => { filters.update = value })
    const tableSearch = ref('')
    const clearSearchToken = ref(0)
    Object.assign(context, {
      filters,
      clienteId: options.clienteId,
      stateKey: `cliente:${options.clienteId}:${options.name}`,
      tableSearch,
      clearSearchToken,
      setTableSearch: (value: string) => { tableSearch.value = value },
      clearTableSearch: () => {
        tableSearch.value = ''
        clearSearchToken.value++
      },
    })
  }
  provide(listingContextKey, context)
  return context as Omit<ListingContext, 'filters'> & { filters: T }
}

export function useListingContext<T extends Record<string, any>>(store: ListingStore<T>) {
  return (inject(listingContextKey, null) ?? defaultContext(store)) as Omit<ListingContext, 'filters'> & { filters: T }
}
