import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { shallowMount, flushPromises, enableAutoUnmount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'

vi.mock('./tabela/Tabela.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./tabela/Mobile.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./parcelas/Tabela.vue', () => ({
  default: { name: 'TabelaParcelas', template: '<div data-testid="parcelas-desktop" />' },
}))
vi.mock('./parcelas/Mobile.vue', () => ({
  default: { name: 'MobileParcelas', template: '<div data-testid="parcelas-mobile" />' },
}))
vi.mock('./formulario/LancamentoModal.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./modais/ModalLoteLancamentos.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./modais/GerarDRE.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./modais/FormularioEfertivar.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./modais/ModalParcela.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./modais/GerarCobranca.vue', () => ({ default: { template: '<div />' } }))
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
  localStorage.removeItem('gestaofacil:lancamentos:por-parcelas')
  warnings.mockClear()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
})
afterEach(() => {
  localStorage.removeItem('gestaofacil:lancamentos:por-parcelas')
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

async function setup() {
  const wrapper = shallowMount(Home)
  await flushPromises()
  return { wrapper, vm: wrapper.vm as any, store: useLancamentosStore() }
}

describe('Filtros dos lançamentos', () => {
  it('limpa a seleção de parcelas ao mudar busca ou visão, mas a mantém ao atualizar dados', async () => {
    const { vm, store } = await setup()
    const row = {
      id: 81,
      lancamentoId: 12,
      descricao: 'Contrato',
      numero: 1,
      valor: 50,
      pago: false,
    } as any
    vm.loteParcelas.marcar(row, true)
    store.updateTable()
    await nextTick()
    expect(vm.loteParcelas.total.value).toBe(1)
    store.setTableSearch('Curso')
    await nextTick()
    expect(vm.loteParcelas.total.value).toBe(0)
    vm.loteParcelas.marcar(row, true)
    vm.alternarVisaoParcelas(true)
    expect(vm.loteParcelas.total.value).toBe(0)
  })
  it('mantém a escolha de parcelas ao reabrir e persiste também a volta à visão agrupada', async () => {
    const first = await setup()
    expect(first.vm.porParcelas).toBe(false)
    first.vm.alternarVisaoParcelas(true)
    expect(localStorage.getItem('gestaofacil:lancamentos:por-parcelas')).toBe('true')
    first.wrapper.unmount()
    const second = await setup()
    expect(second.vm.porParcelas).toBe(true)
    expect(second.wrapper.findComponent({ name: 'TabelaParcelas' }).exists()).toBe(true)
    second.vm.alternarVisaoParcelas(false)
    expect(localStorage.getItem('gestaofacil:lancamentos:por-parcelas')).toBe('false')
    second.wrapper.unmount()
    expect((await setup()).vm.porParcelas).toBe(false)
  })

  it('ignora uma preferência inválida e continua alternando se o storage estiver bloqueado', async () => {
    localStorage.setItem('gestaofacil:lancamentos:por-parcelas', 'inválido')
    expect((await setup()).vm.porParcelas).toBe(false)
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Bloqueado')
    })
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Bloqueado')
    })
    try {
      const { vm } = await setup()
      expect(vm.porParcelas).toBe(false)
      expect(() => vm.alternarVisaoParcelas(true)).not.toThrow()
      expect(vm.porParcelas).toBe(true)
    } finally {
      getItem.mockRestore()
      setItem.mockRestore()
    }
  })

  it('alterna a visão mantendo busca e filtros atuais, sem restaurar filtros antigos do destino', async () => {
    const { vm, store } = await setup()
    store.filters.categoriaId = 53
    store.filters.inicio = '2026-12-01'
    store.setTableSearch('Contrato')
    store.addSelectedId(12)
    localStorage.setItem(
      'gestaofacil:datatable:financeiro-lancamentos:parcelas',
      JSON.stringify({
        version: 1,
        pageIndex: 8,
        pageSize: 20,
        search: 'antiga',
        sorting: [],
        columnVisibility: { tipo: false },
        filters: { categoriaId: 1 },
      }),
    )
    vm.alternarVisaoParcelas(true)
    await nextTick()
    expect(vm.porParcelas).toBe(true)
    expect(store.selectedIds).toEqual([])
    expect(store.filters).toMatchObject({ categoriaId: 53, inicio: '2026-12-01' })
    expect(store.tableSearch).toBe('Contrato')
    const saved = JSON.parse(
      localStorage.getItem('gestaofacil:datatable:financeiro-lancamentos:parcelas')!,
    )
    expect(saved).toMatchObject({
      pageIndex: 0,
      pageSize: 20,
      search: 'Contrato',
      filters: { categoriaId: 53 },
      columnVisibility: { tipo: false },
    })
    vm.alternarVisaoParcelas(false)
    expect(vm.porParcelas).toBe(false)
    expect(store.tableSearch).toBe('Contrato')
    localStorage.removeItem('gestaofacil:datatable:financeiro-lancamentos:parcelas')
  })
  it.each([
    ['2027-01-01T02:59:59.999Z', '2026-12-01', '2026-12-31', '2026-11-01', '2026-11-30'],
    ['2027-01-01T03:00:00.000Z', '2027-01-01', '2027-01-31', '2026-12-01', '2026-12-31'],
    ['2026-03-01T02:59:59.999Z', '2026-02-01', '2026-02-28', '2026-01-01', '2026-01-31'],
    ['2026-03-01T03:00:00.000Z', '2026-03-01', '2026-03-31', '2026-02-01', '2026-02-28'],
    ['2024-03-01T02:59:59.999Z', '2024-02-01', '2024-02-29', '2024-01-01', '2024-01-31'],
  ])(
    'Este mês e Mês passado respeitam Brasília no instante %s',
    async (instant, inicio, fim, previousStart, previousEnd) => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(instant))
      const { vm, store } = await setup()
      vm.applyQuickFilter(vm.quickFilters.find((filter: any) => filter.id === 'MES_ATUAL'))
      vm.applyQuickFilter(vm.quickFilters.find((filter: any) => filter.id === 'PARCELADOS'))
      expect(store.filters).toMatchObject({ inicio, fim, modalidade: 'PARCELADOS' })
      vm.applyQuickFilter(vm.quickFilters.find((filter: any) => filter.id === 'MES_PASSADO'))
      expect(store.filters).toMatchObject({
        inicio: previousStart,
        fim: previousEnd,
        modalidade: 'PARCELADOS',
      })
      vm.filtrarPeriodoTabela('TODOS')
      expect(store.filters).toMatchObject({ inicio: null, fim: null, modalidade: 'PARCELADOS' })
    },
  )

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
