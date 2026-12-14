import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import http from '@/utils/axios'

vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('@/components/financeiro/VinculoCartaoLancamento.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/components/mobile/MobileBottomBar.vue', () => ({ default: { template: '<div />' } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))
import Mobile from './Mobile.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  setActivePinia(createPinia())
  vi.mocked(http.get).mockReset()
})
const response = (page = 1, totalPages = 3) => ({ data: { data: [], pagination: { page, totalPages } } })

describe('Filtros e paginação de lançamentos no celular', () => {
  it('envia todos os filtros e volta à primeira página ao aplicar novos critérios', async () => {
    vi.mocked(http.get).mockImplementation((_url, config) => Promise.resolve(response(config!.params.page)) as any)
    const store = useLancamentosStore()
    Object.assign(store.filters, { tipo: 'DESPESA', status: 'PENDENTE', modalidade: 'PARCELADOS', origem: 'ASSINATURA_PAGAR', ignorado: 'COM_PARCELA_IGNORADA', contaFinanceiraId: 2, categoriaId: 3, clienteId: 4, inicio: '2026-12-01', fim: '2026-12-31', valorMinimo: '100,00', valorMaximo: '500,00' })
    const wrapper = shallowMount(Mobile, { global: { stubs: { RouterLink: true } } })
    await flushPromises()
    const vm = wrapper.vm as any
    await vm.nextPage()
    await flushPromises()
    expect(vm.currentPage).toBe(2)
    store.filters.status = 'ATRASADO'
    store.updateTable()
    await flushPromises()
    expect(vi.mocked(http.get).mock.lastCall![1]!.params).toMatchObject({ page: 1, limit: 10, tipo: 'DESPESA', status: 'ATRASADO', modalidade: 'PARCELADOS', origem: 'ASSINATURA_PAGAR', ignorado: 'COM_PARCELA_IGNORADA', contaFinanceiraId: 2, categoriaId: 3, clienteId: 4, inicio: '2026-12-01', fim: '2026-12-31', valorMinimo: '100,00', valorMaximo: '500,00' })
    expect(vm.currentPage).toBe(1)
  })

  it('recupera a última página válida e mantém ao menos uma página quando não há registros', async () => {
    vi.mocked(http.get).mockResolvedValueOnce(response(1)).mockResolvedValueOnce(response(3, 2)).mockResolvedValueOnce(response(2, 2)).mockResolvedValueOnce(response(1, 0))
    const wrapper = shallowMount(Mobile, { global: { stubs: { RouterLink: true } } })
    await flushPromises()
    const vm = wrapper.vm as any
    await vm.renderListaVendas(3)
    expect(vi.mocked(http.get).mock.lastCall![1]!.params.page).toBe(2)
    expect(vm.currentPage).toBe(2)
    expect(vm.requestedPage).toBe(2)
    await vm.renderListaVendas(1)
    expect(vm.currentPage).toBe(1)
    expect(vm.totalPages).toBe(1)
  })

  it('limpa a busca junto com os filtros e ignora respostas anteriores', async () => {
    let finish: (value: any) => void = () => {}
    vi.mocked(http.get).mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
      .mockResolvedValue(response())
    const store = useLancamentosStore()
    store.setTableSearch('antiga')
    const wrapper = shallowMount(Mobile, { global: { stubs: { RouterLink: true } } })
    const vm = wrapper.vm as any
    store.clearTableSearch()
    store.updateTable()
    await flushPromises()
    finish(response(3))
    await flushPromises()
    expect(vm.currentPage).toBe(1)
    expect(vm.searchQuery).toBe('')
    expect(vi.mocked(http.get).mock.lastCall![1]!.params).toMatchObject({ page: 1, search: '' })
  })
})
