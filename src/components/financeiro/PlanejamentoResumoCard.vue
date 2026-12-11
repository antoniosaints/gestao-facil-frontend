<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { PiggyBank, CreditCard, CalendarClock, ArrowUpRight } from 'lucide-vue-next'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  PlanejamentoFinanceiroRepository as repo,
  type Caixinha,
  type CartaoCredito,
} from '@/repositories/planejamento-financeiro-repository'
import { useViewRequest } from '@/composables/useViewRequest'
import { useSocketEvent } from '@/composables/useSocketEvent'
import { formatCurrencyBR } from '@/utils/formatters'
import { formatFinancialDate } from '@/utils/financialDate'
import { resolveFileUrl } from '@/utils/fileUrl'
const props = defineProps<{ tipo: 'caixinhas' | 'cartoes' }>()
const caixinhas = ref<Caixinha[]>([]),
  cartoes = ref<CartaoCredito[]>([])
const { initialLoading, error, run } = useViewRequest()
const total = computed(() =>
  props.tipo === 'caixinhas'
    ? caixinhas.value.reduce((n, c) => n + c.saldo, 0)
    : cartoes.value.reduce((n, c) => n + c.utilizado, 0),
)
const faturas = computed(() =>
  cartoes.value
    .flatMap((c) => c.faturas.map((f) => ({ ...f, nome: c.nome })))
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento))
    .slice(0, 3),
)
async function carregar() {
  await run(
    async (signal) => (props.tipo === 'caixinhas' ? repo.caixinhas(signal) : repo.cartoes(signal)),
    (data) => {
      if (props.tipo === 'caixinhas') caixinhas.value = (data as Caixinha[]).filter((c) => c.ativa)
      else cartoes.value = (data as CartaoCredito[]).filter((c) => c.ativo)
    },
  )
}
onMounted(carregar)
useSocketEvent('financeiro:updated', carregar)
</script>
<template>
  <Card class="operation-surface h-full min-w-0 border-border/70 shadow-sm"
    ><CardHeader class="space-y-2 p-4"
      ><div class="flex flex-wrap items-start justify-between gap-2">
        <CardTitle class="flex items-center gap-2 text-lg"
          ><component
            :is="tipo === 'caixinhas' ? PiggyBank : CreditCard"
            class="size-5 shrink-0 text-primary"
          />{{ tipo === 'caixinhas' ? 'Caixinhas' : 'Cartões de crédito' }}</CardTitle
        ><Button as-child variant="ghost" size="sm"
          ><RouterLink :to="`/financeiro/${tipo}`"
            >Ver todas <ArrowUpRight class="size-4" /></RouterLink
        ></Button>
      </div>
      <CardDescription>{{
        tipo === 'caixinhas'
          ? 'Dinheiro guardado e metas em andamento.'
          : 'Faturas em aberto e próximos vencimentos.'
      }}</CardDescription></CardHeader
    ><CardContent class="space-y-3 px-4 pb-4"
      ><Skeleton v-if="initialLoading" class="h-24 w-full" />
      <div v-else-if="error" role="alert" class="space-y-2 text-sm text-destructive">
        <p>Não foi possível carregar este acompanhamento.</p>
        <Button variant="outline" size="sm" @click="carregar">Tentar novamente</Button>
      </div>
      <template v-else
        ><div>
          <p class="text-xs text-muted-foreground">
            {{ tipo === 'caixinhas' ? 'Total guardado' : 'Total em faturas abertas' }}
          </p>
          <p class="whitespace-nowrap text-xl font-semibold tabular-nums sm:text-2xl">
            {{ formatCurrencyBR(total) }}
          </p>
        </div>
        <template v-if="tipo === 'caixinhas'"
          ><p v-if="!caixinhas.length" class="text-sm text-muted-foreground">
            Crie sua primeira caixinha para começar a guardar.
          </p>
          <RouterLink
            v-for="c in caixinhas.slice(0, 3)"
            :key="c.id"
            to="/financeiro/caixinhas"
            class="block space-y-2 rounded-lg border p-3 hover:bg-muted/40"
            ><div class="flex min-w-0 items-center gap-2">
              <img
                v-if="c.imagem"
                :src="resolveFileUrl(c.imagem)"
                alt=""
                class="size-8 shrink-0 rounded-full object-cover"
                loading="lazy"
              /><span class="min-w-0 flex-1 truncate text-sm font-medium">{{ c.nome }}</span
              ><span class="shrink-0 text-sm tabular-nums">{{ formatCurrencyBR(c.saldo) }}</span>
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
              {{ formatCurrencyBR(c.lembrete.valor) }}
            </p></RouterLink
          ></template
        ><template v-else
          ><p v-if="!cartoes.length" class="text-sm text-muted-foreground">
            Cadastre um cartão para acompanhar as faturas.
          </p>
          <p v-else-if="!faturas.length" class="text-sm text-muted-foreground">
            Nenhuma fatura em aberto.
          </p>
          <RouterLink
            v-for="f in faturas"
            :key="f.id"
            to="/financeiro/cartoes"
            class="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 hover:bg-muted/40"
            ><span class="min-w-0 text-sm"
              ><span class="block font-medium">{{ f.nome }}</span
              ><span class="text-xs text-muted-foreground"
                >Vence {{ formatFinancialDate(f.vencimento)
                }}{{ f.lembrar ? ' · Lembrete de pagamento' : '' }}</span
              ></span
            ><span class="whitespace-nowrap text-sm font-semibold tabular-nums">{{
              formatCurrencyBR(f.valor)
            }}</span></RouterLink
          ></template
        ></template
      ></CardContent
    ></Card
  >
</template>
