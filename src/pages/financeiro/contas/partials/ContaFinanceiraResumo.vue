<script setup lang="ts">
import { vTableTextTooltips } from '@/directives/tableTextTooltips'
import { maskMonetaryText, formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { computed } from 'vue'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import BarChart from '@/components/graficos/BarChart.vue'
import PieChart from '@/components/graficos/PieChart.vue'
import { useChartTheme } from '@/composables/useChartTheme'
import { formatCurrencyBR as currency } from '@/utils/formatters'
import type { ContaFinanceiraDetalhesResponse } from '@/types/schemas'
import { ArrowDownLeft, ArrowUpRight, CircleDollarSign, Wallet } from 'lucide-vue-next'

const props = defineProps<{ resumo: ContaFinanceiraDetalhesResponse['resumo']; periodo: string }>()
defineEmits<{ verMovimentacoes: [] }>()
const theme = useChartTheme()
const cards = computed(() => [
  {
    title: 'Saldo atual',
    value: props.resumo.saldoAtual,
    description: 'Saldo de toda a conta',
    icon: Wallet,
    tone: 'primary',
  },
  {
    title: 'Saldo previsto',
    value: props.resumo.saldoPrevisto,
    description: 'Saldo inicial e previsão do período',
    icon: CircleDollarSign,
    tone: 'primary',
  },
  {
    title: 'Entradas realizadas',
    value: props.resumo.entradasRealizadas,
    description: `Previstas: ${currency(props.resumo.entradasPrevistas)}`,
    icon: ArrowDownLeft,
    tone: 'income',
  },
  {
    title: 'Saídas realizadas',
    value: props.resumo.saidasRealizadas,
    description: `Previstas: ${currency(props.resumo.saidasPrevistas)}`,
    icon: ArrowUpRight,
    tone: 'expense',
  },
])
const forecast = computed(() => ({
  labels: ['Entradas', 'Saídas'],
  datasets: [
    {
      label: 'Previsto',
      data: [props.resumo.entradasPrevistas, props.resumo.saidasPrevistas],
      backgroundColor: theme.primarySoft.value,
      borderColor: theme.primary.value,
      borderWidth: 1,
      borderRadius: 5,
    },
    {
      label: 'Realizado',
      data: [props.resumo.entradasRealizadas, props.resumo.saidasRealizadas],
      backgroundColor: theme.primary.value,
      borderRadius: 5,
    },
  ],
}))
const barOptions = computed(() => ({
  ...theme.barOptions.value,
  plugins: {
    ...theme.barOptions.value.plugins,
    tooltip: {
      callbacks: { label: (ctx: any) => `${ctx.dataset.label}: ${currency(ctx.parsed.y)}` },
    },
  },
}))
const statuses = computed(() => [
  { label: 'Pagas', count: props.resumo.pagos, tone: 'bg-emerald-500', color: '#10b981' },
  { label: 'Pendentes', count: props.resumo.pendentes, tone: 'bg-amber-500', color: '#f59e0b' },
  { label: 'Atrasadas', count: props.resumo.atrasados, tone: 'bg-red-500', color: '#ef4444' },
])
const statusChart = computed(() => ({
  labels: statuses.value.map((item) => item.label),
  datasets: [
    {
      data: statuses.value.map((item) => item.count),
      backgroundColor: statuses.value.map((item) => item.color),
      borderWidth: 0,
      hoverOffset: 3,
    },
  ],
}))
const pieOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  cutout: '74%',
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx: any) =>
          `${ctx.label}: ${ctx.parsed} ${ctx.parsed === 1 ? 'parcela' : 'parcelas'}`,
      },
    },
  },
}))
</script>

<template>
  <section class="space-y-4" aria-label="Resumo financeiro da conta">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="text-base font-semibold">Visão financeira</h2>
        <p class="mt-0.5 text-xs text-muted-foreground">
          Movimentações por vencimento · {{ periodo }}
        </p>
      </div>
      <Button type="button" variant="outline" size="sm" @click="$emit('verMovimentacoes')"
        >Ver movimentações</Button
      >
    </div>
    <div class="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Card
        v-for="item in cards"
        :key="item.title"
        class="account-stat min-w-0"
        :class="`account-stat--${item.tone}`"
      >
        <CardContent class="flex items-start gap-3 p-3.5">
          <span
            class="shrink-0 rounded-xl p-2.5"
            :class="
              item.tone === 'income'
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : item.tone === 'expense'
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                  : 'bg-primary/10 text-primary'
            "
          >
            <component :is="item.icon" class="size-5" aria-hidden="true" />
          </span>
          <div class="min-w-0">
            <p class="text-xs font-medium text-muted-foreground">{{ item.title }}</p>
            <p class="mt-0.5 break-words text-xl font-bold tracking-tight tabular-nums">
              {{ privateCurrency(item.value) }}
            </p>
            <p class="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              {{ maskMonetaryText(item.description) }}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
    <div class="grid min-w-0 gap-4 lg:grid-cols-3">
      <Card class="account-detail-card min-w-0 lg:col-span-2">
        <CardHeader class="p-4 pb-2">
          <CardTitle class="text-sm">Entradas e saídas</CardTitle>
          <CardDescription
            >Compare os valores previstos e realizados no período filtrado.</CardDescription
          >
        </CardHeader>
        <CardContent class="p-4 pt-2">
          <div class="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span
              ><span
                class="mr-1.5 inline-block size-2 rounded-sm border border-primary bg-primary/15"
              />Previsto</span
            >
            <span><span class="mr-1.5 inline-block size-2 rounded-sm bg-primary" />Realizado</span>
          </div>
          <div
            class="h-56 min-w-0"
            role="img"
            aria-label="Comparativo de entradas e saídas previstas e realizadas no período"
          >
            <BarChart :data="forecast" :options="barOptions" />
          </div>
          <details class="mt-3 text-xs text-muted-foreground">
            <summary class="cursor-pointer font-medium">Ver valores do gráfico</summary>
            <table v-table-text-tooltips class="mt-3 w-full text-left tabular-nums">
              <caption class="sr-only">
                Valores do período filtrado
              </caption>
              <thead>
                <tr>
                  <th scope="col" class="py-1">Tipo</th>
                  <th scope="col" class="py-1 text-right">Previsto</th>
                  <th scope="col" class="py-1 text-right">Realizado</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row" class="py-1 font-medium">Entradas</th>
                  <td class="text-right">{{ privateCurrency(resumo.entradasPrevistas) }}</td>
                  <td class="text-right">{{ privateCurrency(resumo.entradasRealizadas) }}</td>
                </tr>
                <tr>
                  <th scope="row" class="py-1 font-medium">Saídas</th>
                  <td class="text-right">{{ privateCurrency(resumo.saidasPrevistas) }}</td>
                  <td class="text-right">{{ privateCurrency(resumo.saidasRealizadas) }}</td>
                </tr>
              </tbody>
            </table>
          </details>
        </CardContent>
      </Card>
      <Card class="account-detail-card min-w-0">
        <CardHeader class="p-4 pb-2">
          <CardTitle class="text-sm">Situação das parcelas</CardTitle>
          <CardDescription>Distribuição no período filtrado.</CardDescription>
        </CardHeader>
        <CardContent class="p-4 pt-2">
          <div class="relative mx-auto h-40 max-w-52">
            <div
              v-if="resumo.totalMovimentacoes"
              class="h-full"
              role="img"
              :aria-label="statuses.map((item) => `${item.label}: ${item.count}`).join('; ')"
            >
              <PieChart :data="statusChart" :options="pieOptions" />
            </div>
            <div
              v-else
              class="mx-auto size-40 rounded-full border-[14px] border-muted"
              aria-hidden="true"
            />
            <div
              class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
            >
              <strong class="text-3xl font-bold tabular-nums">{{
                resumo.totalMovimentacoes
              }}</strong>
              <span class="text-xs text-muted-foreground">{{
                resumo.totalMovimentacoes === 1 ? 'parcela' : 'parcelas'
              }}</span>
            </div>
          </div>
          <dl class="mt-5 space-y-2.5 text-xs">
            <div v-for="item in statuses" :key="item.label" class="flex items-center gap-2">
              <span class="size-2 rounded-full" :class="item.tone" aria-hidden="true" />
              <dt class="text-muted-foreground">{{ item.label }}</dt>
              <dd class="ml-auto font-semibold tabular-nums">{{ item.count }}</dd>
            </div>
          </dl>
          <p
            v-if="!resumo.totalMovimentacoes"
            class="mt-4 text-center text-xs text-muted-foreground"
          >
            Nenhuma movimentação para os filtros atuais.
          </p>
        </CardContent>
      </Card>
    </div>
  </section>
</template>

<style scoped>
.account-stat {
  --stat-accent: var(--primary);
  background: linear-gradient(135deg, hsl(var(--stat-accent) / 0.1), hsl(var(--card)) 80%);
  border-color: hsl(var(--stat-accent) / 0.18);
  box-shadow: none;
}
.account-stat--income {
  --stat-accent: 160 84% 39%;
}
.account-stat--expense {
  --stat-accent: 38 92% 50%;
}
:global(html[data-low-color='true'] .account-stat) {
  --stat-accent: var(--primary);
}
</style>
