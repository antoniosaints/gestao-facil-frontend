<script setup lang="ts">
import { computed } from 'vue'
import { CreditCard } from 'lucide-vue-next'
import { formatFinancialMonth } from '@/utils/financialDate'

const props = defineProps<{
  parcelas?: readonly {
    cartaoVinculo?: {
      fatura?: { referencia?: string; cartao?: { nome?: string; final?: string | null } | null } | null
    } | null
  }[]
}>()

const detalhes = computed(() => [...new Set((props.parcelas ?? []).flatMap(parcela => {
  const fatura = parcela.cartaoVinculo?.fatura
  if (!fatura) return []
  const final = fatura.cartao?.final?.replace(/\D/g, '').slice(-4)
  const cartao = `${fatura.cartao?.nome || 'Cartão de crédito'}${final ? ` •••• ${final}` : ''}`
  const competencia = fatura.referencia && /^\d{4}-(0[1-9]|1[0-2])(?:$|[-T])/.test(fatura.referencia)
    ? `Fatura ${formatFinancialMonth(fatura.referencia, 'numeric')}` : 'Fatura vinculada'
  return [`${cartao} · ${competencia}`]
}))])
const label = computed(() => `Vinculado a cartão de crédito: ${detalhes.value.join('; ')}`)
</script>

<template>
  <span v-if="detalhes.length" role="img" :aria-label="label" :title="label" class="inline-flex shrink-0 items-center align-middle text-primary" data-credit-card-indicator>
    <CreditCard class="size-4" aria-hidden="true" />
  </span>
</template>
