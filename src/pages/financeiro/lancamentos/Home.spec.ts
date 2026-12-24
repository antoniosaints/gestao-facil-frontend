import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { shallowMount, flushPromises, enableAutoUnmount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'

vi.mock('./tabela/Tabela.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./tabela/Mobile.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./formulario/LancamentoModal.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./modais/ModalLoteLancamentos.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./modais/GerarDRE.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/pages/clientes/modais/ClientesModal.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('@/composables/useSocketEvent', () => ({ useSocketEvent: vi.fn() }))
vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: {
    listarContas: vi.fn().mockResolvedValue({ data: [] }),
    listarCategorias: vi.fn().mockResolvedValue({ data: [] }),
  },
}))
const warnings = vi.hoisted(() => vi.fn())
vi.mock('vue-toastification', () => ({ useToast: () => ({ warning: warnings }) }))
import Home from './Home.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  setActivePinia(createPinia())
  warnings.mockClear()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
})
afterEach(() => vi.unstubAllGlobals())

async function setup() {
  const wrapper = shallowMount(Home)
  await flushPromises()
  return { wrapper, vm: wrapper.vm as any, store: useLancamentosStore() }
}

describe('Filtros dos lançamentos', () => {
  it('mantém filtros rápidos no desktop e combina os controles da tabela sem perder a busca', async () => {
    const { wrapper, vm, store } = await setup()
    expect(wrapper.find('section[aria-label="Filtros rápidos de lançamentos"]').exists()).toBe(true)
    store.filters.clienteId = 7
    store.filters.tipo = 'DESPESA'
    store.setTableSearch('Contrato')
    vm.filtrarCategoriaTabela('8')
    vm.filtrarStatusTabela('PAGO')
    vm.filtrarPeriodoTabela('MES_ATUAL')
    expect(store.filters).toMatchObject({
      clienteId: 7,
      tipo: 'DESPESA',
      categoriaId: 8,
      status: 'PAGO',
      inicio: expect.stringMatching(/-01$/),
    })
    expect(store.tableSearch).toBe('Contrato')
    vm.filtrarPeriodoTabela('TODOS')
    expect(store.filters).toMatchObject({ inicio: null, fim: null, categoriaId: 8, status: 'PAGO' })
    vm.filtrarCategoriaTabela(null)
    expect(store.filters).toMatchObject({ categoriaId: null, status: 'PAGO', clienteId: 7 })
  })
  it('abre novo lançamento com o cliente do detalhe e sem dados do formulário anterior', async () => {
    const store = useLancamentosStore()
    store.form.id = 99
    store.form.clienteId = 18
    store.form.descricao = 'Outro cliente'
    const wrapper = shallowMount(Home, { props: { clienteId: 7 } })
    await flushPromises()
    ;(wrapper.vm as any).openSave()
    expect(store.openModal).toBe(true)
    expect(store.form).toMatchObject({ id: null, clienteId: 7, descricao: '', tipo: 'RECEITA' })
  })
  it('ativa e desativa cada atalho e troca entre opções do mesmo grupo', async () => {
    const { vm, store } = await setup()
    for (const filter of vm.quickFilters) {
      vm.applyQuickFilter(filter)
      expect(vm.isQuickFilterActive(filter)).toBe(true)
      vm.applyQuickFilter(filter)
      expect(vm.isQuickFilterActive(filter)).toBe(false)
    }
    for (const [first, second] of [
      ['MES_ATUAL', 'MES_PASSADO'],
      ['RECEITAS', 'DESPESAS'],
      ['PENDENTES', 'ATRASADAS'],
      ['PARCELADOS', 'RECORRENTES'],
    ]) {
      const a = vm.quickFilters.find((filter: any) => filter.id === first)
      const b = vm.quickFilters.find((filter: any) => filter.id === second)
      vm.applyQuickFilter(a)
      vm.applyQuickFilter(b)
      expect(vm.isQuickFilterActive(a)).toBe(false)
      expect(vm.isQuickFilterActive(b)).toBe(true)
    }
    expect(store.filters).toMatchObject({
      tipo: 'DESPESA',
      status: 'ATRASADO',
      modalidade: 'RECORRENTES',
    })
  })

  it('combina e alterna filtros rápidos sem perder filtros gerais aplicados', async () => {
    const { vm, store } = await setup()
    store.filters.clienteId = 7
    store.filters.valorMinimo = '50,00'
    for (const id of ['RECEITAS', 'PENDENTES', 'PARCELADOS', 'MES_ATUAL']) {
      vm.applyQuickFilter(vm.quickFilters.find((filter: any) => filter.id === id))
    }
    expect(store.filters).toMatchObject({
      tipo: 'RECEITA',
      status: 'PENDENTE',
      modalidade: 'PARCELADOS',
      clienteId: 7,
      valorMinimo: '50,00',
    })
    expect(store.filters.inicio).toMatch(/^\d{4}-\d{2}-01$/)
    const pendentes = vm.quickFilters.find((filter: any) => filter.id === 'PENDENTES')
    expect(vm.isQuickFilterActive(pendentes)).toBe(true)
    vm.applyQuickFilter(pendentes)
    expect(store.filters.status).toBe('TODOS')
    expect(store.filters.tipo).toBe('RECEITA')
    expect(store.filters.modalidade).toBe('PARCELADOS')
  })

  it('descarta alterações canceladas antes de usar um filtro rápido ou reabrir o painel', async () => {
    const { vm, store } = await setup()
    vm.openFiltersModal = true
    await nextTick()
    vm.filtros.clienteId = 99
    vm.filtros.status = 'PAGO'
    vm.openFiltersModal = false
    await nextTick()
    const pendentes = vm.quickFilters.find((filter: any) => filter.id === 'PENDENTES')
    vm.applyQuickFilter(pendentes)
    expect(store.filters.clienteId).toBeNull()
    expect(store.filters.status).toBe('PENDENTE')
    vm.openFiltersModal = true
    await nextTick()
    expect(vm.filtros.clienteId).toBeNull()
    expect(vm.filtros.status).toBe('PENDENTE')
  })

  it('aplica filtros gerais, valida intervalos e limpa busca junto com todos os filtros', async () => {
    const { vm, store } = await setup()
    vm.filtros.inicio = '2026-12-31'
    vm.filtros.fim = '2026-12-01'
    vm.applyFilters()
    expect(warnings).toHaveBeenCalledTimes(1)
    expect(store.filters.inicio).toBeNull()
    vm.filtros.inicio = '2026-12-01'
    vm.filtros.valorMinimo = '200,00'
    vm.filtros.valorMaximo = '100,00'
    vm.applyFilters()
    expect(warnings).toHaveBeenCalledTimes(2)
    vm.filtros.valorMaximo = '500,00'
    vm.filtros.contaFinanceiraId = '5'
    vm.filtros.categoriaId = '8'
    vm.filtros.clienteId = 9
    vm.filtros.ignorado = 'SEM_PARCELA_IGNORADA'
    vm.applyFilters()
    expect(store.filters).toMatchObject({
      inicio: '2026-12-01',
      contaFinanceiraId: 5,
      categoriaId: 8,
      clienteId: 9,
      ignorado: 'SEM_PARCELA_IGNORADA',
      valorMinimo: '200,00',
      valorMaximo: '500,00',
    })
    store.setTableSearch('cliente')
    vm.clearAndApplyFilters()
    expect(store.tableSearch).toBe('')
    expect(store.filters).toMatchObject({
      inicio: null,
      fim: null,
      contaFinanceiraId: null,
      categoriaId: null,
      clienteId: null,
      valorMinimo: null,
      valorMaximo: null,
      ignorado: 'TODOS',
      status: 'TODOS',
      modalidade: 'TODOS',
      tipo: 'TODOS',
    })
    expect(vm.hasActiveFilters).toBe(false)
  })
})
