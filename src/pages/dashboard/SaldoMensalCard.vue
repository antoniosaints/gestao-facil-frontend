<script setup lang="ts">
import { vTableTextTooltips } from '@/directives/tableTextTooltips'
import { formatPrivateCurrency as formatCurrencyBR } from '@/utils/monetaryVisibility'

import { computed } from 'vue'
import { HandCoins } from 'lucide-vue-next'
import BarChart from '@/components/graficos/BarChart.vue'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { themeColor, useChartTheme } from '@/composables/useChartTheme'

import { formatFinancialMonth } from '@/utils/financialDate'
import type { SaldoMensalAnalise } from '@/types/dashboardFinanceiro'
import { monthlyResultLabels } from './financialInsights'
import { activeThemeCustomization } from '@/utils/theme'

const props = defineProps<{ data: SaldoMensalAnalise }>()
const { primary, tickColor, barOptions } = useChartTheme()
const plugins = [monthlyResultLabels(() => tickColor.value, () => themeColor('--card'), () => activeThemeCustomization.value.baixaCor ? tickColor.value : '#e11d48')]
const periodo = (inicio: string, fim: string) => inicio.slice(0, 7) === fim.slice(0, 7)
  ? formatFinancialMonth(inicio) : `${formatFinancialMonth(inicio, 'numeric')} a ${formatFinancialMonth(fim, 'numeric')}`
const anteriores = computed(() => props.data.comparacao.meses.map(mes => ({ ...mes, periodo: 'Anterior' })))
const meses = computed(() => [...anteriores.value, ...props.data.meses.map(mes => ({ ...mes, periodo: 'Selecionado' }))])
const chart = computed(() => ({ labels: meses.value.map(mes => mes.label), datasets: [
  { type: 'bar', label: 'Receitas pagas', data: meses.value.map(mes => mes.receitas), backgroundColor: 'rgba(16, 185, 129, 0.72)', maxBarThickness: 26, borderRadius: 4, borderSkipped: false, order: 2 },
  { type: 'bar', label: 'Despesas pagas', data: meses.value.map(mes => mes.despesas), backgroundColor: 'rgba(148, 163, 184, 0.6)', maxBarThickness: 26, borderRadius: 4, borderSkipped: false, order: 2 },
  { type: 'line', label: 'Saldo', data: meses.value.map(mes => mes.saldo), borderColor: props.data.total.saldo < 0 ? '#e11d48' : primary.value, backgroundColor: primary.value,
    pointBackgroundColor: meses.value.map(mes => mes.saldo < 0 ? '#e11d48' : primary.value), pointBorderColor: themeColor('--card'),
    pointBorderWidth: 2, pointRadius: 5, pointHoverRadius: 6, borderWidth: 2.5, tension: 0.25, fill: false, order: 1 },
] }))
const options = computed(() => ({ ...barOptions.value,
  layout: { padding: { top: 12, right: 12, bottom: 0, left: 4 } },
  scales: {
    x: { grid: { display: false }, border: { display: false }, ticks: { color: tickColor.value, font: { size: 11 }, maxRotation: 0 } },
    y: { ...barOptions.value.scales.y, grace: '20%', border: { display: false },
      ticks: { color: tickColor.value, maxTicksLimit: 5, padding: 8, font: { size: 11 }, callback: (value: string | number) => `R$ ${new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 0 }).format(Number(value))}` },
      grid: { display: true, drawTicks: false, color: (context: any) => context.tick.value === 0 ? themeColor('--border') : themeColor('--muted-foreground', 0.08) },
    },
  },
  plugins: {
    ...barOptions.value.plugins,
    legend: { display: true, position: 'top' as const, align: 'end' as const, labels: { color: tickColor.value, usePointStyle: true, pointStyle: 'circle', boxWidth: 7, boxHeight: 7, padding: 16, font: { size: 11 } } },
    tooltip: { backgroundColor: themeColor('--popover'), titleColor: themeColor('--popover-foreground'), bodyColor: themeColor('--popover-foreground'), borderColor: themeColor('--border'), borderWidth: 1, cornerRadius: 8, padding: 12, usePointStyle: true,
      callbacks: { title: (items: any[]) => { const mes = meses.value[items[0]?.dataIndex]; return mes ? `${mes.label} · ${mes.periodo}` : '' }, label: (context: any) => ` ${context.dataset.label}: ${formatCurrencyBR(context.parsed.y)}` },
    },
  },
}))
</script>

<template>
  <Card class="operation-surface h-full min-w-0 border-border/70 bg-card shadow-sm">
    <CardHeader class="pb-3 pr-14">
      <CardTitle class="flex items-center gap-2 text-lg"><HandCoins class="size-5 text-emerald-600" />Saldo mensal</CardTitle>
      <CardDescription>Por vencimento · {{ periodo(data.inicio, data.fim) }} · sem saldo inicial</CardDescription>
    </CardHeader>
    <CardContent>
      <div class="min-w-0 overflow-x-auto" role="img" :aria-label="`Receitas, despesas e resultado por vencimento. Selecionado: ${periodo(data.inicio, data.fim)}. Anterior: ${periodo(data.comparacao.inicio, data.comparacao.fim)}. Resultado ${formatCurrencyBR(data.total.saldo)}; receitas ${formatCurrencyBR(data.total.receitas)}; despesas ${formatCurrencyBR(data.total.despesas)}. Variação ${formatCurrencyBR(data.comparacao.variacao)}.`">
        <div class="h-64" :style="{ minWidth: `${Math.max(260, meses.length * 110)}px` }"><BarChart monetary :data="chart" :options="options" :plugins="plugins" /></div>
      </div>
      <div class="sr-only"><table v-table-text-tooltips>
        <caption>Valores por mês de vencimento, incluindo o período anterior</caption>
        <thead><tr><th>Mês / período</th><th>Receitas</th><th>Despesas</th><th>Resultado</th></tr></thead>
        <tbody><tr v-for="mes in meses" :key="mes.referencia"><th>{{ mes.label }} · {{ mes.periodo }}</th><td>{{ formatCurrencyBR(mes.receitas) }}</td><td>{{ formatCurrencyBR(mes.despesas) }}</td><td>{{ formatCurrencyBR(mes.saldo) }}</td></tr></tbody>
      </table></div>
    </CardContent>
  </Card>
</template>
