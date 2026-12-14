import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, reactive } from 'vue'
import { provideListingContext, useListingContext } from './useListingContext'
import { useServerTable } from './useServerTable'
import { saveServerTableState } from './serverTableState'

const get = vi.hoisted(() => vi.fn())
vi.mock('@/utils/axios', () => ({ default: { get } }))
enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  get.mockReset().mockImplementation(async (_url, options) => ({
    data: { data: [], total: 30, totalPages: 3, page: options.params.page, pageSize: 10 },
  }))
})

function setup(clienteId?: number) {
  const store = reactive({ filters: { update: false, status: 'PAGO', clienteId: 99 as number | null } })
  let listing!: ReturnType<typeof provideListingContext<typeof store.filters>>
  let table!: ReturnType<typeof useServerTable>
  const Probe = defineComponent({ setup() {
    const context = useListingContext(store)
    table = useServerTable('/registros', [], context.filters, context.stateKey)
    return () => h('div')
  } })
  const wrapper = mount(defineComponent({ setup() {
    listing = provideListingContext(store, {
      name: 'lancamentos', clienteId,
      defaults: { update: false, status: 'TODOS', clienteId: null },
    })
    return () => h(Probe)
  } }))
  return { store, listing, table, wrapper }
}

describe('listagens no contexto do cliente', () => {
  it('combina filtros e paginação mantendo o cliente e os filtros globais independentes', async () => {
    const { listing, table, store } = setup(7)
    await flushPromises()
    expect(get.mock.lastCall?.[1].params).toMatchObject({ clienteId: 7, status: 'TODOS' })
    listing.filters.status = 'PENDENTE'
    await flushPromises()
    table.pageIndex.value = 1
    await flushPromises()
    expect(get.mock.lastCall?.[1].params).toMatchObject({ clienteId: 7, status: 'PENDENTE', page: 2 })
    expect(store.filters).toEqual({ update: false, status: 'PAGO', clienteId: 99 })
  })

  it('não troca o cliente ao limpar filtros nem ao restaurar um estado salvo', async () => {
    saveServerTableState('cliente:7:lancamentos', {
      pageIndex: 1, pageSize: 10, search: 'Internet', sorting: [], columnVisibility: {},
      filters: { clienteId: 99, status: 'PENDENTE' },
    })
    const { listing } = setup(7)
    await flushPromises()
    expect(get.mock.lastCall?.[1].params).toMatchObject({ clienteId: 7, search: 'Internet', page: 2, status: 'PENDENTE' })
    listing.filters.clienteId = null
    listing.filters.status = 'TODOS'
    await flushPromises()
    expect(get.mock.lastCall?.[1].params).toMatchObject({ clienteId: 7, page: 1, status: 'TODOS' })
  })

  it('recarrega após ações da store preservando a página e a restrição do cliente', async () => {
    const { table, store } = setup(7)
    await flushPromises()
    table.pageIndex.value = 1
    await flushPromises()
    const before = get.mock.calls.length
    store.filters.update = true
    await flushPromises()
    expect(get.mock.calls.length).toBeGreaterThan(before)
    expect(get.mock.lastCall?.[1].params).toMatchObject({ clienteId: 7, page: 2, update: true })
  })

  it('separa o estado e a busca entre clientes e mantém o comportamento da tela principal', async () => {
    const first = setup(7)
    first.listing.setTableSearch('Internet')
    first.listing.clearTableSearch()
    expect(first.listing.clearSearchToken.value).toBe(1)
    expect(first.listing.tableSearch.value).toBe('')
    const second = setup(8)
    expect(second.listing.stateKey).not.toBe(first.listing.stateKey)
    expect(second.listing.clearSearchToken.value).toBe(0)
    const main = setup()
    expect(main.listing.filters).toBe(main.store.filters)
    expect(main.listing.stateKey).toBeUndefined()
    main.listing.filters.status = 'PENDENTE'
    expect(main.store.filters.status).toBe('PENDENTE')
  })
})
