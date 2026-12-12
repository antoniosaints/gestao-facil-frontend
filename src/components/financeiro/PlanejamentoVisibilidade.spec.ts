import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount, shallowMount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUiStore } from '@/stores/ui/uiStore'
import { ContaRepository } from '@/repositories/conta-repository'
import { PlanejamentoFinanceiroRepository as repo } from '@/repositories/planejamento-financeiro-repository'
import Painel from '@/pages/financeiro/lancamentos/Dashboard.vue'
import Resumo from './PlanejamentoResumoCard.vue'

vi.mock('@/components/graficos/BarChart.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/components/graficos/LineChart.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/composables/useSocketEvent', () => ({ useSocketEvent: () => {} }))
vi.mock('vue-toastification', () => ({
  POSITION: { BOTTOM_RIGHT: 'bottom-right' },
  useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }),
}))
vi.mock('@/repositories/conta-repository', () => ({ ContaRepository: { getParametros: vi.fn() } }))
vi.mock('@/repositories/planejamento-financeiro-repository', () => ({
  PlanejamentoFinanceiroRepository: { caixinhas: vi.fn(), cartoes: vi.fn() },
}))
vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: {
    listarContas: async () => ({ data: [] }),
    listarCategorias: async () => ({ data: [] }),
    getDashboardVisaoGeral: async () => ({
      data: {
        cards: {},
        graficos: {
          fluxo: { labels: [], datasets: [] },
          categorias: { labels: [], datasets: [] },
          status: { labels: [], datasets: [] },
        },
        contas: [],
        assinaturasPagar: { totalPrevistoPeriodo: 0, proximas: [], vencidas: [] },
      },
    }),
  },
}))

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  vi.mocked(repo.caixinhas).mockResolvedValue([])
  vi.mocked(repo.cartoes).mockResolvedValue([])
  vi.mocked(ContaRepository.getParametros).mockResolvedValue({ data: {} } as any)
  const store = useUiStore()
  store.permissoes.financeiro = {
    visualizar: true,
    editar: true,
    criar: true,
    excluir: true,
    painel: true,
  }
})
const renderPainel = () =>
  shallowMount(Painel, { global: { renderStubDefaultSlot: true, directives: { tooltip: {} } } })

describe('Painel e resumo seguem a visibilidade financeira', () => {
  it('começa oculto na store e não consulta caixinhas ou cartões', async () => {
    const store = useUiStore()
    expect(store.hiddenSubmenuKeys).toContain('financeiro:caixinhas')
    expect(store.hiddenSubmenuKeys).toContain('financeiro:cartoes')
    const painel = renderPainel()
    const caixa = mount(Resumo, {
      props: { tipo: 'caixinhas' },
      global: { stubs: { RouterLink: true } },
    })
    const cartao = mount(Resumo, {
      props: { tipo: 'cartoes' },
      global: { stubs: { RouterLink: true } },
    })
    await flushPromises()
    expect(painel.findAllComponents(Resumo)).toHaveLength(0)
    expect(caixa.find('h3').exists()).toBe(false)
    expect(cartao.find('h3').exists()).toBe(false)
    expect(repo.caixinhas).not.toHaveBeenCalled()
    expect(repo.cartoes).not.toHaveBeenCalled()
    painel.unmount()
    caixa.unmount()
    cartao.unmount()
  })
  it('a configuração recarregada ativa só o recurso escolhido e ocultá-lo remove o card', async () => {
    const store = useUiStore()
    vi.mocked(ContaRepository.getParametros).mockResolvedValue({
      data: { menusVisiveis: ['financeiro', 'financeiro:caixinhas'] },
    } as any)
    await store.loadFinanceiroFlags()
    const painel = renderPainel()
    await flushPromises()
    expect(painel.findAllComponents(Resumo).map((c) => c.props('tipo'))).toEqual(['caixinhas'])
    vi.mocked(ContaRepository.getParametros).mockResolvedValue({
      data: { menusVisiveis: ['financeiro'] },
    } as any)
    await store.loadFinanceiroFlags()
    await flushPromises()
    expect(painel.findAllComponents(Resumo)).toHaveLength(0)
    painel.unmount()
  })
  it('ocultar o menu financeiro remove os resumos mesmo com recursos habilitados', async () => {
    const store = useUiStore()
    store.hiddenSubmenuKeys = []
    store.visibleMenuKeys = ['vendas']
    const painel = renderPainel()
    await flushPromises()
    expect(painel.findAllComponents(Resumo)).toHaveLength(0)
    painel.unmount()
  })
})
