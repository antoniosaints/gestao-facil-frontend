// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, beforeAll, afterEach } from 'vitest'
import { mount, enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { OPT_IN_SUBMENU_KEYS } from '@/layouts/submenuVisibility'
import { nextTick } from 'vue'
import { useMonetaryVisibility } from '@/utils/monetaryVisibility'

beforeEach(() => useMonetaryVisibility().setHidden(false))
afterEach(() => useMonetaryVisibility().setHidden(false))

// Cada repositório vira um espião: além de checar o que a dashboard mostra, queremos provar
// que ela NÃO busca dados de módulo inativo (antes eram 11 requisições fixas).
const chamadas: string[] = []
const espiao = (nome: string, retorno: any) =>
  vi.fn(async () => {
    chamadas.push(nome)
    return retorno
  })

const serie = { labels: [], datasets: [] }
enableAutoUnmount(afterEach)
const carregarResumo = espiao('dashboard.resumo', { data: { vendasCount: 'R$ 500,00', clientes: 12, percentageByLastMonth: 5 } })

vi.mock('@/repositories/venda-repository', () => ({
  VendaRepository: {
    resumo: espiao('vendas.resumo', { data: { totalFaturado: 3, ticketMedio: 100, totalVendas: 5, totalAberto: 1 } }),
    getResumoMensal: espiao('vendas.mensal', { data: serie }),
    getTopProdutos: espiao('vendas.topProdutos', serie),
  },
}))
vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: {
    getSaldoMensal: espiao('financeiro.saldoMensal', { ...serie, analise: {
      base: 'PAGAS_POR_VENCIMENTO', inicio: '2026-12-01', fim: '2026-12-31',
      meses: [{ referencia: '2026-12', label: 'dez/2026', receitas: 100, despesas: 60, saldo: 40, parcelasReceita: 1, parcelasDespesa: 1 }],
      total: { receitas: 100, despesas: 60, saldo: 40 },
      comparacao: { inicio: '2026-11-01', fim: '2026-11-30', meses: [], total: { receitas: 0, despesas: 0, saldo: 0 }, variacao: 40 },
    } }),
    resumoTotal: espiao('financeiro.resumoTotal', { saldo: 'R$ 10,00', saldoPrevistoMes: 'R$ 25,00', receitas: 'R$ 1', despesas: 'R$ 1', composicaoSaldo: {
      base: 'SALDO_OPERACIONAL_ATUAL', referencia: '2026-12-22', saldoAtualCentavos: 1000,
      contas: [{ id: 1, nome: 'Conta operacional', icone: null, corDestaque: null, tipo: 'CONTA', saldoAtualCentavos: 1000 }],
    } }),
    resumoStatusTotal: espiao('financeiro.status', { pendente: 0, pago: 0 }),
    getDashboardVisaoGeral: espiao('financeiro.painel', { data: { graficos: { fluxo: serie }, contas: [], assinaturasPagar: { totalPrevistoPeriodo: 0, totalVencido: 0, quantidadeVencidas: 0, proximas: [], vencidas: [] } } }),
  },
}))
vi.mock('@/repositories/produto-repository', () => ({
  ProdutoRepository: {
    getTicketMedioMensal: espiao('produtos.ticketMedio', serie),
    getResumoGeral: espiao('produtos.resumoGeral', { totalProdutosBase: 2, totalVariantes: 4, estoqueBaixo: 0 }),
  },
}))
vi.mock('@/repositories/os-repository', () => ({
  OrdensServicoRepository: { getResumo: espiao('servicos.resumo', { data: { qtdAberta: 1, qtdAndamento: 0 } }) },
}))
vi.mock('@/repositories/metas-repository', () => ({
  MetasRepository: { resumo: espiao('metas.resumo', { data: [] }) },
}))
vi.mock('@/repositories/caixa-repository', () => ({
  CaixaRepository: { getResumo: espiao('caixas.resumo', { caixasAbertos: 2, saldoEsperado: 500, abertoHaMaisTempoMs: 7200000, vendasNoTurno: 0, totalVendasNoTurno: 0, caixas: [] }) },
}))
vi.mock('@/repositories/whatsapp-repository', () => ({
  WhatsAppRepository: { getPainel: espiao('atendimento.painel', { agora: { naFila: 4, emAtendimento: 1, esperaMaiorMs: 60000, finalizadas: 0, naoLidas: 0 } }) },
}))
vi.mock('@/repositories/assinatura-repository', () => ({
  AssinaturaRepository: { dashboard: espiao('assinaturas.dashboard', { data: { kpis: { assinaturasAtivas: 7, mrrEstimado: 900 } } }) },
}))
vi.mock('@/repositories/loja-repository', () => ({
  LojaRepository: { getResumo: espiao('loja.resumo', { pedidos: 9, emAberto: 3, faturamento: 1000, ticketMedio: 111, pedidosFaturados: 9, cancelados: 0, periodo: { inicio: '', fim: '' } }) },
}))
vi.mock('@/repositories/dashboard-repository', () => ({
  DashboardRepository: {
    getLayout: espiao('dashboard.layout', { layout: null, source: 'DEFAULT', canCustomize: true }),
    saveLayout: vi.fn(),
    saveDefaultLayout: vi.fn(),
  },
}))
vi.mock('@/stores/dashboard/useDashboardStore', () => ({
  useDashboardStore: () => ({ getResumo: carregarResumo }),
}))

const permissaoCheia = { editar: true, visualizar: true, criar: true, excluir: true, painel: true }

function montarUiStore(over: { visibleMenuKeys?: string[] | null; appModules?: Record<string, boolean>; financeiroPainel?: boolean } = {}) {
  const store = {
    isMobile: false,
    openSidebar: false,
    appModules: over.appModules ?? { assinaturas: true, atendimento: true, 'loja-virtual': true },
    visibleMenuKeys: 'visibleMenuKeys' in over ? over.visibleMenuKeys : null,
    hiddenSubmenuKeys: [...OPT_IN_SUBMENU_KEYS] as string[],
    loadAppModules: vi.fn(async () => ({})),
    permissoes: {
      superadmin: false,
      admin: true,
      produtos: { ...permissaoCheia },
      clientes: { ...permissaoCheia },
      servicos: { ...permissaoCheia },
      vendas: { ...permissaoCheia },
      financeiro: { ...permissaoCheia, painel: over.financeiroPainel ?? true },
      relatorios: { ...permissaoCheia },
      configuracoes: { ...permissaoCheia },
      usuarios: { ...permissaoCheia },
    },
  }

  return {
    ...store,
    hasActiveModule: vi.fn((modulo: string) => Boolean(store.appModules[modulo])),
  }
}

let uiStoreMock = montarUiStore()
vi.mock('@/stores/ui/uiStore', () => ({ useUiStore: () => uiStoreMock }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ info: vi.fn(), warning: vi.fn() }) }))

let Dashboard: typeof import('./Dashboard.vue')['default']
beforeAll(async () => { setActivePinia(createPinia()); Dashboard = (await import('./Dashboard.vue')).default }, 30000)

async function montarDashboard() {
  const wrapper = mount(Dashboard, {
    global: { directives: { tooltip: {} }, stubs: { RouterLink: { template: '<a><slot /></a>' }, EntityLink: { props: ['label'], template: '<a>{{label}}</a>' }, Badge: { template: '<span><slot /></span>' }, BarChart: true, LineChart: true, Calendarpicker: true, MobileBottomBar: true, PlanejamentoResumoCard: { props: ['tipo'], template: '<div data-planejamento>{{tipo}}</div>' }, ModalView: { template: '<div><slot /></div>' } } },
  })
  await new Promise((r) => setTimeout(r, 30))
  await nextTick()
  return wrapper
}

describe('Dashboard — módulos ativos', () => {
  beforeEach(() => {
    chamadas.length = 0
    setActivePinia(createPinia())
    uiStoreMock = montarUiStore()
  })

  it('mostra os KPIs dos módulos novos quando tudo está ativo', async () => {
    const texto = (await montarDashboard()).text()
    expect(texto).toContain('Caixas abertos')
    expect(texto).toContain('Fila de atendimento')
    expect(texto).toContain('Contratos ativos')
    expect(texto).toContain('Pedidos da loja')
    // E os que já existiam continuam lá.
    expect(texto).toContain('Faturamento')
    expect(texto).toContain('Catálogo')
  }, 10000)

  it('mostra o percentual real de metas superadas sem transbordar a barra', async () => {
    const { MetasRepository } = await import('@/repositories/metas-repository')
    vi.mocked(MetasRepository.resumo).mockResolvedValueOnce({ data: [{
      id: 1, nome: 'Meta de receita', tipo: 'FINANCEIRO', metrica: 'VALOR',
      periodicidade: 'MENSAL', financeiroTipo: 'RECEITA', categoriasFinanceiras: [],
      ativo: true, valorAlvo: 4000, valorAtual: 4500, percentual: 112.5,
      atingida: true, restante: 0, historico: [],
      periodoAtual: { label: 'dez. de 2026', inicio: '2026-12-01', fim: '2026-12-31' },
    }] })

    const wrapper = await montarDashboard()
    const metas = wrapper.get('[data-dashboard-widget="metas"]')
    expect(metas.text()).toContain('Meta batida')
    expect(metas.text()).toContain('112.5%')
    expect(metas.text()).not.toContain('100%')
    expect(metas.get('.bg-emerald-500').attributes('style')).toContain('width: 100%')

    const toggle = metas.get('button[aria-label="Ocultar valores monetários de Meta de receita"]')
    expect(toggle.element.closest('a')).toBeNull()
    await toggle.trigger('click')
    expect(metas.text()).toContain('R$ •••• de R$ ••••')
    expect(metas.text()).not.toContain('4.500,00')
    expect(metas.text()).not.toContain('4.000,00')
    expect(metas.text()).toContain('Meta batida')
    expect(metas.text()).toContain('112.5%')
    expect(toggle.attributes('aria-pressed')).toBe('true')
    await metas.get('button[aria-label="Mostrar valores monetários de Meta de receita"]').trigger('click')
    expect(metas.text()).toContain('4.500,00')
    expect(metas.text()).toContain('4.000,00')
    expect(toggle.attributes('aria-pressed')).toBe('false')
  })

  it('o olho geral oculta indicadores, detalhes e valores prontos da API e restaura tudo ao mostrar', async () => {
    const wrapper = await montarDashboard()
    const revenue = wrapper.get('[data-dashboard-widget="kpi:faturamento"]')
    const balance = wrapper.get('[data-dashboard-widget="kpi:saldo-financeiro"]')
    expect(revenue.text()).toContain('R$ 500,00')
    expect(balance.text()).toContain('R$ 25,00')
    await wrapper.get('button[aria-label="Ocultar valores monetários"]').trigger('click')
    expect(revenue.text()).toContain('R$ ••••')
    expect(balance.text()).toContain('Previsão para o fim do mês: R$ ••••')
    expect(balance.text()).not.toMatch(/R\$\s*\d/)
    expect(wrapper.get('[data-dashboard-widget="kpi:clientes"]').text()).toContain('12')
    await wrapper.get('button[aria-label="Mostrar valores monetários"]').trigger('click')
    expect(revenue.text()).toContain('R$ 500,00')
    expect(balance.text()).toContain('R$ 25,00')
  })

  // O bug relatado: conta com menus ocultos via configuração continuava vendo os KPIs.
  it('esconde KPIs, blocos e gráficos de módulo fora da whitelist', async () => {
    uiStoreMock = montarUiStore({ visibleMenuKeys: ['vendas', 'financeiro'] })
    const texto = (await montarDashboard()).text()
    expect(texto).toContain('Faturamento')
    expect(texto).not.toContain('Catálogo')
    expect(texto).not.toContain('Estoque crítico')
    expect(texto).not.toContain('Serviços em aberto')
    // Gráfico de produtos também some.
    expect(texto).not.toContain('Top produtos')
  })

  it('exibe a previsão mensal abaixo do saldo e a oculta sem permissão financeira', async () => {
    expect((await montarDashboard()).text()).toContain('Previsão para o fim do mês: R$ 25,00')
    uiStoreMock = montarUiStore({ financeiroPainel: false })
    expect((await montarDashboard()).text()).not.toContain('Previsão para o fim do mês:')
  })

  it('não busca dados de módulo inativo', async () => {
    uiStoreMock = montarUiStore({ visibleMenuKeys: ['vendas'], appModules: {} })
    await montarDashboard()
    expect(chamadas).toContain('vendas.resumo')
    expect(chamadas).not.toContain('produtos.resumoGeral')
    expect(chamadas).not.toContain('servicos.resumo')
    expect(chamadas).not.toContain('financeiro.resumoTotal')
    // Apps não contratados nem chegam a ser consultados.
    expect(chamadas).not.toContain('atendimento.painel')
    expect(chamadas).not.toContain('assinaturas.dashboard')
    expect(chamadas).not.toContain('loja.resumo')
  })

  it('não busca os dados detalhados do painel financeiro sem a permissão de painel', async () => {
    uiStoreMock = montarUiStore({ financeiroPainel: false })
    await montarDashboard()
    expect(chamadas).not.toContain('financeiro.painel')
  })

  it('esconde KPIs de app não contratado mesmo com permissão total', async () => {
    uiStoreMock = montarUiStore({ appModules: {} })
    const texto = (await montarDashboard()).text()
    expect(texto).not.toContain('Fila de atendimento')
    expect(texto).not.toContain('Contratos ativos')
    expect(texto).not.toContain('Pedidos da loja')
    // Caixas não é app contratado: continua aparecendo junto com vendas.
    expect(texto).toContain('Caixas abertos')
  })

  // Os atalhos de período de vendas/produtos agora existem aqui: clicar deve refazer a busca
  // com o novo intervalo, não só pintar o botão.
  it('oferece ajuda nos widgets e mantém o botão fora do link do KPI', async () => {
    const wrapper = await montarDashboard()
    const cards = wrapper.findAll('.dashboard-widget')
    expect(cards.length).toBeGreaterThan(0)
    for (const card of cards) {
      expect(card.find('button[aria-label^="Entenda "]').exists()).toBe(true)
    }
    const ajuda = wrapper.get('button[aria-label="Entenda Saldo financeiro"]')
    expect(ajuda.element.closest('a')).toBeNull()
    expect(ajuda.attributes('aria-expanded')).toBe('false')
    await ajuda.trigger('click')
    expect(ajuda.attributes('aria-expanded')).toBe('true')
    wrapper.unmount()
  })

  it('refaz a busca ao trocar o preset de período', async () => {
    const wrapper = await montarDashboard()
    const antes = chamadas.filter((c) => c === 'dashboard.resumo').length

    const botaoHoje = wrapper.findAll('button').find((b) => b.text() === 'Hoje')!
    expect(botaoHoje).toBeTruthy()
    await botaoHoje.trigger('click')
    await new Promise((r) => setTimeout(r, 30))

    expect(chamadas.filter((c) => c === 'dashboard.resumo').length).toBe(antes + 1)
    expect(wrapper.text()).toContain('Hoje')
  })

  it('oferece todos os atalhos de período', async () => {
    const texto = (await montarDashboard()).text()
    for (const label of ['Hoje', '7 dias', '30 dias', 'Este mês', 'Mês passado']) {
      expect(texto, label).toContain(label)
    }
  })

  it('esconde caixas quando o submenu está oculto, sem derrubar vendas', async () => {
    uiStoreMock = montarUiStore()
    uiStoreMock.hiddenSubmenuKeys = ['vendas:caixas']
    const texto = (await montarDashboard()).text()
    expect(texto).toContain('Faturamento')
    expect(texto).not.toContain('Caixas abertos')
    expect(chamadas).not.toContain('caixas.resumo')
  })
})

describe('Continuidade da dashboard geral', () => {
  beforeEach(() => { setActivePinia(createPinia()); uiStoreMock = montarUiStore() })
  it('mantém os widgets montados durante uma atualização que falha', async () => {
    const wrapper = await montarDashboard()
    const widget = wrapper.find('.dashboard-widget').element
    const repository = (await import('@/repositories/venda-repository')).VendaRepository
    let fail!: (error: Error) => void
    vi.mocked(repository.resumo).mockImplementationOnce(() => new Promise((_yes, no) => { fail = no }))
    await wrapper.find('[aria-label="Atualizar dashboard"]').trigger('click')
    await nextTick()
    expect(wrapper.find('.dashboard-widget').element).toBe(widget)
    fail(new Error('Offline'))
    await new Promise(r => setTimeout(r, 10))
    expect(wrapper.find('.dashboard-widget').element).toBe(widget)
    expect(wrapper.text()).toContain('última consulta')
    wrapper.unmount()
  })
  it('carrega os demais blocos quando uma consulta falha na primeira visita, sem exibir zero no bloco indisponível', async () => {
    const repository = (await import('@/repositories/venda-repository')).VendaRepository
    vi.mocked(repository.resumo).mockRejectedValueOnce(new Error('Offline'))
    const wrapper = await montarDashboard()
    expect(wrapper.text()).toContain('Alguns dados não puderam ser atualizados')
    expect(wrapper.text()).toContain('2 Produto(s)')
    const ticket = wrapper.get('[data-dashboard-widget="kpi:ticket-medio"]')
    expect(ticket.text()).toContain('Não foi possível carregar este bloco')
    expect(ticket.text()).not.toMatch(/R\$\s*0,00/)
    expect(ticket.text()).not.toMatch(/R\$\s*100,00/)
    expect(wrapper.text()).not.toContain('Nenhum card visível')
    wrapper.unmount()
  })

  it('atualiza os blocos disponíveis e preserva com aviso somente os valores cuja consulta falhou', async () => {
    const wrapper = await montarDashboard()
    const vendas = (await import('@/repositories/venda-repository')).VendaRepository
    const produtos = (await import('@/repositories/produto-repository')).ProdutoRepository
    vi.mocked(vendas.resumo).mockRejectedValueOnce(new Error('Offline'))
    vi.mocked(produtos.getResumoGeral).mockResolvedValueOnce({ totalProdutosBase: 25, totalVariantes: 50 } as any)
    await wrapper.get('[aria-label="Atualizar dashboard"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-dashboard-widget="kpi:catalogo"]').text()).toContain('25 Produto(s)')
    const ticket = wrapper.get('[data-dashboard-widget="kpi:ticket-medio"]')
    expect(ticket.text()).toMatch(/R\$\s*100,00/)
    expect(ticket.text()).toContain('última consulta')
    expect(wrapper.get('[data-dashboard-widget="kpi:catalogo"]').text()).not.toContain('última consulta')
  })

  it('tenta novamente apenas as consultas com falha do bloco e remove o aviso após recuperar', async () => {
    const vendas = (await import('@/repositories/venda-repository')).VendaRepository
    vi.mocked(vendas.resumo).mockRejectedValueOnce(new Error('Offline'))
    const wrapper = await montarDashboard()
    const consultasAntes = chamadas.length
    const retry = wrapper.get('[data-dashboard-widget="kpi:ticket-medio"]').findAll('button').find(button => button.text() === 'Tentar novamente')!
    await retry.trigger('click')
    await flushPromises()
    expect(chamadas.slice(consultasAntes)).toEqual(['vendas.resumo'])
    expect(wrapper.text()).not.toContain('Alguns dados não puderam ser atualizados')
    expect(wrapper.get('[data-dashboard-widget="kpi:ticket-medio"]').text()).toMatch(/R\$\s*100,00/)
    expect(wrapper.get('[data-dashboard-widget="kpi:ticket-medio"]').text()).not.toContain('Não foi possível')
  })

  it('mantém os outros módulos disponíveis mesmo se o resumo geral falhar ou vier vazio', async () => {
    carregarResumo.mockResolvedValueOnce(undefined)
    const wrapper = await montarDashboard()
    expect(wrapper.get('[data-dashboard-widget="kpi:clientes"]').text()).toContain('Não foi possível carregar este bloco')
    expect(wrapper.get('[data-dashboard-widget="kpi:catalogo"]').text()).toContain('2 Produto(s)')
    expect(wrapper.get('[data-dashboard-widget="kpi:ticket-medio"]').text()).toMatch(/R\$\s*100,00/)
  })

  it('distingue falha total inicial e permite recuperar pela nova tentativa', async () => {
    uiStoreMock = montarUiStore({ visibleMenuKeys: ['clientes'], appModules: {} })
    carregarResumo.mockRejectedValueOnce(new Error('Offline'))
    const wrapper = await montarDashboard()
    expect(wrapper.text()).toContain('Não foi possível carregar os dados')
    expect(wrapper.find('.dashboard-widget').exists()).toBe(false)
    const retry = wrapper.findAll('button').find(button => button.text() === 'Tentar novamente')!
    await retry.trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-dashboard-widget="kpi:clientes"]').text()).toContain('12')
    expect(wrapper.text()).not.toContain('Não foi possível')
  })

  it('ignora resultados atrasados de um período anterior', async () => {
    const wrapper = await montarDashboard()
    const vendas = (await import('@/repositories/venda-repository')).VendaRepository
    let resolveOld!: (value: any) => void
    vi.mocked(vendas.resumo).mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve }))
    await wrapper.get('[aria-label="Atualizar dashboard"]').trigger('click')
    vi.mocked(vendas.resumo).mockResolvedValueOnce({ data: { ticketMedio: 250, totalFaturado: 7 } } as any)
    await wrapper.findAll('button').find(button => button.text() === 'Hoje')!.trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-dashboard-widget="kpi:ticket-medio"]').text()).toMatch(/R\$\s*250,00/)
    resolveOld({ data: { ticketMedio: 10, totalFaturado: 1 } })
    await flushPromises()
    expect(wrapper.get('[data-dashboard-widget="kpi:ticket-medio"]').text()).toMatch(/R\$\s*250,00/)
  })
})


describe('Cards opcionais do planejamento financeiro', () => {
  beforeEach(() => { setActivePinia(createPinia()); uiStoreMock = montarUiStore() })
  it('mantém caixinhas e cartões desligados no layout padrão', async () => {
    const wrapper = await montarDashboard()
    expect(wrapper.findAll('[data-planejamento]')).toHaveLength(0)
    wrapper.unmount()
  })
  it('mostra os cards quando o usuário os ativa no menu e na personalização', async () => {
    uiStoreMock.hiddenSubmenuKeys = []
    const { DashboardRepository } = await import('@/repositories/dashboard-repository')
    vi.mocked(DashboardRepository.getLayout).mockResolvedValueOnce({ layout: [{ id: 'financeiro:caixinhas', visible: true, order: 26, span: 3 }, { id: 'financeiro:cartoes', visible: true, order: 27, span: 3 }], source: 'USER', canCustomize: true })
    const wrapper = await montarDashboard()
    expect(wrapper.findAll('[data-planejamento]').map(w => w.text())).toEqual(['caixinhas', 'cartoes'])
    wrapper.unmount()
  })
  it('a personalização não contorna a permissão do painel financeiro', async () => {
    uiStoreMock = montarUiStore({ financeiroPainel: false })
    const { DashboardRepository } = await import('@/repositories/dashboard-repository')
    vi.mocked(DashboardRepository.getLayout).mockResolvedValueOnce({ layout: [{ id: 'financeiro:caixinhas', visible: true, order: 26, span: 3 }], source: 'USER', canCustomize: true })
    const wrapper = await montarDashboard()
    expect(wrapper.findAll('[data-planejamento]')).toHaveLength(0)
    wrapper.unmount()
  })
})


describe('Visibilidade do menu prevalece sobre o layout salvo da dashboard', () => {
  beforeEach(() => { setActivePinia(createPinia()); uiStoreMock = montarUiStore() })
  const layout = [{ id: 'financeiro:caixinhas', visible: true, order: 26, span: 3 }, { id: 'financeiro:cartoes', visible: true, order: 27, span: 3 }]
  it('não monta os cards quando os menus estão ocultos por padrão, mesmo com layout antigo ativado', async () => {
    const { DashboardRepository } = await import('@/repositories/dashboard-repository')
    vi.mocked(DashboardRepository.getLayout).mockResolvedValueOnce({ layout, source: 'USER', canCustomize: true })
    const wrapper = await montarDashboard()
    expect(wrapper.findAll('[data-planejamento]')).toHaveLength(0)
    wrapper.unmount()
  })
  it('oculta apenas o card do menu desativado', async () => {
    uiStoreMock.hiddenSubmenuKeys = ['financeiro:cartoes']
    const { DashboardRepository } = await import('@/repositories/dashboard-repository')
    vi.mocked(DashboardRepository.getLayout).mockResolvedValueOnce({ layout, source: 'USER', canCustomize: true })
    const wrapper = await montarDashboard()
    expect(wrapper.findAll('[data-planejamento]').map(w => w.text())).toEqual(['caixinhas'])
    wrapper.unmount()
  })
})

describe('Resumos de obrigações, contas e Serviços', () => {
  beforeEach(() => { setActivePinia(createPinia()); uiStoreMock = montarUiStore() })

  it('mostra previsto e vencido distintos e preserva saldos e pendências no resumo por conta', async () => {
    const { DashboardRepository } = await import('@/repositories/dashboard-repository')
    const { LancamentosRepository } = await import('@/repositories/lancamento-repository')
    vi.mocked(DashboardRepository.getLayout).mockResolvedValueOnce({ layout: [
      { id: 'financeiro:assinaturas-a-pagar', visible: true, order: 0, span: 3 },
      { id: 'financeiro:resumo-contas', visible: true, order: 1, span: 3 },
    ], source: 'USER', canCustomize: true })
    vi.mocked(LancamentosRepository.getDashboardVisaoGeral).mockResolvedValueOnce({ data: {
      graficos: { fluxo: serie }, contas: [{ contaId: 7, conta: 'Conta principal', icone: null, corDestaque: null, ignorarNosCalculos: true, saldoAtual: 1200.1, saldoPrevisto: -250.4, pendenteReceber: 60, pendentePagar: 70 }],
      assinaturasPagar: { totalPrevistoPeriodo: 200.2, totalVencido: 700.7, quantidadeVencidas: 7, proximas: [], vencidas: Array.from({ length: 5 }, (_, i) => ({ id: i + 1, nomeServico: `Assinatura ${i + 1}`, valor: 100.1, proximoVencimento: '2020-01-01T03:00:00Z', atrasada: true })) },
    } } as any)
    const wrapper = await montarDashboard()
    const assinaturas = wrapper.get('[data-dashboard-widget="financeiro:assinaturas-a-pagar"]')
    expect(assinaturas.get('[data-subscriptions-expected]').text()).toMatch(/R\$\s*200,20/)
    expect(assinaturas.get('[data-subscriptions-overdue]').text()).toMatch(/R\$\s*700,70/)
    const contas = wrapper.get('[data-dashboard-widget="financeiro:resumo-contas"]')
    expect(contas.get('[data-account-summary-current]').text()).toMatch(/R\$\s*1.200,10/)
    expect(contas.get('[data-account-summary-forecast]').text()).toMatch(/-R\$\s*250,40/)
    expect(contas.text()).toContain('Fora dos cálculos gerais')
    expect(contas.text()).toMatch(/A receber\s*R\$\s*60,00/)
    expect(contas.text()).toMatch(/A pagar\s*R\$\s*70,00/)
  })

  it('reúne Serviços sem duplicar cards e mantém todas as contagens e acesso às ordens', async () => {
    const { OrdensServicoRepository } = await import('@/repositories/os-repository')
    vi.mocked(OrdensServicoRepository.getResumo).mockResolvedValueOnce({ data: { qtdAberta: 2, qtdAndamento: 3, qtdFaturada: 4 } } as any)
    const wrapper = await montarDashboard()
    expect(wrapper.find('[data-dashboard-widget="kpi:servicos-em-aberto"]').exists()).toBe(false)
    const servicos = wrapper.get('[data-dashboard-widget="summary:servicos"]')
    expect(servicos.get('[data-services-open]').text()).toBe('5')
    expect(servicos.findAll('dt').map(item => item.text())).toEqual(['Abertas', 'Em andamento', 'Faturadas'])
    expect(servicos.findAll('dd').map(item => item.text())).toEqual(['2', '3', '4'])
    expect(servicos.get('a').attributes('to')).toBe('/servicos/os')
    expect(servicos.text()).toContain('Ver ordens de serviço')
  })

  it.each([[true, false, true], [false, true, true], [false, false, false]])(
    'migra visibilidade do KPI antigo (%s) e resumo (%s) para um único card (%s)',
    async (legado, resumo, visivel) => {
      const { DashboardRepository } = await import('@/repositories/dashboard-repository')
      vi.mocked(DashboardRepository.getLayout).mockResolvedValueOnce({ layout: [
        { id: 'kpi:servicos-em-aberto', visible: legado, order: 0, span: 2 },
        { id: 'summary:servicos', visible: resumo, order: 18, span: 3 },
      ], source: 'USER', canCustomize: true })
      const wrapper = await montarDashboard()
      expect(wrapper.find('[data-dashboard-widget="kpi:servicos-em-aberto"]').exists()).toBe(false)
      expect(wrapper.find('[data-dashboard-widget="summary:servicos"]').exists()).toBe(visivel)
      if (legado) {
        const ids = wrapper.findAll('.dashboard-widget').map(widget => widget.attributes('data-dashboard-widget'))
        expect(ids.indexOf('summary:servicos')).toBeLessThan(ids.indexOf('kpi:faturamento'))
      }
    },
  )
})
