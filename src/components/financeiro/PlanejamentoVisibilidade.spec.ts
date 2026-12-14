import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount, shallowMount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUiStore } from '@/stores/ui/uiStore'
import { ContaRepository } from '@/repositories/conta-repository'
import { PlanejamentoFinanceiroRepository as repo } from '@/repositories/planejamento-financeiro-repository'
import Painel from '@/pages/financeiro/lancamentos/Dashboard.vue'
import Resumo from './PlanejamentoResumoCard.vue'
import type { CartaoCredito, FaturaCartao } from '@/repositories/planejamento-financeiro-repository'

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

const fatura = (id: number, valor: number, vencimento = '2026-12-12'): FaturaCartao => ({
  id, cartaoId: 1, referencia: vencimento.slice(0, 7), fechamento: `${vencimento.slice(0, 7)}-05`, vencimento, valor, saldoDevedor: valor, paga: false, pagaEm: null,
})
const cartao = (id: number, faturas: FaturaCartao[], extra: Partial<CartaoCredito> = {}): CartaoCredito => ({
  id, nome: `Cartão ${id}`, bandeira: 'Mastercard', final: '1234', cor: '#2563EB', ativo: true,
  limite: 10000, utilizado: 4626.05, disponivel: 5373.95, diaFechamento: 5, diaVencimento: 12,
  diasLembrete: 3, lembrarVencimento: true, contaPagamentoId: 12, faturas, ...extra,
})
async function renderResumoCartoes(cards: CartaoCredito[]) {
  const store = useUiStore()
  store.hiddenSubmenuKeys = []
  store.visibleMenuKeys = ['financeiro']
  vi.mocked(repo.cartoes).mockResolvedValue(cards)
  const wrapper = mount(Resumo, { props: { tipo: 'cartoes' }, global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } } })
  await flushPromises()
  return wrapper
}
describe('Faturas vigentes nos resumos dos painéis', () => {
  it('soma uma fatura por cartão ativo e exibe o saldo restante, sem incluir parcelas futuras', async () => {
    const atual = { ...fatura(1, 1000), valorPago: 800, saldoDevedor: 200 }
    const w = await renderResumoCartoes([
      cartao(1, [fatura(2, 2400, '2027-01-12'), atual]),
      cartao(2, [fatura(3, 40), fatura(4, 700, '2027-01-12')]),
      cartao(3, [fatura(5, 15)]),
      cartao(4, [fatura(6, 900)], { ativo: false }),
    ])
    expect(w.text()).toContain('Total das faturas vigentes')
    expect(w.text()).toContain('255,00')
    const links = w.findAll('a').filter(a => a.text().startsWith('Cartão'))
    expect(links).toHaveLength(2)
    expect(links[0].text()).toContain('200,00')
    expect(links[0].text()).toContain('Vencimento: 12/12/2026')
    expect(links[1].text()).toContain('40,00')
    expect(w.text()).not.toContain('4.626,05')
    expect(w.text()).not.toContain('2.400,00')
    expect(w.text()).not.toContain('Cartão 4')
    w.unmount()
  })
  it('descarta faturas quitadas ou sem saldo ao selecionar valor e vencimento', async () => {
    const w = await renderResumoCartoes([cartao(1, [
      { ...fatura(1, 900, '2026-10-12'), paga: true },
      { ...fatura(2, 100, '2026-11-12'), saldoDevedor: 0 },
      fatura(3, 70, '2027-01-12'),
    ])])
    expect(w.text()).toContain('70,00')
    expect(w.text()).toContain('Vencimento: 12/01/2027')
    expect(w.text()).not.toContain('900,00')
    w.unmount()
  })
  it('mostra zero quando não há fatura pendente sem usar o limite comprometido como valor da fatura', async () => {
    const w = await renderResumoCartoes([cartao(1, [{ ...fatura(1, 100), paga: true }]), cartao(2, [])])
    expect(w.text().replace(/\u00a0/g, ' ')).toContain('R$ 0,00')
    expect(w.text()).toContain('Sem faturas em aberto')
    expect(w.text()).not.toContain('4.626,05')
    expect(w.text()).not.toContain('Vencimento:')
    w.unmount()
  })
})
