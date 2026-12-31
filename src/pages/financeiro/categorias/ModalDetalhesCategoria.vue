<script setup lang="ts">
import { vTableTextTooltips } from '@/directives/tableTextTooltips'
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'

import { computed, ref, watch } from 'vue'
import { ArrowDownLeft, ArrowUpRight, ChartColumn, Loader2, RefreshCw } from 'lucide-vue-next'
import ModalView from '@/components/formulario/ModalView.vue'
import BarChart from '@/components/graficos/BarChart.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { useViewRequest } from '@/composables/useViewRequest'
import { useChartTheme } from '@/composables/useChartTheme'
import { financialDateKey } from '@/utils/financialDate'
import { formatCurrencyBR as money } from '@/utils/formatters'
import type { CategoriaArvoreNode } from '@/types/schemas'
import type { CategoriaFinanceiraDetalhes } from '@/types/categoriaFinanceiraDetalhes'

const open = defineModel<boolean>('open', { default: false })
const props = defineProps<{ categoria: CategoriaArvoreNode | null }>()
const detalhes = ref<CategoriaFinanceiraDetalhes>()
const ano = ref(Number(financialDateKey().slice(0, 4)))
const incluirSubcategorias = ref(true)
const filtroError = ref('')
const { loading, hasLoaded, error, run } = useViewRequest()
const { barOptions, tickColor } = useChartTheme()
const title = computed(() => `Detalhes · ${props.categoria?.nome || 'Categoria financeira'}`)
const monthLabel = (mes: string) => new Date(`${mes}-15T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'short', timeZone: 'UTC' })
const chartData = computed(() => ({
  labels: detalhes.value?.meses.map(m => monthLabel(m.mes)) || [],
  datasets: [
    { label: 'Entradas recebidas', data: detalhes.value?.meses.map(m => m.entradas) || [], backgroundColor: '#10b981', maxBarThickness: 28 },
    { label: 'Saídas pagas', data: detalhes.value?.meses.map(m => m.saidas) || [], backgroundColor: '#f97316', maxBarThickness: 28 },
  ],
}))
const chartOptions = computed(() => ({ ...barOptions.value, plugins: { ...barOptions.value.plugins,
  tooltip: { callbacks: { label: (ctx: any) => `${ctx.dataset.label}: ${money(ctx.parsed.y)}` } },
  legend: { display: false, labels: { color: tickColor.value } },
} }))

async function carregar() {
  if (!open.value || !props.categoria) return
  const year = Number(ano.value)
  if (!Number.isInteger(year) || year < 2000 || year > 2100) { filtroError.value = 'Informe um ano entre 2000 e 2100.'; return }
  filtroError.value = ''
  const id = props.categoria.id, subcategorias = incluirSubcategorias.value
  await run(signal => LancamentosRepository.detalhesCategoria(id, year, subcategorias, signal), data => {
    if (open.value && props.categoria?.id === id) detalhes.value = data
  })
}
watch([open, () => props.categoria?.id], ([active]) => {
  if (!active) return
  detalhes.value = undefined
  hasLoaded.value = false
  ano.value = Number(financialDateKey().slice(0, 4))
  incluirSubcategorias.value = true
  void carregar()
}, { immediate: true })

const filterFeedback = provideFilterFeedback({ filters: () => ({}), clear: () => { ano.value = Number(financialDateKey().slice(0, 4)); incluirSubcategorias.value = true; carregar() },
  count: () => Number(Number(ano.value) !== Number(financialDateKey().slice(0, 4))) + Number(!incluirSubcategorias.value),
})
</script>

<template>
  <ModalView v-model:open="open" :title="title" :icon="ChartColumn" :description="props.categoria?.caminho"
    size="5xl" content-class="operations-dialog" mobile-variant="dialog">
    <div class="min-w-0 space-y-5 px-4">
      <form class="flex flex-wrap items-end gap-3" @submit.prevent="carregar">
        <div class="space-y-1"><label for="ano-categoria" class="text-sm font-medium">Ano</label>
          <Input id="ano-categoria" v-model="ano" type="number" min="2000" max="2100" step="1" class="w-28" :disabled="loading" />
        </div>
        <label class="flex min-h-9 items-center gap-2 text-sm"><Checkbox v-model="incluirSubcategorias" :disabled="loading" />Incluir subcategorias</label>
        <Button type="submit" variant="outline" :disabled="loading"><RefreshCw class="size-4" :class="{ 'animate-spin': loading }" />Atualizar resumo</Button>
<ActiveFilterStatus :count="filterFeedback.count.value" @clear="filterFeedback.clear" />
      </form>
      <p v-if="filtroError" role="alert" class="text-sm text-destructive">{{ filtroError }}</p>
      <div v-if="error" role="alert" class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 p-3 text-sm">
        <span>{{ error }}</span><Button variant="outline" size="sm" :disabled="loading" @click="carregar">Tentar novamente</Button>
      </div>
      <p v-if="loading" role="status" class="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 class="size-4 animate-spin" />Carregando resumo financeiro…</p>
      <template v-if="detalhes">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{{ detalhes.ano }} · {{ detalhes.incluirSubcategorias ? `Categoria e ${detalhes.categoria.totalSubcategorias} subcategoria(s)` : 'Somente esta categoria' }}</span>
          <span>{{ detalhes.resumo.totalLancamentos }} lançamento(s) · {{ detalhes.resumo.totalParcelas }} parcela(s)</span>
        </div>
        <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div class="rounded-lg border bg-card p-3"><p class="flex items-center gap-1 text-xs text-muted-foreground"><ArrowDownLeft class="size-4 text-emerald-500" />Entradas recebidas</p><p class="mt-2 text-lg font-semibold tabular-nums">{{ privateCurrency(detalhes.resumo.entradas) }}</p></div>
          <div class="rounded-lg border bg-card p-3"><p class="flex items-center gap-1 text-xs text-muted-foreground"><ArrowUpRight class="size-4 text-orange-500" />Saídas pagas</p><p class="mt-2 text-lg font-semibold tabular-nums">{{ privateCurrency(detalhes.resumo.saidas) }}</p></div>
          <div class="rounded-lg border bg-card p-3"><p class="text-xs text-muted-foreground">Resultado do período</p><p class="mt-2 text-lg font-semibold tabular-nums" :class="detalhes.resumo.resultado < 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'">{{ privateCurrency(detalhes.resumo.resultado) }}</p></div>
          <div class="rounded-lg border bg-card p-3"><p class="text-xs text-muted-foreground">Resultado previsto</p><p class="mt-2 text-lg font-semibold tabular-nums">{{ privateCurrency(detalhes.resumo.resultadoPrevisto) }}</p><p class="mt-1 text-xs text-muted-foreground">Resultado + a receber − a pagar</p></div>
        </div>
        <section class="space-y-3 rounded-lg border p-4" aria-label="Evolução mensal da categoria">
          <div class="flex flex-wrap items-center justify-between gap-2"><h3 class="text-sm font-semibold">Entradas e saídas por mês</h3>
            <div class="flex gap-3 text-xs text-muted-foreground"><span class="flex items-center gap-1"><span class="size-2 rounded-full bg-emerald-500" />Recebidas</span><span class="flex items-center gap-1"><span class="size-2 rounded-full bg-orange-500" />Pagas</span></div>
          </div>
          <p v-if="!detalhes.resumo.totalParcelas" class="text-sm text-muted-foreground">Nenhuma movimentação nesta categoria no ano selecionado.</p>
          <div class="h-64 min-w-0 sm:h-72" role="img" :aria-label="`Gráfico de entradas recebidas e saídas pagas em ${detalhes.ano}. Valores detalhados na tabela mensal.`"><BarChart :data="chartData" :options="chartOptions" /></div>
        </section>
        <div class="grid gap-3 sm:grid-cols-2">
          <div class="rounded-lg border p-4"><p class="text-sm font-medium">A receber no ano</p><p class="mt-1 text-xl font-semibold tabular-nums">{{ privateCurrency(detalhes.resumo.receber) }}</p><p class="mt-1 text-xs text-muted-foreground">{{ privateCurrency(detalhes.resumo.atrasadoReceber) }} em atraso</p></div>
          <div class="rounded-lg border p-4"><p class="text-sm font-medium">A pagar no ano</p><p class="mt-1 text-xl font-semibold tabular-nums">{{ privateCurrency(detalhes.resumo.pagar) }}</p><p class="mt-1 text-xs text-muted-foreground">{{ privateCurrency(detalhes.resumo.atrasadoPagar) }} em atraso</p></div>
        </div>
        <section class="space-y-3 rounded-lg border p-4" aria-label="Participação no financeiro geral">
          <h3 class="text-sm font-semibold">Participação no financeiro geral · {{ detalhes.ano }}</h3>
          <div class="grid gap-4 sm:grid-cols-2">
            <div><div class="flex justify-between gap-2 text-sm"><span>Entradas recebidas</span><strong>{{ detalhes.geral.participacaoEntradas.toLocaleString('pt-BR') }}%</strong></div>
              <div class="mt-2 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div class="h-full bg-emerald-500" :style="{ width: `${detalhes.geral.participacaoEntradas}%` }" /></div>
              <p class="mt-2 text-xs text-muted-foreground">{{ privateCurrency(detalhes.resumo.entradas) }} da categoria / {{ privateCurrency(detalhes.geral.entradas) }} no geral</p>
            </div>
            <div><div class="flex justify-between gap-2 text-sm"><span>Saídas pagas</span><strong>{{ detalhes.geral.participacaoSaidas.toLocaleString('pt-BR') }}%</strong></div>
              <div class="mt-2 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div class="h-full bg-orange-500" :style="{ width: `${detalhes.geral.participacaoSaidas}%` }" /></div>
              <p class="mt-2 text-xs text-muted-foreground">{{ privateCurrency(detalhes.resumo.saidas) }} da categoria / {{ privateCurrency(detalhes.geral.saidas) }} no geral</p>
            </div>
          </div>
          <div class="flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
            <span>Resultado geral: {{ privateCurrency(detalhes.geral.resultado) }}</span>
            <span>A receber no geral: {{ privateCurrency(detalhes.geral.receber) }}</span>
            <span>A pagar no geral: {{ privateCurrency(detalhes.geral.pagar) }}</span>
          </div>
        </section>
        <section class="min-w-0 space-y-2"><h3 class="text-sm font-semibold">Resumo mensal</h3>
          <div class="overflow-x-auto rounded-lg border"><table v-table-text-tooltips class="w-full min-w-[600px] text-sm">
            <caption class="sr-only">Valores mensais da categoria em reais</caption>
            <thead class="bg-muted/30 text-xs text-muted-foreground"><tr><th class="p-3 text-left">Mês</th><th class="p-3 text-right">Recebido</th><th class="p-3 text-right">Pago</th><th class="p-3 text-right">Resultado</th><th class="p-3 text-right">A receber</th><th class="p-3 text-right">A pagar</th></tr></thead>
            <tbody><tr v-for="mes in detalhes.meses" :key="mes.mes" class="border-t tabular-nums"><th scope="row" class="px-3 py-2 text-left font-medium capitalize">{{ monthLabel(mes.mes) }}</th><td class="px-3 py-2 text-right">{{ privateCurrency(mes.entradas) }}</td><td class="px-3 py-2 text-right">{{ privateCurrency(mes.saidas) }}</td><td class="px-3 py-2 text-right" :class="mes.resultado < 0 ? 'text-red-600 dark:text-red-400' : ''">{{ privateCurrency(mes.resultado) }}</td><td class="px-3 py-2 text-right">{{ privateCurrency(mes.receber) }}</td><td class="px-3 py-2 text-right">{{ privateCurrency(mes.pagar) }}</td></tr></tbody>
            <tfoot class="border-t bg-muted/30 font-semibold tabular-nums"><tr><th scope="row" class="p-3 text-left">Total</th><td class="p-3 text-right">{{ privateCurrency(detalhes.resumo.entradas) }}</td><td class="p-3 text-right">{{ privateCurrency(detalhes.resumo.saidas) }}</td><td class="p-3 text-right">{{ privateCurrency(detalhes.resumo.resultado) }}</td><td class="p-3 text-right">{{ privateCurrency(detalhes.resumo.receber) }}</td><td class="p-3 text-right">{{ privateCurrency(detalhes.resumo.pagar) }}</td></tr></tfoot>
          </table></div>
        </section>
        <p class="text-xs leading-relaxed text-muted-foreground">Recebimentos e pagamentos usam a data de pagamento; valores em aberto usam o vencimento no ano selecionado e descontam pagamentos parciais. Registros ignorados e contas de controle não entram nos totais nem no comparativo geral. O resultado representa a movimentação da categoria, sem saldo inicial de contas.</p>
      </template>
    </div>
    <template #footer><div class="flex justify-end"><Button variant="secondary" @click="open = false">Fechar</Button></div></template>
  </ModalView>
</template>
