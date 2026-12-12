<script setup lang="ts">
import { includesSearchText } from '@/utils/searchText'

import { isFinancialPlanningActive } from '@/layouts/moduleAccess'
import { useUiStore } from '@/stores/ui/uiStore'
import { computed, ref, watch } from 'vue'
import { CreditCard, Link2, Unlink, Check, Search } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import ModalView from '@/components/formulario/ModalView.vue'
import {
  PlanejamentoFinanceiroRepository as repo,
  type CartaoCredito,
  type VinculoCartaoLancamento,
} from '@/repositories/planejamento-financeiro-repository'
import type { LancamentoFinanceiro } from '@/types/schemas'
import { formatCurrencyBR } from '@/utils/formatters'
import { formatFinancialDate } from '@/utils/financialDate'
import { useToast } from 'vue-toastification'

const props = defineProps<{
  lancamento: {
    id?: number | null
    tipo: 'RECEITA' | 'DESPESA'
    origemSistema?: LancamentoFinanceiro['origemSistema']
    parcelas?: LancamentoFinanceiro['parcelas']
  }
}>()
const emit = defineEmits<{ updated: [] }>()
const toast = useToast()
const uiStore = useUiStore()
const open = ref(false),
  loading = ref(false),
  busy = ref(false),
  error = ref(''),
  search = ref('')
const info = ref<VinculoCartaoLancamento | null>(null)
const cartoes = ref<CartaoCredito[]>([])
const cartaoId = ref<number | null>(null)
const mostrar = computed(
  () =>
    isFinancialPlanningActive('cartoes', uiStore) &&
    props.lancamento.id &&
    props.lancamento.tipo === 'DESPESA' &&
    !['EMPRESTIMO', 'CAIXINHA', 'CARTAO'].includes(props.lancamento.origemSistema ?? ''),
)
const atual = computed(
  () => props.lancamento.parcelas?.find((p) => p.cartaoVinculo)?.cartaoVinculo?.fatura.cartao,
)
const filtrados = computed(() =>
  cartoes.value.filter(
    (c) =>
      c.ativo &&
      includesSearchText(`${c.nome} ${c.bandeira ?? ''} ${c.final ?? ''}`, search.value),
  ),
)
watch(mostrar, (value) => {
  if (!value) open.value = false
})
let request = 0
async function carregar() {
  const token = ++request
  loading.value = true
  error.value = ''
  try {
    const [vinculo, lista] = await Promise.all([repo.vinculo(props.lancamento.id!), repo.cartoes()])
    if (token !== request || !open.value) return
    info.value = vinculo
    cartoes.value = lista
  } catch (e: any) {
    if (token === request)
      error.value =
        e.response?.data?.message ?? 'Não foi possível carregar os cartões. Tente novamente.'
  } finally {
    if (token === request) loading.value = false
  }
}
watch(open, (value) => {
  if (value) {
    search.value = ''
    cartaoId.value = null
    info.value = null
    carregar()
  } else request++
})
async function salvar(desvincular = false) {
  if (
    busy.value ||
    !info.value ||
    (desvincular ? !info.value.podeDesvincular : !info.value.podeVincular || !cartaoId.value)
  )
    return
  busy.value = true
  error.value = ''
  try {
    if (desvincular) await repo.desvincular(info.value.id)
    else await repo.vincular(info.value.id, cartaoId.value!)
    toast.success(
      desvincular ? 'Despesa desvinculada do cartão.' : 'Despesa vinculada às faturas do cartão.',
    )
    emit('updated')
    open.value = false
  } catch (e: any) {
    error.value = e.response?.data?.message ?? 'Não foi possível atualizar o vínculo.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <template v-if="mostrar">
    <Button
      type="button"
      variant="outline"
      size="sm"
      class="h-8 max-w-full gap-1.5 px-2"
      :title="atual ? `Gerenciar vínculo com ${atual.nome}` : 'Vincular despesa a uma fatura'"
      @click="open = true"
    >
      <CreditCard class="size-4 shrink-0" aria-hidden="true" /><span class="max-w-32 truncate">{{
        atual?.nome ?? 'Vincular cartão'
      }}</span>
    </Button>
    <ModalView
      :open="open"
      @update:open="
        (v) => {
          if (!busy) open = v
        }
      "
      title="Cartão de crédito"
      description="Vincule a despesa a uma fatura ou gerencie o vínculo atual."
      size="lg"
      mobile-variant="dialog"
      body-class="min-h-0 space-y-4 overflow-y-auto px-4 py-4 sm:px-6"
    >
      <p
        v-if="error"
        role="alert"
        class="rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive"
      >
        {{ error }}
      </p>
      <Skeleton v-if="loading" class="h-32 w-full" />
      <template v-else-if="info">
        <div class="rounded-xl border bg-muted/20 p-3">
          <p class="break-words text-sm font-semibold">{{ info.descricao }}</p>
          <div class="mt-1 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
            <span
              >{{
                info.numeroParcelas === 1 ? 'Compra única' : `${info.numeroParcelas} parcelas`
              }}
              · {{ formatFinancialDate(info.dataLancamento) }}</span
            ><span class="whitespace-nowrap font-semibold text-foreground">{{
              formatCurrencyBR(info.valorTotal)
            }}</span>
          </div>
        </div>
        <template v-if="info.cartao">
          <div class="flex min-w-0 items-center gap-3 rounded-xl border p-3">
            <span class="rounded-xl bg-primary/10 p-2 text-primary"
              ><CreditCard class="size-5" aria-hidden="true"
            /></span>
            <div class="min-w-0">
              <p class="break-words text-sm font-semibold">{{ info.cartao.nome }}</p>
              <p class="text-xs text-muted-foreground">
                {{ info.cartao.final ? `Final ${info.cartao.final} · ` : '' }}Despesa vinculada
              </p>
            </div>
          </div>
          <ul class="divide-y rounded-xl border px-3">
            <li
              v-for="f in info.faturas"
              :key="f.id"
              class="flex flex-wrap justify-between gap-2 py-2 text-xs"
            >
              <span>Vencimento {{ formatFinancialDate(f.vencimento) }}</span
              ><span
                :class="f.paga ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
                >{{ f.paga ? 'Fatura paga' : 'Fatura aberta' }}</span
              >
            </li>
          </ul>
          <p class="text-xs leading-relaxed text-muted-foreground">
            {{
              info.podeDesvincular
                ? 'Desvincular mantém a conta financeira e restaura os vencimentos anteriores. Nenhuma movimentação de dinheiro será criada.'
                : 'Itens efetivados ou de faturas pagas não podem ser desvinculados.'
            }}
          </p>
        </template>
        <template v-else-if="info.podeVincular">
          <label for="buscar-cartao-vinculo" class="block text-sm font-medium"
            >Escolha o cartão</label
          >
          <div class="relative">
            <Search
              class="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground"
              aria-hidden="true"
            /><Input
              id="buscar-cartao-vinculo"
              v-model="search"
              placeholder="Buscar por nome, banco ou final"
              class="pl-9"
              :disabled="busy"
            />
          </div>
          <div class="space-y-2" role="group" aria-label="Cartões disponíveis">
            <button
              v-for="c in filtrados"
              :key="c.id"
              type="button"
              :aria-pressed="cartaoId === c.id"
              :disabled="busy"
              class="flex w-full min-w-0 items-start gap-3 rounded-xl border p-3 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              :class="cartaoId === c.id ? 'border-primary bg-primary/5' : 'border-border'"
              @click="cartaoId = c.id"
            >
              <CreditCard class="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" /><span
                class="min-w-0 flex-1"
                ><span class="block break-words text-sm font-semibold">{{ c.nome }}</span
                ><span class="mt-0.5 block text-xs text-muted-foreground">{{
                  [c.bandeira, c.final ? `Final ${c.final}` : ''].filter(Boolean).join(' · ')
                }}</span
                ><span class="mt-1 block text-xs text-muted-foreground"
                  >Fecha dia {{ c.diaFechamento }} · Vence dia {{ c.diaVencimento }}</span
                ></span
              ><Check
                v-if="cartaoId === c.id"
                class="size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
            </button>
            <p
              v-if="!filtrados.length"
              class="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground"
            >
              {{
                cartoes.some((c) => c.ativo)
                  ? 'Nenhum cartão encontrado.'
                  : 'Cadastre um cartão ativo no menu Financeiro → Cartões.'
              }}
            </p>
          </div>
          <p class="text-xs leading-relaxed text-muted-foreground">
            A data da compra e o fechamento definem a fatura. Compras parceladas são distribuídas
            nos meses seguintes. O pagamento será feito pela fatura.
          </p>
        </template>
        <p v-else class="rounded-lg bg-muted/30 p-3 text-sm text-muted-foreground">
          {{ info.motivo }}
        </p>
      </template>
      <Button v-else-if="error" variant="outline" @click="carregar">Tentar novamente</Button>
      <template #footer>
        <div class="flex justify-end gap-2">
          <Button type="button" variant="outline" :disabled="busy" @click="open = false"
            >Fechar</Button
          ><Button
            v-if="info?.cartao && info.podeDesvincular"
            type="button"
            variant="outline"
            :disabled="busy || loading"
            @click="salvar(true)"
            ><Unlink class="size-4" aria-hidden="true" />{{
              busy ? 'Desvinculando…' : 'Desvincular'
            }}</Button
          ><Button
            v-else-if="info?.podeVincular"
            type="button"
            :disabled="busy || loading || !cartaoId"
            @click="salvar()"
            ><Link2 class="size-4" aria-hidden="true" />{{
              busy ? 'Vinculando…' : 'Vincular à fatura'
            }}</Button
          >
        </div>
      </template>
    </ModalView>
  </template>
</template>
