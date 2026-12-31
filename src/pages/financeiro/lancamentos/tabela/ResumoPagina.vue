<script setup lang="ts">
import { computed } from 'vue'
import { AppTooltip } from '@/components/ui/tooltip'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { getValorExibidoLancamento } from './valorExibido'
import type { LancamentoFinanceiro } from '@/types/schemas'
import type { ParcelaListing } from '../parcelas/columns'
import { formatPrivateCurrency as formatCurrencyBR } from '@/utils/monetaryVisibility'

const props = defineProps<{
  rows: (LancamentoFinanceiro | ParcelaListing)[]
  loading?: boolean
  error?: string
  porParcelas?: boolean
}>()
const store = useLancamentosStore()
const summary = computed(() => {
  let receitas = 0,
    despesas = 0
  for (const row of props.rows) {
    const cents = Math.round(
      (props.porParcelas && 'valor' in row
        ? Number(row.valor)
        : getValorExibidoLancamento(
            (row as LancamentoFinanceiro).parcelas,
            store.exibirValorParcelasAtuais,
          )) * 100,
    )
    if (row.tipo === 'RECEITA') receitas += cents
    if (row.tipo === 'DESPESA') despesas += cents
  }
  return { receitas: receitas / 100, despesas: despesas / 100, saldo: (receitas - despesas) / 100 }
})
const display = (value: number) => (props.loading || props.error ? '—' : formatCurrencyBR(value))
</script>

<template>
  <AppTooltip text="Soma dos valores exibidos nesta página">
    <div
      class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-lg border bg-card px-3 py-2 text-xs md:justify-end"
      aria-label="Resumo dos valores exibidos nesta página"
      :aria-busy="loading"
      tabindex="0"
    >
      <span class="text-muted-foreground">Nesta página</span>
      <span class="whitespace-nowrap"
        >Receitas:
        <strong class="tabular-nums text-emerald-700 dark:text-emerald-400">{{
          display(summary.receitas)
        }}</strong></span
      >
      <span class="whitespace-nowrap"
        >Despesas:
        <strong class="tabular-nums text-red-700 dark:text-red-400">{{
          display(summary.despesas)
        }}</strong></span
      >
      <span class="whitespace-nowrap"
        >Saldo:
        <strong
          class="tabular-nums"
          :class="summary.saldo < 0 ? 'text-red-700 dark:text-red-400' : 'text-primary'"
          >{{ display(summary.saldo) }}</strong
        ></span
      >
    </div>
  </AppTooltip>
</template>
