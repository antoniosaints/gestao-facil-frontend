<script setup lang="ts">
import { maskMonetaryText, formatPrivateCurrency as formatCurrencyBR } from '@/utils/monetaryVisibility'

import { computed } from 'vue'
import { Landmark } from 'lucide-vue-next'
import EntityLink from '@/components/navigation/EntityLink.vue'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'

import { formatFinancialDate } from '@/utils/financialDate'
import type { ComposicaoSaldoAtual } from '@/types/dashboardFinanceiro'
import { participacaoContas } from './financialInsights'

const props = defineProps<{ data: ComposicaoSaldoAtual }>()
const view = computed(() => participacaoContas(props.data))
const money = (centavos: number) => formatCurrencyBR(centavos / 100)
const percent = (value: number | null) => value == null ? '—' : `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
</script>

<template>
  <Card class="operation-surface h-full min-w-0 border-border/70 bg-card shadow-sm">
    <CardHeader class="pb-3 pr-14"><CardTitle class="flex items-center gap-2 text-lg"><Landmark class="size-5 text-sky-600" />Participação por conta</CardTitle><CardDescription>Composição do Saldo financeiro · até {{ formatFinancialDate(data.referencia) }}</CardDescription></CardHeader>
    <CardContent class="space-y-3">
      <div class="flex flex-wrap items-baseline justify-between gap-2"><p class="text-xs text-muted-foreground">Saldo atual · histórico completo</p><p class="text-xl font-semibold tabular-nums" :class="data.saldoAtualCentavos < 0 ? 'text-rose-600 dark:text-rose-400' : ''" data-account-total>{{ maskMonetaryText(money(data.saldoAtualCentavos)) }}</p></div>
      <p class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>Positivos <span class="font-medium text-primary">{{ maskMonetaryText(money(view.positivos)) }}</span></span><span>Negativos <span class="font-medium text-rose-600 dark:text-rose-400">{{ maskMonetaryText(money(view.negativos)) }}</span></span></p>
      <p v-if="!view.reconciliado" role="alert" class="text-sm text-destructive">A soma por conta difere do saldo financeiro. Participações indisponíveis até a conciliação.</p>
      <p v-else-if="!view.absoluto" class="text-xs text-muted-foreground">Todos os saldos estão zerados; não há base para calcular percentuais.</p>
      <p v-else-if="!data.saldoAtualCentavos" class="text-xs text-muted-foreground">O saldo líquido é zero por compensação entre valores positivos e negativos.</p>
      <p v-if="!view.contas.length" class="py-2 text-sm text-muted-foreground">Nenhuma conta ou movimentação incluída no saldo atual.</p>
      <div class="max-h-52 space-y-3 overflow-y-auto py-1 pr-1">
        <div v-for="conta in view.contas" :key="`${conta.tipo}-${conta.id}`" class="space-y-1.5" data-account-share>
          <div class="flex items-start justify-between gap-3 text-sm">
            <div class="min-w-0"><EntityLink v-if="conta.id != null" kind="conta" :record-id="conta.id" :label="conta.nome" class="font-medium" /><span v-else class="font-medium">{{ conta.nome }}</span><p v-if="conta.tipo === 'SEM_CONTA'" class="text-xs text-muted-foreground">Movimentações sem conta efetiva identificada</p></div>
            <div class="shrink-0 text-right tabular-nums"><p class="font-semibold" :class="conta.saldoAtualCentavos < 0 ? 'text-rose-600 dark:text-rose-400' : ''">{{ maskMonetaryText(money(conta.saldoAtualCentavos)) }}</p><p class="text-xs text-muted-foreground">{{ percent(conta.percentual) }} do valor absoluto</p></div>
          </div>
          <div class="relative h-2 rounded-sm bg-muted/60" aria-hidden="true"><div class="absolute inset-y-0 left-1/2 w-px bg-foreground/40" /><div class="absolute inset-y-0 rounded-sm" :class="conta.saldoAtualCentavos < 0 ? 'bg-rose-500' : 'bg-primary'" :style="{ width: `${conta.largura}%`, left: conta.saldoAtualCentavos < 0 ? `${50 - conta.largura}%` : '50%' }" /></div>
        </div>
      </div>
      <div class="space-y-1 border-t border-border/60 pt-3 text-xs leading-relaxed text-muted-foreground">
        <p v-if="view.reconciliado">Total conciliado com o Saldo financeiro: <span class="font-medium text-foreground">{{ maskMonetaryText(money(view.soma)) }}</span>.</p>
        <p>Percentuais sobre a soma absoluta ({{ maskMonetaryText(money(view.absoluto)) }}). Zero ao centro, negativos à esquerda. Histórico com as mesmas exclusões do Saldo financeiro, independente do período.</p>
      </div>
    </CardContent>
  </Card>
</template>
