import type { MetricMiniChart } from './CompactMetricCard.vue'
import { formatCurrencyBR } from '@/utils/formatters'

export type OverviewDomain = 'lancamentos' | 'vendas' | 'ordens' | 'servicos' | 'clientes'
export interface ListingOverviewData {
  total: number
  groups: Array<{ key: string; count: number; value?: string }>
  values?: Record<string, string | null>
}
export interface ListingOverviewCard {
  label: string
  value: string
  description: string
  chart?: MetricMiniChart
  filter?: { key: 'status' | 'tipo'; value: string; neutral: string }
}
export const listingOverviewEndpoints: Record<OverviewDomain, string> = {
  lancamentos: '/lancamentos/indicadores/listagem',
  vendas: '/vendas/indicadores/listagem',
  ordens: '/servicos/ordens/indicadores/listagem',
  servicos: '/servicos/indicadores/listagem',
  clientes: '/clientes/indicadores/listagem',
}
const labels: Record<string, string> = {
  ATIVO: 'Ativos',
  INATIVO: 'Inativos',
  BLOQUEADO: 'Bloqueados',
  CLIENTE: 'Clientes',
  FORNECEDOR: 'Fornecedores',
  ABERTA: 'Abertas',
  APROVADA: 'Aprovadas',
  ORCAMENTO: 'Orçamentos',
  ANDAMENTO: 'Em andamento',
  FATURADA: 'Faturadas',
  CANCELADA: 'Canceladas',
  CANCELADO: 'Canceladas',
  FATURADO: 'Faturadas',
  FINALIZADO: 'Finalizadas',
  PENDENTE: 'Pendentes',
  ATRASADO: 'Atrasados',
  PARCIAL: 'Parciais',
  PAGO: 'Quitados',
  RECEITA: 'Receitas',
  DESPESA: 'Despesas',
}
const chartGroups: Record<OverviewDomain, string[]> = {
  vendas: ['ORCAMENTO', 'FATURADO', 'ANDAMENTO', 'FINALIZADO', 'PENDENTE', 'CANCELADO'],
  ordens: ['ABERTA', 'ORCAMENTO', 'APROVADA', 'ANDAMENTO', 'FATURADA', 'CANCELADA'],
  servicos: ['ATIVO', 'INATIVO'],
  clientes: ['ATIVO', 'INATIVO', 'BLOQUEADO'],
  lancamentos: ['RECEITA', 'DESPESA', 'PENDENTE', 'ATRASADO', 'PARCIAL', 'PAGO'],
}
const count = (value: number | undefined) => (value == null ? '—' : value.toLocaleString('pt-BR'))
const money = (value: unknown) =>
  value == null || value === '' || !Number.isFinite(Number(value))
    ? '—'
    : formatCurrencyBR(Number(value))

export function buildListingOverviewCards(
  domain: OverviewDomain,
  data: ListingOverviewData | null,
  financial = true,
): ListingOverviewCard[] {
  const group = (key: string) => data?.groups.find((group) => group.key === key)
  const quantity = (key: string) => (data ? (group(key)?.count ?? 0) : undefined)
  function chart(
    tone: MetricMiniChart['tone'],
    key?: string,
    keys?: string[],
  ): MetricMiniChart | undefined {
    if (!data) return undefined
    // O groupBy só retorna condições existentes. Mantém as demais com zero para
    // preservar a escala, a posição das barras e o gráfico em bases homogêneas.
    const groups = (keys ?? chartGroups[domain]).map((key) => ({
      key,
      count: group(key)?.count ?? 0,
    }))
    return {
      type: 'bar',
      tone,
      values: groups.map((group) => group.count),
      labels: groups.map((group) => labels[group.key] || group.key),
      description:
        domain === 'lancamentos'
          ? 'Quantidade por condição; os filtros de status podem se sobrepor'
          : domain === 'clientes' && keys?.includes('CLIENTE')
            ? 'Distribuição por tipo de cadastro'
            : 'Distribuição atual por situação',
      ...(key ? { highlight: groups.findIndex((group) => group.key === key) } : {}),
    }
  }
  const status = (key: string, tone: MetricMiniChart['tone']): ListingOverviewCard => ({
    label: labels[key] || key,
    value: count(quantity(key)),
    description:
      domain === 'ordens'
        ? 'ordens de serviço'
        : domain === 'servicos'
          ? 'serviços cadastrados'
          : 'vendas cadastradas',
    chart: chart(tone, key),
    filter: { key: 'status', value: key, neutral: '' },
  })
  if (domain === 'clientes') {
    const types = ['CLIENTE', 'FORNECEDOR']
    const statuses = ['ATIVO', 'INATIVO', 'BLOQUEADO']
    return [
      {
        label: 'Cadastros totais',
        value: count(data?.total),
        description: 'clientes e fornecedores',
        chart: chart('blue', undefined, types),
      },
      ...types.map(
        (key, index): ListingOverviewCard => ({
          label: labels[key],
          value: count(quantity(key)),
          description: 'cadastros deste tipo',
          chart: chart(index ? 'purple' : 'blue', key, types),
          filter: { key: 'tipo', value: key, neutral: '' },
        }),
      ),
      ...statuses.map(
        (key, index): ListingOverviewCard => ({
          label: labels[key],
          value: count(quantity(key)),
          description: 'clientes e fornecedores',
          chart: chart((['green', 'amber', 'red'] as const)[index], key, statuses),
          filter: { key: 'status', value: key, neutral: '' },
        }),
      ),
    ]
  }
  if (domain === 'lancamentos')
    return [
      ...(['RECEITA', 'DESPESA'] as const).map(
        (key, index): ListingOverviewCard => ({
          label: `${labels[key]} cadastradas`,
          value: data ? money(group(key)?.value ?? '0') : '—',
          description: `${count(quantity(key))} lançamentos`,
          chart: chart(index ? 'red' : 'green', key, ['RECEITA', 'DESPESA']),
          filter: { key: 'tipo', value: key, neutral: 'TODOS' },
        }),
      ),
      ...(['PENDENTE', 'ATRASADO', 'PARCIAL', 'PAGO'] as const).map(
        (key, index): ListingOverviewCard => ({
          label: labels[key],
          value: count(quantity(key)),
          description: 'lançamentos nesta condição',
          chart: chart((['amber', 'red', 'purple', 'green'] as const)[index], key, [
            'PENDENTE',
            'ATRASADO',
            'PARCIAL',
            'PAGO',
          ]),
          filter: { key: 'status', value: key, neutral: 'TODOS' },
        }),
      ),
    ]
  if (domain === 'vendas')
    return [
      {
        label: 'Vendas cadastradas',
        value: count(data?.total),
        description: 'todo o período',
        chart: chart('blue'),
      },
      ...(financial
        ? [
            {
              label: 'Faturamento',
              value: money(data?.values?.faturamento),
              description: 'faturadas e finalizadas',
            },
            {
              label: 'Ticket médio',
              value: money(data?.values?.ticketMedio),
              description: 'vendas faturadas e finalizadas',
            },
          ]
        : []),
      status('PENDENTE', 'amber'),
      status('ORCAMENTO', 'blue'),
      status('ANDAMENTO', 'purple'),
    ]
  if (domain === 'ordens')
    return [
      {
        label: 'Ordens cadastradas',
        value: count(data?.total),
        description: data ? `${count(quantity('CANCELADA'))} canceladas` : 'todo o período',
        chart: chart('blue'),
      },
      status('ABERTA', 'blue'),
      status('ORCAMENTO', 'amber'),
      status('APROVADA', 'green'),
      status('ANDAMENTO', 'purple'),
      status('FATURADA', 'green'),
    ]
  return [
    {
      label: 'Serviços cadastrados',
      value: count(data?.total),
      description: 'catálogo completo',
      chart: chart('blue'),
    },
    status('ATIVO', 'green'),
    status('INATIVO', 'red'),
    {
      label: 'Preço médio',
      value: money(data?.values?.medio),
      description: 'preço cadastrado dos serviços',
    },
    {
      label: 'Menor preço',
      value: money(data?.values?.minimo),
      description: 'preço cadastrado no catálogo',
    },
    {
      label: 'Maior preço',
      value: money(data?.values?.maximo),
      description: 'preço cadastrado no catálogo',
    },
  ]
}
