const metric = { atual: 1250, anterior: 1000, delta: 25 }
const series = { labels: ['01/12'], data: [1250] }
const chart = { labels: ['01/12'], datasets: [{ label: 'Valor', data: [1250] }] }
export const salesPanel = {
  kpis: { faturamento: metric, vendas: metric, ticketMedio: metric, descontos: metric, emAberto: { valor: 1250, qtd: 2 }, orcamento: { valor: 100, qtd: 1 }, totalVendas: 3 },
  serieDiaria: series, porStatus: series, porPagamento: series, porDiaSemana: series, porHora: series,
  topProdutos: [], topClientes: [], topVendedores: [],
}
export const servicePanel = {
  periodo: { inicio: '2026-12-01', fim: '2026-12-31' },
  kpis: { valorOrdens: metric, faturado: metric, ticketMedio: metric, quantidade: metric },
  operacao: { abertas: 1, orcamentos: 2, aprovadas: 0, emAndamento: 2, faturadas: 3, canceladas: 0, clientesAtendidos: 5, servicosAtivos: 5, taxaFaturamento: 60 },
  serie: [{ data: '2026-12-01', quantidade: 2, valor: 1250, faturado: 1250 }],
  distribuicaoStatus: [{ status: 'ABERTA', total: 2 }], topServicos: [], topOperadores: [], pendentes: [],
}
export const financePanel = { data: {
  cards: { saldoAtual: 1250, saldoPrevisto: 1250, receitasRealizadas: 1250, despesasRealizadas: 1250, receitasPrevistas: 1250, despesasPrevistas: 1250, aReceberPendente: 1250, aPagarPendente: 1250, atrasadoReceber: 1250, atrasadoPagar: 1250 },
  graficos: { fluxo: chart, categorias: chart, status: chart }, contas: [],
  assinaturasPagar: { totalPrevistoPeriodo: 0, proximas: [], vencidas: [] },
} }
