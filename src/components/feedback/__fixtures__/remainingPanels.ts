const metric = { atual: 1250, anterior: 1000, delta: 25 }
const series = { labels: ['2026-12'], data: [1250] }
const chart = { labels: ['Dezembro'], datasets: [{ label: 'Valor', data: [1250] }] }
export const subscriptionPanel = { data: {
  kpis: { totalAssinaturas: 5, assinaturasAtivas: 4, assinaturasSuspensas: 0, assinaturasCanceladas: 1, mrrEstimado: 1250, ticketMedio: 1250, recebidoMes: 1250, inadimplencia: 0, cobrancasPendentes: 1, cobrancasAtrasadas: 0, comodatosEmUso: 1 },
  serieReceita: { labels: ['2026-12'], recebido: [1250], previsto: [1250] },
  contratosPorStatus: series, cobrancasPorStatus: series, contratosPorPeriodicidade: series,
  topClientes: [], proximosVencimentos: [],
} }
export const ourivePanel = {
  kpis: { receita: metric, ordens: metric, liquidoLoja: metric, entregas: { atual: 1, prazoMedioDias: 2 }, emProducao: 1, aguardandoOrcamento: 0, comissoes: 0, aguardandoMaterial: 0, comprasPendentes: 0, atrasadas: 0, prontasEntrega: 0, valorPendenteOurives: 0 },
  serieReceita: series, porStatus: series, filaEtapas: [],
}
export const restaurantPanel = {
  periodo: { inicio: '', fim: '' }, resumo: { pedidos: 5, faturamento: 1250, ticketMedio: 250, cancelamentos: 0, taxaCancelamento: 0, pedidosEmAberto: 1 },
  operacao: { tempoMedioProducaoMinutos: 10, pedidosComTempoProducao: 1, tempoMedioEntregaMinutos: 20, entregasConcluidas: 1, tempoMedioRetiradaMinutos: 5 },
  produtosMaisVendidos: [], formasPagamento: [], canais: [], vendasPorDia: [{ data: '2026-12-01', pedidos: 5, valor: 1250 }],
}
export const deliveryHistory = {
  periodo: { inicio: '', fim: '' }, resumo: { entregas: 1, falhas: 0, valor: 1250, ticketMedio: 1250, tempoMedioEntregaMinutos: 20 },
  entregadores: [], pedidos: [], filtros: { entregadores: [] }, meta: { page: 1, pages: 1, total: 0 },
}
export const reservationPanel = {
  periodo: { inicio: '', fim: '' }, kpis: { totalReservas: 5, reservasValidas: 5, taxaConfirmacao: 100, receita: 1250, ticketMedio: 250 },
  agora: { proximas24h: 1, aguardandoPagamento: 0, valorPendente: 0 },
  serie: [{ data: '2026-12-01', reservas: 5, receita: 1250 }], distribuicaoStatus: [], topServicos: [], topRecursos: [], proximas: [],
  configuracao: { paginaAtiva: false, slug: null, recursosAtivos: 1, servicosAtivos: 1 },
}
export const fiscalPanel = {
  kpis: { total: 5, authorized: 5, authorizedValue: 1250, approvalRate: 100, previous: { total: 4, authorized: 4, authorizedValue: 1000 } },
  byStatus: { AUTORIZADA: 5 }, byType: { NFE: 5 }, series: [{ data: '2026-12-01', total: 5, autorizadas: 5 }], attention: [],
}
export const adminPanel = { data: {
  kpis: { totalAssinantes: 5, faturamentoMes: 1250, receberMes: 1250, pendenteTotal: 0, atrasadoTotal: 0, totalAReceber: 1250, novosAssinantes: 1 },
  proximosVencimentos: [], topInvestidores: [], inativosMaisTempo: [],
  charts: { novosAssinantes: chart, faturamentoMensal: chart, topInvestidores: chart, inativosMaisTempo: chart },
} }
