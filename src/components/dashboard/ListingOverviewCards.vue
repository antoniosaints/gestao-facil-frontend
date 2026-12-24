<script setup lang="ts">
import { computed, onScopeDispose, shallowRef, ref, watch } from 'vue'
import { useUiStore } from '@/stores/ui/uiStore'
import http from '@/utils/axios'
import CompactMetricCard from './CompactMetricCard.vue'
import CompactMetricRow from './CompactMetricRow.vue'
import {
  buildListingOverviewCards,
  listingOverviewEndpoints,
  type ListingOverviewCard,
  type ListingOverviewData,
  type OverviewDomain,
} from './listingOverview'

const props = defineProps<{
  domain: OverviewDomain
  filters: Record<string, any>
  clienteId?: number
}>()
const emit = defineEmits<{ 'filter-change': [] }>()
const ui = useUiStore()
const canView = computed(
  () =>
    ui.permissoes[
      props.domain === 'lancamentos'
        ? 'financeiro'
        : props.domain === 'vendas'
          ? 'vendas'
          : props.domain === 'clientes'
            ? 'clientes'
            : 'servicos'
    ].visualizar,
)
const data = shallowRef<ListingOverviewData | null>(null)
const loading = ref(false),
  error = ref('')
const titles: Record<OverviewDomain, string> = {
  lancamentos: 'Indicadores de lançamentos',
  vendas: 'Indicadores de vendas',
  ordens: 'Indicadores de ordens de serviço',
  servicos: 'Indicadores de serviços',
  clientes: 'Indicadores de clientes e fornecedores',
}
const cards = computed(() =>
  buildListingOverviewCards(props.domain, data.value, ui.permissoes.financeiro.visualizar),
)
let controller: AbortController | undefined
onScopeDispose(() => controller?.abort())
async function load() {
  if (!canView.value) return
  controller?.abort()
  const request = new AbortController()
  controller = request
  loading.value = true
  error.value = ''
  try {
    const response = await http.get(listingOverviewEndpoints[props.domain], {
      signal: request.signal,
      params: props.clienteId ? { clienteId: props.clienteId } : {},
    })
    if (!Number.isFinite(response.data?.total) || !Array.isArray(response.data?.groups))
      throw new Error('Resumo indisponível')
    if (!request.signal.aborted) data.value = response.data
  } catch {
    if (!request.signal.aborted) error.value = 'Não foi possível atualizar os indicadores.'
  } finally {
    if (!request.signal.aborted) loading.value = false
  }
}
watch(
  [canView, () => props.domain, () => props.clienteId, () => ui.contaInfo.id],
  () => {
    controller?.abort()
    data.value = null
    error.value = ''
    if (canView.value) void load()
    else loading.value = false
  },
  { immediate: true },
)
// A busca e os filtros alteram a lista. Os cards mantêm os totais de todo o escopo.
const criteria = () => JSON.stringify({ ...props.filters, update: undefined })
watch([() => props.filters.update, criteria], ([update, next], [previousUpdate, previous]) => {
  if (update !== previousUpdate && next === previous) void load()
})
function active(card: ListingOverviewCard) {
  return !!card.filter && props.filters[card.filter.key] === card.filter.value
}
function select(card: ListingOverviewCard) {
  if (!card.filter) return
  props.filters[card.filter.key] = active(card) ? card.filter.neutral : card.filter.value
  emit('filter-change')
}
</script>

<template>
  <CompactMetricRow
    v-if="canView"
    :title="titles[domain]"
    :description="`Totais de todo o período ${clienteId ? 'deste cliente' : 'da empresa'}, independentes da busca e dos filtros da tabela.`"
  >
    <CompactMetricCard
      v-for="card in cards"
      :key="card.label"
      :label="card.label"
      :value="card.value"
      :description="card.description"
      :chart="card.chart"
      :loading="loading && !data"
      :interactive="!!card.filter"
      :active="active(card)"
      @select="select(card)"
    />
    <template #feedback
      ><div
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
      </div></template
    >
  </CompactMetricRow>
</template>
