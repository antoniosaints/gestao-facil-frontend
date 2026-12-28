import { financialDateKey } from '../../src/utils/financialDate'
const money = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const refs = (start: string, count: number, offset = 0) => Array.from({ length: count }, (_, i) => {
  const [year, month] = start.slice(0, 7).split('-').map(Number)
  return new Date(Date.UTC(year, month - 1 + offset + i, 1, 12)).toISOString().slice(0, 7)
})
export function dashboardFixture(url: string, params: any = {}) {
  if (url === '/dashboard/resumo') return { data: { clientes: 3, vendasCount: money(0) } }
  if (url === '/dashboard/layout') {
    const resumos = new URLSearchParams(location.search).has('resumosQa')
    const ids = ['metas', 'kpi:faturamento', 'kpi:ticket-medio', 'kpi:saldo-financeiro', 'kpi:clientes', 'kpi:catalogo', 'kpi:estoque-critico', 'kpi:servicos-em-aberto', 'kpi:pendencias-financeiras', 'kpi:caixas-abertos', 'kpi:fila-atendimento', 'kpi:contratos-ativos', 'kpi:pedidos-loja', 'alerts', 'trend', 'summary:vendas', 'summary:financeiro', 'summary:produtos', 'summary:servicos', 'chart:vendas-mensais', 'chart:saldo-mensal', 'chart:ticket-medio-mensal', 'chart:top-produtos', 'chart:financeiro-evolucao-saldo', 'financeiro:assinaturas-a-pagar', 'financeiro:resumo-contas', 'financeiro:caixinhas', 'financeiro:cartoes', 'financeiro:participacao-contas']
    const visible = resumos ? ['financeiro:assinaturas-a-pagar', 'financeiro:resumo-contas', 'summary:servicos'] : ['kpi:saldo-financeiro', 'chart:saldo-mensal', 'financeiro:participacao-contas']
    return { data: { layout: ids.map((id, order) => ({ id, order, visible: visible.includes(id), span: id === 'financeiro:resumo-contas' || id.startsWith('kpi:') ? 6 : 3 })), source: 'DEFAULT', canCustomize: true } }
  }
  if (url === '/lancamentos/graficos/saldo-mensal') {
    const first = financialDateKey(String(params.inicio || financialDateKey())).slice(0, 7)
    const last = financialDateKey(String(params.fim || financialDateKey())).slice(0, 7)
    const [sy, sm] = first.split('-').map(Number), [ey, em] = last.split('-').map(Number)
    const count = (ey - sy) * 12 + em - sm + 1
    const month = (referencia: string) => ({ referencia, label: new Date(`${referencia}-15T12:00:00Z`).toLocaleString('pt-BR', { month: 'short', year: 'numeric', timeZone: 'UTC' }), receitas: referencia === last ? 2450 : 0, despesas: referencia === last ? 28271.23 : 2000, saldo: referencia === last ? -25821.23 : -2000, parcelasReceita: referencia === last ? 3 : 0, parcelasDespesa: referencia === last ? 7 : 2 })
    const meses = refs(first, count).map(month), anteriores = refs(first, count, -count).map(month)
    const total = (rows: typeof meses) => rows.reduce((t, m) => ({ receitas: t.receitas + m.receitas, despesas: t.despesas + m.despesas, saldo: t.saldo + m.saldo }), { receitas: 0, despesas: 0, saldo: 0 })
    const atual = total(meses), anterior = total(anteriores)
    const end = (ref: string) => { const [y, m] = ref.split('-').map(Number); return `${ref}-${new Date(Date.UTC(y, m, 0)).getUTCDate()}` }
    return { labels: meses.map(m => m.label), datasets: [{ label: 'Saldo', data: meses.map(m => m.saldo) }], analise: { base: 'PAGAS_POR_VENCIMENTO', inicio: `${first}-01`, fim: end(last), meses, total: atual, comparacao: { inicio: `${anteriores[0].referencia}-01`, fim: end(anteriores.at(-1)!.referencia), meses: anteriores, total: anterior, variacao: atual.saldo - anterior.saldo } } }
  }
  if (url === '/lancamentos/relatorios/totais') {
    const mode = new URLSearchParams(location.search).get('saldoQa')
    const values = mode === 'zero' ? [100000, -100000, 0] : mode === 'zerado' ? [0, 0, 0] : mode === 'negativo' ? [-100000, -50000, -25000] : [210000, -45000, 85000]
    const contas = values.map((value, i) => ({ id: i + 7, nome: ['Conta principal', 'Conta de despesas', 'Caixa operacional'][i], icone: null, corDestaque: null, tipo: 'CONTA', saldoAtualCentavos: value }))
    const total = values.reduce((sum, value) => sum + value, 0)
    return { saldo: money(total), receitas: money(305000), despesas: money(55000), saldoPrevistoMes: money(total - 10000), composicaoSaldo: { base: 'SALDO_OPERACIONAL_ATUAL', referencia: financialDateKey(), saldoAtualCentavos: total, contas } }
  }
  if (url === '/lancamentos/relatorios/valor-status') return { pendente: 0, pago: 0 }
  if (url === '/servicos/ordens/dashboard/resumo') return { data: { qtdAberta: 2, qtdAndamento: 3, qtdFaturada: 4 } }
  if (url === '/lancamentos/dashboard/visao-geral') return { data: { graficos: { fluxo: { labels: [], datasets: [] } },
    contas: [
      { contaId: 7, conta: 'Conta principal', icone: null, corDestaque: '#2563eb', ignorarNosCalculos: false, saldoAtual: 1200.1, saldoPrevisto: 1650.1, pendenteReceber: 600, pendentePagar: 150 },
      { contaId: 8, conta: 'Conta de despesas', icone: null, corDestaque: '#e11d48', ignorarNosCalculos: true, saldoAtual: -100, saldoPrevisto: -250.4, pendenteReceber: 0, pendentePagar: 150.4 },
    ],
    assinaturasPagar: { totalPrevistoPeriodo: 200.2, totalVencido: 700.7, quantidadeVencidas: 7, proximas: [], vencidas: Array.from({ length: 5 }, (_, i) => ({ id: i + 1, nomeServico: `Assinatura ${i + 1}`, valor: 100.1, proximoVencimento: '2020-01-01T03:00:00Z', atrasada: true })) },
  } }
  return null
}
