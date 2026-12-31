<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { provide, ref, watch } from 'vue'
import { allocateModalLayer, modalLayerKey } from '@/components/formulario/modal-layer'
import type { AvisoLimiteCartao } from '@/composables/useConfirmacaoLimiteCartao'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

import { formatFinancialDate, formatFinancialMonth } from '@/utils/financialDate'
const props = defineProps<{ aviso: AvisoLimiteCartao | null }>()
const layer = ref(0)
provide(modalLayerKey, layer)
watch(
  () => props.aviso,
  (value) => {
    if (value) layer.value = allocateModalLayer()
  },
  { immediate: true },
)
const emit = defineEmits<{ decisao: [continuar: boolean] }>()
</script>
<template>
  <AlertDialog
    :open="Boolean(aviso)"
    @update:open="
      (value) => {
        if (!value) emit('decisao', false)
      }
    "
  >
    <AlertDialogContent v-if="aviso">
      <AlertDialogHeader>
        <AlertDialogTitle>Limite do cartão excedido</AlertDialogTitle>
        <AlertDialogDescription>
          Esta despesa ultrapassa o limite disponível de {{ aviso.cartaoNome }}. Revise os valores
          antes de continuar.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <dl class="grid grid-cols-2 gap-4 rounded-lg border bg-muted/20 p-4 text-sm">
        <div>
          <dt class="text-muted-foreground">Limite do cartão</dt>
          <dd class="mt-1 font-semibold tabular-nums">{{ privateCurrency(aviso.limite) }}</dd>
        </div>
        <div>
          <dt class="text-muted-foreground">Disponível agora</dt>
          <dd class="mt-1 font-semibold tabular-nums">{{ privateCurrency(aviso.disponivel) }}</dd>
        </div>
        <div>
          <dt class="text-muted-foreground">Despesa a vincular</dt>
          <dd class="mt-1 font-semibold tabular-nums">
            {{ privateCurrency(aviso.valorDespesa) }}
          </dd>
        </div>
        <div>
          <dt class="text-muted-foreground">Acima do limite após lançar</dt>
          <dd class="mt-1 font-semibold tabular-nums text-destructive dark:text-red-300">
            {{ privateCurrency(aviso.excedente) }}
          </dd>
        </div>
      </dl>
      <div v-if="aviso.totalFaturasPendentes" class="space-y-2 text-sm">
        <p class="font-medium">
          {{ aviso.totalFaturasPendentes }} fatura(s) pendente(s) ·
          {{ privateCurrency(aviso.utilizado) }} a pagar
        </p>
        <p v-if="aviso.faturasAtrasadas" class="text-destructive dark:text-red-300">
          {{ aviso.faturasAtrasadas }} fatura(s) com vencimento em atraso.
        </p>
        <ul class="divide-y rounded-lg border px-3">
          <li
            v-for="fatura in aviso.faturasPendentes"
            :key="fatura.id"
            class="flex flex-wrap items-center justify-between gap-2 py-2"
          >
            <span
              >{{ formatFinancialMonth(fatura.referencia)
              }}<small class="block text-muted-foreground"
                >Vence em {{ formatFinancialDate(fatura.vencimento) }}</small
              ></span
            >
            <span class="font-medium tabular-nums">{{
              privateCurrency(fatura.saldoDevedor)
            }}</span>
          </li>
        </ul>
        <p
          v-if="aviso.totalFaturasPendentes > aviso.faturasPendentes.length"
          class="text-xs text-muted-foreground"
        >
          Exibindo as próximas {{ aviso.faturasPendentes.length }} faturas pendentes.
        </p>
      </div>
      <p v-else class="text-sm text-muted-foreground">
        Não há faturas pendentes. Confira o limite cadastrado para o cartão.
      </p>
      <p class="rounded-lg border p-3 text-sm">
        Ao continuar, a despesa será registrada acima do limite. Será necessário ajustar o limite ou
        regularizar as faturas pendentes.
      </p>
      <AlertDialogFooter>
        <AlertDialogCancel @click="emit('decisao', false)">Voltar e ajustar</AlertDialogCancel>
        <Button type="button" @click="emit('decisao', true)">Lançar mesmo assim</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
