<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgeCheck,
  CircleDollarSign,
  ChartNoAxesCombined,
  Hash,
  Pencil,
  Wallet,
} from 'lucide-vue-next'
import type { ContaFinanceiraDetalhesResponse } from '@/types/schemas'

defineProps<{
  conta: ContaFinanceiraDetalhesResponse['conta']
  resumo: ContaFinanceiraDetalhesResponse['resumo'] | null
  podeEditar: boolean
  suporteAtivo: boolean
}>()
defineEmits<{ editar: []; calculos: [] }>()
</script>

<template>
  <aside
    class="grid min-w-0 content-start gap-4 md:grid-cols-2 2xl:grid-cols-1"
    aria-label="Informações da conta financeira"
  >
    <Card class="account-detail-card min-w-0">
      <CardHeader class="flex flex-row items-center justify-between gap-2 space-y-0 p-4 pb-2">
        <CardTitle class="text-base">Dados da conta</CardTitle>
        <Button
          v-if="podeEditar"
          type="button"
          variant="ghost"
          size="icon"
          class="size-8 shrink-0"
          aria-label="Editar dados da conta"
          @click="$emit('editar')"
          ><Pencil class="size-4"
        /></Button>
      </CardHeader>
      <CardContent class="space-y-4 p-4 pt-0">
        <dl class="space-y-3.5">
          <div class="flex items-start gap-3">
            <Wallet class="mt-0.5 size-[1.125rem] shrink-0 text-muted-foreground" />
            <div class="min-w-0">
              <dt class="text-xs text-muted-foreground">Nome da conta</dt>
              <dd class="mt-0.5 break-words text-sm font-medium">{{ conta.nome }}</dd>
            </div>
          </div>
          <div class="flex items-start gap-3">
            <Hash class="mt-0.5 size-[1.125rem] shrink-0 text-muted-foreground" />
            <div class="min-w-0">
              <dt class="text-xs text-muted-foreground">Identificação</dt>
              <dd class="mt-0.5 break-words text-sm font-medium">
                {{ conta.Uid || `Conta #${conta.id}` }}
              </dd>
            </div>
          </div>
          <div class="flex items-start gap-3">
            <CircleDollarSign class="mt-0.5 size-[1.125rem] shrink-0 text-muted-foreground" />
            <div class="min-w-0">
              <dt class="text-xs text-muted-foreground">Saldo inicial</dt>
              <dd class="mt-0.5 break-words text-sm font-medium tabular-nums">
                {{ privateCurrency(Number(conta.saldoInicial)) }}
              </dd>
            </div>
          </div>
        </dl>
        <div class="space-y-2.5 border-t pt-4 text-xs">
          <p class="flex items-center gap-2 font-medium">
            <BadgeCheck class="size-4 text-muted-foreground" />Cálculos gerais
          </p>
          <Badge
            variant="outline"
            class="max-w-full whitespace-normal"
            :class="
              conta.ignorarNosCalculos
                ? 'text-muted-foreground'
                : 'border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400'
            "
            >{{
              conta.ignorarNosCalculos ? 'Fora dos cálculos gerais' : 'Incluída nos cálculos gerais'
            }}</Badge
          >
          <p class="leading-relaxed text-muted-foreground">
            {{
              conta.ignorarNosCalculos
                ? 'O saldo e as movimentações continuam disponíveis nesta visão individual.'
                : 'O saldo desta conta participa dos totais gerais do financeiro.'
            }}
          </p>
          <Button
            v-if="suporteAtivo"
            type="button"
            size="sm"
            variant="outline"
            @click="$emit('calculos')"
            >Alterar participação</Button
          >
        </div>
      </CardContent>
    </Card>
    <Card v-if="resumo" class="account-detail-card min-w-0">
      <CardHeader class="p-4 pb-2"
        ><CardTitle class="flex items-center gap-2 text-sm"
          ><ChartNoAxesCombined class="size-4 shrink-0" />Pendências do período</CardTitle
        ></CardHeader
      >
      <CardContent class="p-4 pt-0">
        <dl class="divide-y">
          <div class="flex items-start gap-3 py-4">
            <span class="rounded-lg bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400"
              ><ArrowDownLeft class="size-4"
            /></span>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap justify-between gap-x-2 gap-y-1 text-sm">
                <dt class="font-medium">A receber</dt>
                <dd class="font-semibold tabular-nums">{{ privateCurrency(resumo.pendenteReceber) }}</dd>
              </div>
              <p class="mt-1 text-xs text-muted-foreground">
                Em atraso: {{ privateCurrency(resumo.atrasadoReceber) }}
              </p>
            </div>
          </div>
          <div class="flex items-start gap-3 py-4">
            <span class="rounded-lg bg-amber-500/10 p-2 text-amber-600 dark:text-amber-400"
              ><ArrowUpRight class="size-4"
            /></span>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap justify-between gap-x-2 gap-y-1 text-sm">
                <dt class="font-medium">A pagar</dt>
                <dd class="font-semibold tabular-nums">{{ privateCurrency(resumo.pendentePagar) }}</dd>
              </div>
              <p class="mt-1 text-xs text-muted-foreground">
                Em atraso: {{ privateCurrency(resumo.atrasadoPagar) }}
              </p>
            </div>
          </div>
        </dl>
        <p class="border-t pt-3 text-xs leading-relaxed text-muted-foreground">
          Valores de parcelas em aberto para os filtros atuais.
        </p>
      </CardContent>
    </Card>
  </aside>
</template>
