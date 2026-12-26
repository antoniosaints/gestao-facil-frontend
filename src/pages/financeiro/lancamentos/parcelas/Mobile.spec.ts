import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import http from '@/utils/axios'
import { lancamentoLink } from './columns'
vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('@/components/mobile/MobileBottomBar.vue', () => ({ default: { template: '<div />' } }))
import Mobile from './Mobile.vue'
enableAutoUnmount(afterEach)
beforeEach(() => {
  setActivePinia(createPinia())
  vi.mocked(http.get).mockReset()
})
const row = {
  id: 81,
  lancamentoId: 12,
  descricao: 'Contrato',
  numero: 3,
  totalParcelas: 10,
  valor: 50,
  tipo: 'RECEITA',
  status: 'PENDENTE',
  vencimento: '2026-12-25T03:00:00Z',
  dataPagamento: null,
  categoria: { id: 1, nome: 'Serviços' },
}
const response = (page = 1, totalPages = 3) => ({
  data: { data: [row], page, totalPages, total: 21 },
})
const mountMobile = () => shallowMount(Mobile, { global: { stubs: { RouterLink: true } } })

it('pagina parcelas e preserva os filtros; Gerenciar usa o lançamento de origem', async () => {
  vi.mocked(http.get).mockImplementation(
    (_url, config) => Promise.resolve(response(config!.params.page)) as any,
  )
  const store = useLancamentosStore()
  Object.assign(store.filters, {
    modalidade: 'PARCELADOS',
    categoriaId: 53,
    inicio: '2026-12-01',
    fim: '2026-12-31',
    status: 'PENDENTE',
  })
  store.setTableSearch('Contrato')
  const wrapper = mountMobile()
  await flushPromises()
  const vm = wrapper.vm as any
  await vm.load(2)
  expect(vm.currentPage).toBe(2)
  expect(http.get).toHaveBeenLastCalledWith(
    '/lancamentos/parcelas/tabela',
    expect.objectContaining({
      params: expect.objectContaining({
        page: 2,
        pageSize: 10,
        modalidade: 'PARCELADOS',
        categoriaId: 53,
        inicio: '2026-12-01',
        search: 'Contrato',
      }),
    }),
  )
  expect(lancamentoLink(vm.rows[0])).toEqual({ path: '/financeiro/detalhes', query: { id: 12 } })
  store.filters.status = 'ATRASADO'
  store.updateTable()
  await flushPromises()
  expect(vm.currentPage).toBe(1)
  expect(vi.mocked(http.get).mock.lastCall![1]!.params.status).toBe('ATRASADO')
})

it('corrige a página após redução dos resultados e permite recuperar uma falha', async () => {
  vi.mocked(http.get)
    .mockResolvedValueOnce(response())
    .mockResolvedValueOnce(response(3, 2))
    .mockResolvedValueOnce(response(2, 2))
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(response(1, 0))
  const wrapper = mountMobile()
  await flushPromises()
  const vm = wrapper.vm as any
  await vm.load(3)
  expect(vm.currentPage).toBe(2)
  expect(vi.mocked(http.get).mock.lastCall![1]!.params.page).toBe(2)
  await vm.load(1)
  expect(vm.error).toContain('Não foi possível atualizar')
  expect(vm.rows).toHaveLength(1)
  await vm.load(1)
  expect(vm.error).toBe('')
  expect(vm.totalPages).toBe(1)
})

it('limpa a busca junto com os filtros e descarta a resposta da consulta anterior', async () => {
  let finish: (value: any) => void = () => {}
  vi.mocked(http.get)
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    .mockResolvedValue(response())
  const store = useLancamentosStore()
  store.setTableSearch('antiga')
  const wrapper = mountMobile()
  const vm = wrapper.vm as any
  store.clearTableSearch()
  store.updateTable()
  await flushPromises()
  finish(response(3))
  await flushPromises()
  expect(vm.currentPage).toBe(1)
  expect(vm.searchQuery).toBe('')
  expect(vi.mocked(http.get).mock.lastCall![1]!.params.search).toBe('')
})
