<script setup lang="ts">
import { maskMonetaryText, formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { computed, ref } from 'vue'
import type { ClienteFinanceiro, ClienteScore as Score } from '@/types/clienteFinanceiro'
import ClienteScoreGauge from './ClienteScoreGauge.vue'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import BarChart from '@/components/graficos/BarChart.vue'
import LineChart from '@/components/graficos/LineChart.vue'
import { useChartTheme } from '@/composables/useChartTheme'
import { formatCurrencyBR as currency } from '@/utils/formatters'
import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  ClockAlert,
  Info,
  UserRound,
  WalletCards,
} from 'lucide-vue-next'

const props = defineProps<{ financeiro?: ClienteFinanceiro; score?: Score }>()
defineEmits<{ verLancamentos: [] }>()
const theme = useChartTheme()
const historyOpen = ref(false)
function toggleHistory(event: Event) {
  historyOpen.value = (event.target as HTMLDetailsElement).open
}
const monthLabel = (key?: string) =>
  key
    ? new Date(`${key}-01T12:00:00-03:00`).toLocaleDateString('pt-BR', {
        month: 'long',
        year: 'numeric',
        timeZone: 'America/Sao_Paulo',
      })
    : 'Mês atual'
const currentMonth = computed(() => monthLabel(props.financeiro?.mes?.referencia))
const compactMonth = computed(() => {
  const key = props.financeiro?.mes?.referencia
  return key
    ? `${new Date(`${key}-01T12:00:00-03:00`).toLocaleDateString('pt-BR', { month: 'short', timeZone: 'America/Sao_Paulo' }).replace('.', '')}/${key.slice(0, 4)}`
    : 'Mês atual'
})
const series = computed(() => props.financeiro?.evolucao ?? [])
const labels = computed(() =>
  series.value.map((m) =>
    new Date(`${m.mes}-01T12:00:00-03:00`).toLocaleDateString('pt-BR', {
      month: 'short',
      timeZone: 'America/Sao_Paulo',
    }),
  ),
)
const forecast = computed(() => ({
  labels: labels.value,
  datasets: [
    {
      label: 'A receber previsto',
      data: series.value.map((m) => m.previstoReceber),
      backgroundColor: '#10b981',
      borderRadius: 4,
    },
    {
      label: 'A pagar previsto',
      data: series.value.map((m) => m.previstoPagar),
      backgroundColor: '#f59e0b',
      borderRadius: 4,
    },
  ],
}))
const actual = computed(() => ({
  labels: labels.value,
  datasets: [
    {
      label: 'Recebido',
      data: series.value.map((m) => m.recebido),
      borderColor: '#10b981',
      backgroundColor: '#10b98120',
      fill: true,
      tension: 0.3,
    },
    {
      label: 'Pago',
      data: series.value.map((m) => m.pago),
      borderColor: '#f59e0b',
      backgroundColor: '#f59e0b10',
      fill: true,
      tension: 0.3,
    },
  ],
}))
function chartOptions(base: any) {
  return {
    ...base,
    plugins: {
      ...base.plugins,
      tooltip: {
        callbacks: { label: (ctx: any) => `${ctx.dataset.label}: ${currency(ctx.parsed.y)}` },
      },
    },
  }
}
const forecastOptions = computed(() => ({
  ...chartOptions(theme.barOptions.value),
  scales: {
    ...theme.barOptions.value.scales,
    y: {
      ...theme.barOptions.value.scales.y,
      grid: { display: true, color: theme.gridColor.value },
    },
  },
}))
const actualOptions = computed(() => chartOptions(theme.lineOptions.value))
const hasForecast = computed(() => series.value.some((m) => m.previstoReceber || m.previstoPagar))
const hasActual = computed(() => series.value.some((m) => m.recebido || m.pago))
const cards = computed(() => [
  {
    title: 'A receber no mês',
    value: props.financeiro?.mes?.receber ?? 0,
    description: `Em aberto · ${compactMonth.value}`,
    icon: ArrowDownLeft,
    color: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-500/10',
    tone: 'receber',
  },
  {
    title: 'A pagar no mês',
    value: props.financeiro?.mes?.pagar ?? 0,
    description: `Em aberto · ${compactMonth.value}`,
    icon: ArrowUpRight,
    color: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-500/10',
    tone: 'pagar',
  },
  {
    title: 'Total a receber',
    value: props.financeiro?.pendenteReceber ?? 0,
    description: 'Todos os vencimentos em aberto',
    icon: WalletCards,
    color: 'text-primary dark:text-sky-300',
    bg: 'bg-primary/10',
    tone: 'total',
  },
  {
    title: 'Recebíveis em atraso',
    value: props.score?.totalVencido ?? 0,
    description: `${props.score?.parcelasVencidas ?? 0} ${props.score?.parcelasVencidas === 1 ? 'parcela' : 'parcelas'} · maior atraso: ${props.score?.maiorAtrasoDias ?? 0} dias`,
    icon: ClockAlert,
    color: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-500/10',
    tone: 'atraso',
  },
])
const day = (key: string) => key.split('-').reverse().join('/')
</script>

<template>
  <section class="space-y-4" aria-label="Acompanhamento financeiro do cliente">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-semibold">Visão financeira</h2>
        <p class="text-xs text-muted-foreground">
          Acompanhe compromissos, pagamentos e pontualidade.
        </p>
      </div>
      <Button type="button" variant="outline" size="sm" @click="$emit('verLancamentos')"
        >Ver lançamentos</Button
      >
    </div>
    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Card
        v-for="item in cards"
        :key="item.title"
        class="customer-financial-stat min-w-0"
        :class="`customer-financial-stat--${item.tone}`"
      >
        <CardContent class="flex items-start gap-3 p-3.5">
          <div class="shrink-0 rounded-xl p-2.5" :class="[item.bg, item.color]">
            <component :is="item.icon" class="h-5 w-5" />
          </div>
          <div class="min-w-0">
            <p class="text-xs font-medium text-muted-foreground">{{ item.title }}</p>
            <p
              class="mt-0.5 break-words text-xl font-bold tracking-tight tabular-nums"
              :class="item.color"
            >
              {{ privateCurrency(item.value) }}
            </p>
            <p class="mt-1 text-[11px] leading-relaxed text-muted-foreground" :title="currentMonth">
              {{ maskMonetaryText(item.description) }}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
    <div class="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-3">
      <Card class="customer-detail-card min-w-0 lg:col-span-2">
        <CardHeader class="p-4 pb-2"
          ><CardTitle class="text-sm">Compromissos por mês</CardTitle
          ><CardDescription
            >Valores previstos por vencimento, incluindo os já quitados.</CardDescription
          ></CardHeader
        >
        <CardContent class="p-4 pt-2">
          <div class="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span
              ><span class="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500"></span>A receber
              previsto</span
            ><span
              ><span class="mr-1 inline-block h-2 w-2 rounded-full bg-amber-500"></span>A pagar
              previsto</span
            >
          </div>
          <div
            v-if="hasForecast"
            class="h-56 min-w-0"
            role="img"
            aria-label="Compromissos a receber e a pagar dos últimos seis meses"
          >
            <BarChart :data="forecast" :options="forecastOptions" />
          </div>
          <p
            v-else
            class="flex h-56 items-center justify-center text-center text-sm text-muted-foreground"
          >
            Sem compromissos nos últimos seis meses.
          </p>
          <details v-if="hasForecast" class="mt-3 text-xs text-muted-foreground">
            <summary class="cursor-pointer">Ver valores do gráfico</summary>
            <ul class="mt-2 space-y-1">
              <li v-for="m in series" :key="m.mes">
                {{ monthLabel(m.mes) }}: a receber {{ privateCurrency(m.previstoReceber) }} · a pagar
                {{ privateCurrency(m.previstoPagar) }}
              </li>
            </ul>
          </details>
        </CardContent>
      </Card>
      <Card class="customer-detail-card min-w-0">
        <CardHeader class="p-4 pb-2"
          ><CardTitle class="text-sm">Score do cliente</CardTitle
          ><CardDescription
            >Quanto maior, melhor o histórico financeiro.</CardDescription
          ></CardHeader
        >
        <CardContent class="space-y-3 p-4 pt-0">
          <ClienteScoreGauge :score="score" />
          <div class="space-y-2.5 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="flex items-center gap-2 text-muted-foreground"
                ><UserRound class="h-4 w-4 shrink-0" />Pagamentos no prazo</span
              ><strong>{{
                score?.pontualidade == null ? 'Sem histórico' : `${score.pontualidade}%`
              }}</strong>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="flex items-center gap-2 text-muted-foreground"
                ><BadgeCheck class="h-4 w-4 shrink-0" />Pagamentos avaliados</span
              ><strong>{{ score?.pagamentosAvaliados ?? 0 }}</strong>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="flex items-center gap-2 text-muted-foreground"
                ><CalendarDays class="h-4 w-4 shrink-0" />Meses com atraso</span
              ><strong>{{ score?.mesesComAtraso ?? 0 }}</strong>
            </div>
          </div>
          <p v-if="score?.faixa === 'SEM_HISTORICO'" class="text-xs text-muted-foreground">
            Pontuação inicial de 50: ainda não há pagamentos ou atrasos para avaliar.
          </p>
          <details class="group rounded-lg bg-muted/35 text-xs text-muted-foreground">
            <summary
              class="flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2.5 font-medium [&::-webkit-details-marker]:hidden"
            >
              <Info class="h-4 w-4 shrink-0" />Como o score é calculado<ChevronDown
                class="ml-auto h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-180"
              />
            </summary>
            <p class="px-3 pb-3 leading-relaxed">
              Pontualidade: 35 pontos; proporção do saldo em dia: 30; dias de atraso: 20 (até 60
              dias); frequência de meses com atraso: 15. Pagamentos e recorrência são avaliados nos
              últimos 12 meses; dívidas em aberto entram de todos os períodos. É um indicador
              interno de acompanhamento.
            </p>
          </details>
        </CardContent>
      </Card>
    </div>
    <details class="group customer-detail-card rounded-xl border" @toggle="toggleHistory">
      <summary
        class="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden"
      >
        <ChartNoAxesCombined class="h-4 w-4 text-primary" />Pagamentos e próximos
        vencimentos<ChevronDown
          class="ml-auto h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180"
        />
      </summary>
      <div
        v-if="historyOpen"
        class="grid min-w-0 grid-cols-1 gap-4 border-t p-3 sm:p-4 lg:grid-cols-3"
      >
        <Card class="customer-detail-card min-w-0 lg:col-span-2">
          <CardHeader class="p-4 pb-2"
            ><CardTitle class="text-sm">Pagamentos ao longo do tempo</CardTitle
            ><CardDescription
              >Entradas e saídas pela data do pagamento · últimos seis meses.</CardDescription
            ></CardHeader
          >
          <CardContent class="p-4 pt-2">
            <div class="mb-3 flex gap-4 text-xs text-muted-foreground">
              <span
                ><span class="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500"></span
                >Recebido</span
              ><span
                ><span class="mr-1 inline-block h-2 w-2 rounded-full bg-amber-500"></span>Pago</span
              >
            </div>
            <div
              v-if="hasActual"
              class="h-52 min-w-0"
              role="img"
              aria-label="Valores recebidos e pagos nos últimos seis meses"
            >
              <LineChart :data="actual" :options="actualOptions" />
            </div>
            <p
              v-else
              class="flex h-52 items-center justify-center text-center text-sm text-muted-foreground"
            >
              Nenhum pagamento registrado neste período.
            </p>
            <details v-if="hasActual" class="mt-3 text-xs text-muted-foreground">
              <summary class="cursor-pointer">Ver valores do gráfico</summary>
              <ul class="mt-2 space-y-1">
                <li v-for="m in series" :key="m.mes">
                  {{ monthLabel(m.mes) }}: recebido {{ privateCurrency(m.recebido) }} · pago
                  {{ privateCurrency(m.pago) }}
                </li>
              </ul>
            </details>
          </CardContent>
        </Card>
        <Card class="customer-detail-card min-w-0">
          <CardHeader class="p-4 pb-2"
            ><CardTitle class="text-sm">Vencimentos em aberto</CardTitle
            ><CardDescription
              >Os mais antigos primeiro, incluindo atrasados.</CardDescription
            ></CardHeader
          >
          <CardContent class="p-4 pt-2">
            <ul v-if="financeiro?.proximosVencimentos?.length" class="divide-y">
              <li
                v-for="parcela in financeiro.proximosVencimentos"
                :key="parcela.id"
                class="space-y-1 py-3 first:pt-0"
              >
                <p class="truncate text-sm font-medium" :title="parcela.descricao">
                  {{ parcela.descricao }}
                </p>
                <div class="flex flex-wrap items-center justify-between gap-1 text-xs">
                  <span class="text-muted-foreground"
                    >{{ day(parcela.vencimento) }} ·
                    {{ parcela.tipo === 'RECEITA' ? 'Receber' : 'Pagar' }}</span
                  ><strong class="tabular-nums">{{ privateCurrency(parcela.valor) }}</strong>
                </div>
                <Badge
                  v-if="parcela.atrasada"
                  variant="outline"
                  class="border-red-500/30 text-red-600 dark:text-red-400"
                  >Em atraso</Badge
                >
              </li>
            </ul>
            <p v-else class="py-8 text-center text-sm text-muted-foreground">
              Nenhuma pendência financeira.
            </p>
          </CardContent>
        </Card>
      </div>
    </details>
  </section>
</template>

<style scoped>
.customer-financial-stat {
  --stat-accent: var(--primary);
  background: linear-gradient(135deg, hsl(var(--stat-accent) / 0.1), hsl(var(--card)) 80%);
  border-color: hsl(var(--stat-accent) / 0.18);
  box-shadow: none;
}
.customer-financial-stat--receber {
  --stat-accent: 160 84% 39%;
}
.customer-financial-stat--pagar {
  --stat-accent: 38 92% 50%;
}
.customer-financial-stat--atraso {
  --stat-accent: 0 84% 60%;
}
</style>
