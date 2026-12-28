import { computed, ref } from 'vue'
import { useViewRequest } from '@/composables/useViewRequest'

const sourceLabels = {
  geral: 'Resumo geral',
  vendas: 'Vendas',
  vendasMensais: 'Vendas mensais',
  saldoMensal: 'Saldo mensal',
  ticketMensal: 'Ticket médio mensal',
  topProdutos: 'Top produtos',
  financeiro: 'Saldo financeiro',
  pendencias: 'Pendências financeiras',
  painelFinanceiro: 'Painel financeiro',
  produtos: 'Produtos',
  servicos: 'Serviços',
  metas: 'Metas',
  caixas: 'Caixas',
  atendimento: 'Atendimento',
  assinaturas: 'Contratos',
  loja: 'Loja virtual',
}
type DashboardSource = keyof typeof sourceLabels
type DashboardQuery = { source: DashboardSource; enabled: boolean; load: () => Promise<() => void> }

// As consultas mantêm seus tipos; a publicação só acontece se o lote ainda for o mais recente.
export function dashboardQuery<T>(source: DashboardSource, enabled: boolean, fetch: () => Promise<T>, apply: (value: NonNullable<T>) => void): DashboardQuery {
  return {
    source, enabled,
    async load() {
      const value = await fetch()
      if (value == null) throw new Error(`Dados indisponíveis: ${sourceLabels[source]}`)
      return () => apply(value)
    },
  }
}

const widgetSources: Record<string, DashboardSource[]> = {
  'kpi:faturamento': ['geral', 'vendas'],
  'kpi:ticket-medio': ['vendas'],
  'kpi:saldo-financeiro': ['financeiro'],
  'kpi:clientes': ['geral'],
  'kpi:catalogo': ['produtos'],
  'kpi:estoque-critico': ['produtos', 'geral'],
  'kpi:servicos-em-aberto': ['servicos'],
  'kpi:pendencias-financeiras': ['pendencias'],
  'kpi:caixas-abertos': ['caixas'],
  'kpi:fila-atendimento': ['atendimento'],
  'kpi:contratos-ativos': ['assinaturas'],
  'kpi:pedidos-loja': ['loja'],
  alerts: ['produtos', 'pendencias', 'vendas', 'servicos'],
  trend: ['geral', 'vendas'],
  'summary:vendas': ['vendas'],
  'summary:financeiro': ['financeiro'],
  'summary:produtos': ['produtos'],
  'summary:servicos': ['servicos'],
  'chart:vendas-mensais': ['vendasMensais'],
  'chart:saldo-mensal': ['saldoMensal'],
  'chart:ticket-medio-mensal': ['ticketMensal'],
  'chart:top-produtos': ['topProdutos'],
  metas: ['metas'],
  'chart:financeiro-evolucao-saldo': ['painelFinanceiro'],
  'financeiro:assinaturas-a-pagar': ['painelFinanceiro'],
  'financeiro:resumo-contas': ['painelFinanceiro'],
  'financeiro:participacao-contas': ['financeiro'],
}

export function useDashboardRequests(queries: () => DashboardQuery[]) {
  const view = useViewRequest()
  const sources = ref<Partial<Record<DashboardSource, { loaded: boolean; failed: boolean }>>>({})
  const enabledSources = computed(() => new Set(queries().filter(query => query.enabled).map(query => query.source)))
  const failedSources = computed(() => [...enabledSources.value].filter(source => sources.value[source]?.failed))
  const error = computed(() => view.error.value || (failedSources.value.length
    ? `Alguns dados não puderam ser atualizados: ${failedSources.value.map(source => sourceLabels[source]).join(', ')}.`
    : ''))

  async function refresh(onlySources?: DashboardSource[]) {
    const success = await view.run(async () => {
      const active = queries().filter(query => query.enabled && (!onlySources || onlySources.includes(query.source)))
      const results = await Promise.allSettled(active.map(query => query.load()))
      return { active, results }
    }, ({ active, results }) => {
      let fulfilled = 0
      results.forEach((result, index) => {
        const source = active[index]!.source
        if (result.status === 'fulfilled') {
          try {
            result.value()
            sources.value[source] = { loaded: true, failed: false }
            fulfilled++
            return
          } catch {
            // Uma resposta inválida também fica restrita ao bloco que a consome.
          }
        }
        sources.value[source] = { loaded: sources.value[source]?.loaded ?? false, failed: true }
      })
      if (active.length && !fulfilled) throw new Error('Dados indisponíveis')
    })
    return success && !failedSources.value.length
  }

  function widgetFeedback(id: string) {
    const failed = (widgetSources[id] ?? []).filter(source => enabledSources.value.has(source) && sources.value[source]?.failed)
    if (!failed.length) return null
    const unavailable = failed.some(source => !sources.value[source]?.loaded)
    return {
      unavailable,
      message: unavailable
        ? 'Não foi possível carregar este bloco.'
        : 'Dados da última consulta. Podem corresponder aos filtros anteriores.',
    }
  }

  function retryWidget(id: string) {
    if (view.loading.value) return
    const failed = (widgetSources[id] ?? []).filter(source => sources.value[source]?.failed)
    return refresh(failed)
  }

  return { ...view, error, refresh, widgetFeedback, retryWidget }
}
