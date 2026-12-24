<script setup lang="ts">
import CompactMetricRow from '@/components/dashboard/CompactMetricRow.vue'
import { computed, onScopeDispose, shallowRef, ref, watch } from 'vue'
import { endOfDay, startOfDay, subDays } from 'date-fns'
import CompactMetricCard, {
  type MetricMiniChart,
} from '@/components/dashboard/CompactMetricCard.vue'
import { ProdutoRepository } from '@/repositories/produto-repository'
import { useProdutoStore } from '@/stores/produtos/useProduto'
import { useUiStore } from '@/stores/ui/uiStore'
import { formatCurrencyBR } from '@/utils/formatters'

type Series = { labels: string[]; data: number[] }
interface Overview {
  kpis: {
    totalProdutosBase?: number
    totalVariantes?: number
    totalCategorias?: number
    produtosNoPdv?: number
    valorEstoque?: { atual: number }
    estoqueBaixo?: { atual: number }
    semEstoque?: { atual: number }
    receita?: { atual: number }
  }
  serieReceita?: Series
  distribuicaoCategorias?: Series
  saudeEstoque?: Series
}

const ui = useUiStore()
const store = useProdutoStore()
const canView = computed(() => ui.permissoes.produtos.painel)
const overview = shallowRef<Overview | null>(null)
const loading = ref(false)
const error = ref('')
let controller: AbortController | undefined
onScopeDispose(() => controller?.abort())

async function load() {
  if (!canView.value) return
  controller?.abort()
  const request = new AbortController()
  controller = request
  loading.value = true
  error.value = ''
  const today = new Date()
  try {
    const response = await ProdutoRepository.getPainel(
      startOfDay(subDays(today, 29)).toISOString(),
      endOfDay(today).toISOString(),
      request.signal,
    )
    if (!response?.kpis) throw new Error('Resumo indisponível')
    if (!request.signal.aborted) overview.value = response
  } catch {
    if (!request.signal.aborted) error.value = 'Não foi possível atualizar os indicadores.'
  } finally {
    if (!request.signal.aborted) loading.value = false
  }
}

watch(
  [canView, () => ui.contaInfo.id],
  ([allowed]) => {
    controller?.abort()
    overview.value = null
    error.value = ''
    if (allowed) void load()
    else loading.value = false
  },
  { immediate: true },
)

// Os totais são globais. Só recarregam em uma atualização real, não ao filtrar a tabela.
const criteria = () => JSON.stringify({ ...store.filters, update: undefined })
watch(
  [() => store.filters.update, criteria],
  ([update, filters], [previousUpdate, previousFilters]) => {
    if (update !== previousUpdate && filters === previousFilters) void load()
  },
)

function number(value: unknown): number | null {
  if (value == null || value === '') return null
  const result = Number(value)
  return Number.isFinite(result) ? result : null
}
const count = (value: unknown) => number(value)?.toLocaleString('pt-BR') ?? '—'
const money = (value: unknown) => (number(value) == null ? '—' : formatCurrencyBR(Number(value)))
function chart(
  series: Series | undefined,
  description: string,
  tone: MetricMiniChart['tone'],
  highlight?: number,
): MetricMiniChart | undefined {
  if (
    !series ||
    series.data.length < 2 ||
    series.labels.length !== series.data.length ||
    !series.data.every(Number.isFinite)
  )
    return undefined
  return { type: 'bar', values: series.data, labels: series.labels, description, tone, highlight }
}
type StockFilter = 'BAIXO' | 'ESGOTADO'
interface OverviewCard {
  label: string
  value: string
  description: string
  chart?: MetricMiniChart
  stockFilter?: StockFilter
}
function selectStock(filter: StockFilter) {
  store.filters.estoqueBaixo = store.filters.estoqueBaixo === filter ? 'TODOS' : filter
  store.updateTable()
}
const cards = computed<OverviewCard[]>(() => {
  const data = overview.value
  const kpi = data?.kpis
  const total = number(kpi?.totalVariantes)
  const empty = number(kpi?.semEstoque?.atual)
  const outOfStock =
    total && empty != null
      ? `${((empty / total) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% das variantes`
      : 'Variantes sem saldo disponível'
  const revenueChart = chart(
    data?.serieReceita,
    'Receita diária em reais nos últimos 30 dias',
    'green',
  )
  return [
    {
      label: 'Produtos cadastrados',
      value: count(kpi?.totalProdutosBase),
      description:
        kpi?.totalCategorias == null ? 'produtos base' : `${count(kpi.totalCategorias)} categorias`,
      chart: chart(
        data?.distribuicaoCategorias,
        'Produtos por categoria no catálogo atual',
        'blue',
      ),
    },
    ...(ui.permissoes.financeiro.visualizar
      ? [
          {
            label: 'Valor em estoque',
            value: money(kpi?.valorEstoque?.atual),
            description: 'saldo atual × custo médio',
          },
        ]
      : []),
    {
      label: 'Estoque baixo',
      stockFilter: 'BAIXO',
      value: count(kpi?.estoqueBaixo?.atual),
      description: 'requerem reposição',
      chart: chart(
        data?.saudeEstoque,
        'Distribuição atual do estoque; destaque para estoque baixo',
        'amber',
        1,
      ),
    },
    {
      label: 'Esgotados',
      stockFilter: 'ESGOTADO',
      value: count(kpi?.semEstoque?.atual),
      description: outOfStock,
      chart: chart(
        data?.saudeEstoque,
        'Distribuição atual do estoque; destaque para variantes esgotadas',
        'red',
        2,
      ),
    },
    {
      label: 'Variantes',
      value: count(kpi?.totalVariantes),
      description:
        kpi?.produtosNoPdv == null ? 'inclui a padrão' : `${count(kpi.produtosNoPdv)} no PDV`,
      chart: chart(data?.saudeEstoque, 'Variantes por situação atual do estoque', 'purple'),
    },
    ...(ui.permissoes.financeiro.visualizar
      ? [
          {
            label: 'Receita em 30 dias',
            value: money(kpi?.receita?.atual),
            description: 'vendas faturadas',
            chart: revenueChart ? { ...revenueChart, type: 'line' as const } : undefined,
          },
        ]
      : []),
  ]
})
</script>

<template>
  <CompactMetricRow
    v-if="canView"
    class="products-overview"
    title="Indicadores de produtos"
    description="Totais do catálogo completo, independentes da busca e dos filtros da tabela."
  >
    <CompactMetricCard
      v-for="card in cards"
      :key="card.label"
      v-bind="card"
      :loading="loading && !overview"
      :interactive="!!card.stockFilter"
      :active="!!card.stockFilter && store.filters.estoqueBaixo === card.stockFilter"
      @select="card.stockFilter && selectStock(card.stockFilter)"
    />
    <template #feedback>
      <div
        v-if="error"
        role="status"
        class="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
      >
        <span>{{ error }}</span
        ><button
          type="button"
          class="font-medium text-primary underline underline-offset-2"
          :disabled="loading"
          @click="load"
        >
          {{ loading ? 'Atualizando…' : 'Tentar novamente' }}
        </button>
      </div>
    </template>
  </CompactMetricRow>
</template>
