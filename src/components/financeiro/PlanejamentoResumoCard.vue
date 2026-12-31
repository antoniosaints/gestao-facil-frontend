<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { isFinancialPlanningActive } from '@/layouts/moduleAccess'
import { useUiStore } from '@/stores/ui/uiStore'
import { computed, onMounted, ref, watch } from 'vue'
import { PiggyBank, CreditCard, CalendarClock, ArrowUpRight } from 'lucide-vue-next'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  PlanejamentoFinanceiroRepository as repo,
  type Caixinha,
  type CartaoCredito,
} from '@/repositories/planejamento-financeiro-repository'
import { useViewRequest } from '@/composables/useViewRequest'
import { useSocketEvent } from '@/composables/useSocketEvent'

import { formatFinancialDate } from '@/utils/financialDate'
import { resolveFileUrl } from '@/utils/fileUrl'
import { faturaVigenteDoCartao, saldoDaFatura } from '@/pages/financeiro/planejamento/faturaPresentation'
const props = defineProps<{ tipo: 'caixinhas' | 'cartoes' }>()
const uiStore = useUiStore()
const visivel = computed(() => isFinancialPlanningActive(props.tipo, uiStore))
const caixinhas = ref<Caixinha[]>([]),
  cartoes = ref<CartaoCredito[]>([])
const { initialLoading, error, run } = useViewRequest()
const cartoesResumo = computed(() => cartoes.value.map(c => ({ ...c, faturaVigente: faturaVigenteDoCartao(c) })))
const total = computed(() =>
  props.tipo === 'caixinhas'
    ? caixinhas.value.reduce((n, c) => n + c.saldo, 0)
    : cartoesResumo.value.reduce((n, c) => n + (c.faturaVigente ? saldoDaFatura(c.faturaVigente) : 0), 0),
)
async function carregar() {
  if (!visivel.value) return
  await run(
    async (signal) => (props.tipo === 'caixinhas' ? repo.caixinhas(signal) : repo.cartoes(signal)),
    (data) => {
      if (props.tipo === 'caixinhas') caixinhas.value = (data as Caixinha[]).filter((c) => c.ativa)
      else cartoes.value = (data as CartaoCredito[]).filter((c) => c.ativo)
    },
  )
}
onMounted(carregar)
watch(visivel, (value) => {
  if (value) carregar()
})
useSocketEvent('financeiro:updated', carregar)
</script>
<template>
  <Card v-if="visivel" class="operation-surface h-full min-w-0 border-border/70 shadow-sm"
    ><CardHeader class="space-y-0 px-4 pb-2 pt-3 sm:px-6"
      ><div class="flex flex-wrap items-center justify-between gap-2">
        <CardTitle class="flex min-w-0 items-center gap-3 text-base"
          ><span
            class="grid size-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"
            ><component
              :is="tipo === 'caixinhas' ? PiggyBank : CreditCard"
              class="size-4"
              aria-hidden="true" /></span
          ><span class="min-w-0 break-words leading-5">{{
            tipo === 'caixinhas' ? 'Caixinhas' : 'Cartões de crédito'
          }}</span></CardTitle
        ><Button as-child variant="ghost" size="sm"
          ><RouterLink :to="`/financeiro/${tipo}`"
            >{{ tipo === 'caixinhas' ? 'Ver todas' : 'Ver todos' }}
            <ArrowUpRight class="size-4" /></RouterLink
        ></Button>
      </div> </CardHeader
    ><CardContent class="space-y-2 px-4 pb-3 sm:px-6"
      ><Skeleton v-if="initialLoading" class="h-16 w-full" />
      <div v-else-if="error" role="alert" class="space-y-2 text-sm text-destructive">
        <p>Não foi possível carregar este acompanhamento.</p>
        <Button variant="outline" size="sm" @click="carregar">Tentar novamente</Button>
      </div>
      <template v-else
        ><div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p class="text-xs text-muted-foreground">
            {{
              tipo === 'caixinhas'
                ? 'Reservado · fora do saldo do painel'
                : 'Total das faturas vigentes'
            }}
          </p>
          <p class="whitespace-nowrap text-lg font-semibold tabular-nums">
            {{ privateCurrency(total) }}
          </p>
        </div>
        <template v-if="tipo === 'caixinhas'"
          ><p v-if="!caixinhas.length" class="text-sm text-muted-foreground">
            Crie sua primeira caixinha para começar a guardar.
          </p>
          <RouterLink
            v-for="c in caixinhas.slice(0, 2)"
            :key="c.id"
            to="/financeiro/caixinhas"
            class="block space-y-1 rounded-md bg-muted/20 px-2 py-1.5 hover:bg-muted/40"
            ><div class="flex min-w-0 items-center gap-2">
              <img
                v-if="c.imagem"
                :src="resolveFileUrl(c.imagem)"
                alt=""
                class="size-8 shrink-0 rounded-full object-cover"
                loading="lazy"
              /><span class="min-w-0 flex-1 truncate text-sm font-medium">{{ c.nome }}</span
              ><span class="shrink-0 text-sm tabular-nums">{{ privateCurrency(c.saldo) }}</span>
            </div>
            <div v-if="c.metaValor" class="h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                class="h-full rounded-full bg-primary"
                :style="{
                  width: `${Math.min(100, (c.saldo / c.metaValor) * 100)}%`,
                  backgroundColor: c.cor,
                }"
              />
            </div>
            <p
              v-if="c.lembrete?.pendente"
              class="flex items-center gap-1 text-xs text-muted-foreground"
            >
              <CalendarClock class="size-3 shrink-0" />Depósito agendado:
              {{ privateCurrency(c.lembrete.valor) }}
            </p></RouterLink
          ></template
        ><template v-else
          ><p v-if="!cartoes.length" class="text-sm text-muted-foreground">
            Cadastre um cartão para acompanhar as faturas.
          </p>
          <RouterLink
            v-for="c in cartoesResumo.slice(0, 2)"
            :key="c.id"
            to="/financeiro/cartoes"
            class="flex items-center justify-between gap-2 rounded-md bg-muted/20 px-2 py-1.5 hover:bg-muted/40"
            ><span class="min-w-0 text-sm"
              ><span class="block truncate font-medium">{{ c.nome }}</span
              ><span class="text-xs text-muted-foreground">{{
                c.faturaVigente
                  ? `Vencimento: ${formatFinancialDate(c.faturaVigente.vencimento)}`
                  : 'Sem faturas em aberto'
              }}</span></span
            ><span class="whitespace-nowrap text-sm font-semibold tabular-nums">{{
              privateCurrency(c.faturaVigente ? saldoDaFatura(c.faturaVigente) : 0)
            }}</span></RouterLink
          ></template
        ></template
      ></CardContent
    ></Card
  >
</template>
