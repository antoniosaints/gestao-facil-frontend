<script setup lang="ts">
import { vTableTextTooltips } from '@/directives/tableTextTooltips'
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { AppTooltip } from '@/components/ui/tooltip'
import FilterCount from '@/components/formulario/FilterCount.vue'

import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'
import { computed, ref, watch } from 'vue'
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  History,
  Link2,
  ReceiptText,
  Repeat2,
  Search,
  Unlink,
} from 'lucide-vue-next'
import ModalView from '@/components/formulario/ModalView.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type {
  CartaoCredito,
  FaturaCartao,
  FaturaDetalhe,
  Pagina,
} from '@/repositories/planejamento-financeiro-repository'
import { formatParcelaLabel } from '@/utils/formatters'
import { formatFinancialDate, formatFinancialMonth } from '@/utils/financialDate'
import { includesSearchText } from '@/utils/searchText'
import { readableForeground } from '@/utils/themeCustomization'
import { csvDaFatura, estadoDaFatura, saldoDaFatura } from '../faturaPresentation'
const open = defineModel<boolean>('open', { default: false })
const props = defineProps<{
  detail: FaturaDetalhe | null
  cartao: CartaoCredito | null
  faturaId: number | null
  loading: boolean
  error: string
  busy: boolean
  invoices: Pagina<FaturaCartao>
  invoicesLoading: boolean
  invoicesError: string
}>()
const emit = defineEmits<{
  select: [id: number]
  page: [page: number]
  retry: []
  pay: [invoice: FaturaDetalhe]
  settle: []
  unlink: [lancamentoId: number]
  link: []
}>()
const aba = ref('lancamentos'),
  busca = ref(''),
  situacao = ref('TODOS')
watch(open, (value) => {
  if (value) {
    aba.value = 'lancamentos'
    busca.value = ''
    situacao.value = 'TODOS'
  }
})
watch(
  () => props.faturaId,
  () => {
    busca.value = ''
    situacao.value = 'TODOS'
  },
)
const card = computed(() => props.detail?.cartao ?? props.cartao)
const estiloDoCartao = computed(() => {
  const cor = card.value?.cor
  const backgroundColor = cor && /^#[0-9a-f]{6}$/i.test(cor) ? cor : '#2563EB'
  return { backgroundColor, color: readableForeground(backgroundColor) }
})
const meses = computed(() => {
  const rows = [...props.invoices.items]
  if (props.detail && !rows.some((f) => f.id === props.detail!.id)) rows.push(props.detail)
  return rows.sort((a, b) => a.referencia.localeCompare(b.referencia) || a.id - b.id)
})
const parcelas = computed(() =>
  (props.detail?.parcelas ?? []).filter(
    (p) =>
      includesSearchText(`${p.descricao} ${p.categoria ?? ''}`, busca.value) &&
      (situacao.value === 'TODOS' || (situacao.value === 'PAGAS' ? p.pago : !p.pago)),
  ),
)
const subtotal = computed(
  () => parcelas.value.reduce((sum, p) => sum + Math.round(p.valor * 100), 0) / 100,
)
const parcelamentos = computed(() => {
  const grupos = new Map<
    number,
    {
      id: number
      descricao: string
      total: number
      pagas: number
      numeros: number[]
      valor: number
    }
  >()
  for (const p of props.detail?.parcelas ?? []) {
    if ((p.totalParcelas ?? 1) <= 1) continue
    const grupo = grupos.get(p.lancamentoId) ?? {
      id: p.lancamentoId,
      descricao: p.descricao,
      total: p.totalParcelas!,
      pagas: p.parcelasPagas ?? 0,
      numeros: [],
      valor: 0,
    }
    grupo.numeros.push(p.numero)
    grupo.valor += Math.round(p.valor * 100)
    grupos.set(p.lancamentoId, grupo)
  }
  return [...grupos.values()]
})
const uso = computed(() =>
  card.value?.limite
    ? Math.min(100, Math.max(0, ((card.value.utilizado ?? 0) / card.value.limite) * 100))
    : 0,
)
const estado = (f: FaturaCartao) => estadoDaFatura(f, card.value?.diaFechamento)
const badge = (f: FaturaCartao) =>
  f.paga
    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    : estado(f) === 'Vencida'
      ? 'bg-destructive/10 text-destructive'
      : 'bg-primary/10 text-primary dark:text-blue-300'
function exportar() {
  if (!props.detail) return
  const url = URL.createObjectURL(
    new Blob([csvDaFatura(parcelas.value)], { type: 'text/csv;charset=utf-8' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = `fatura-${props.detail.referencia}.csv`
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

const filterFeedback = provideFilterFeedback({ filters: () => ({ situacao: situacao.value }), search: busca, clear: () => { situacao.value = 'TODOS' } })
</script>
<template>
  <ModalView
    :open="open"
    @update:open="
      (value) => {
        if (!busy) open = value
      }
    "
    title="Controle de faturas"
    :icon="ReceiptText"
    :description="
      detail
        ? `Fatura ${formatFinancialMonth(detail.referencia)} · ${detail.cartao.nome}`
        : cartao?.nome || 'Compras e parcelas do cartão.'
    "
    size="5xl"
    mobile-variant="dialog"
    content-class="operations-dialog"
    header-class="border-b px-4 py-4 text-left sm:px-6"
    body-class="min-h-0 space-y-5 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5"
  >
    <div class="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
      <section
        v-if="card"
        class="flex min-w-0 flex-col justify-between gap-3 rounded-xl p-4"
        :style="estiloDoCartao"
        aria-label="Resumo do cartão"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="break-words font-medium">{{ card.nome }}</p>
            <p class="mt-1 text-xs">{{ card.bandeira || 'Cartão de crédito' }}</p>
          </div>
          <CreditCard class="size-6 shrink-0" aria-hidden="true" />
        </div>
        <p
          class="text-base tracking-[0.18em]"
          :aria-label="card.final ? `Final ${card.final}` : 'Número não informado'"
        >
          •••• •••• •••• {{ card.final || '••••' }}
        </p>
        <div>
          <div class="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p class="text-xs">Limite disponível</p>
              <p class="mt-1 text-xl font-semibold tabular-nums">
                {{ card.limite ? privateCurrency(card.disponivel ?? 0) : 'Não informado' }}
              </p>
            </div>
            <div v-if="card.limite" class="text-right text-xs">
              <p>Limite total</p>
              <p class="mt-1 font-medium tabular-nums">{{ privateCurrency(card.limite) }}</p>
            </div>
          </div>
          <template v-if="card.limite"
            ><div
              class="my-2 h-1.5 overflow-hidden rounded-full"
              :style="{ backgroundColor: `${estiloDoCartao.color}33` }"
              role="progressbar"
              aria-label="Limite utilizado"
              :aria-valuenow="Math.round(uso)"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div
                class="h-full rounded-full"
                :style="{ width: `${uso}%`, backgroundColor: estiloDoCartao.color }"
              />
            </div>
            <p class="text-xs">
              {{ uso.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) }}% do limite utilizado
            </p></template
          >
        </div>
      </section>
      <section
        class="min-w-0 rounded-xl border border-border p-4"
        aria-label="Resumo da fatura"
        :aria-busy="loading"
      >
        <Skeleton v-if="loading" class="h-44 w-full" />
        <div v-else-if="error" role="alert" class="space-y-3 text-sm">
          <p class="text-destructive">{{ error }}</p>
          <Button variant="outline" @click="emit('retry')">Tentar novamente</Button>
        </div>
        <div v-else-if="detail" class="flex h-full flex-col justify-between gap-5">
          <div>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-sm text-muted-foreground">
                Fatura {{ formatFinancialMonth(detail.referencia) }}
              </p>
              <span class="rounded-full px-2.5 py-1 text-xs font-medium" :class="badge(detail)">{{
                estado(detail)
              }}</span>
            </div>
            <p class="mt-2 text-2xl font-semibold tracking-tight tabular-nums">
              {{ privateCurrency(detail.valor) }}
            </p>
            <p class="mt-1 text-xs text-muted-foreground">
              Total de compras e parcelas desta fatura
            </p>
          </div>
          <dl class="grid grid-cols-2 gap-4 border-t pt-4 sm:grid-cols-3">
            <div>
              <dt class="flex items-center gap-1 text-xs text-muted-foreground">
                <CalendarDays class="size-3.5" aria-hidden="true" />Fechamento
              </dt>
              <dd class="mt-1 text-sm font-medium tabular-nums">
                {{ formatFinancialDate(detail.fechamento) }}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Vencimento</dt>
              <dd class="mt-1 text-sm font-medium tabular-nums">
                {{ formatFinancialDate(detail.vencimento) }}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Valor pago</dt>
              <dd class="mt-1 text-sm font-medium tabular-nums">
                {{ privateCurrency(detail.valorPago ?? 0) }}
              </dd>
            </div>
          </dl>
        </div>
        <p v-else class="py-8 text-sm text-muted-foreground">
          As faturas aparecerão quando você vincular as despesas.
        </p>
      </section>
    </div>
    <section aria-label="Faturas mensais" class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-sm font-semibold">Faturas mensais</h3>
          <p class="text-xs text-muted-foreground">Organizadas pelo mês de vencimento.</p>
        </div>
        <div class="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Faturas anteriores"
            :disabled="invoicesLoading || busy || invoices.page <= 1"
            @click="emit('page', invoices.page - 1)"
            ><ChevronLeft class="size-4" /></Button
          ><span class="text-xs text-muted-foreground"
            >{{ invoices.page }} de {{ invoices.totalPages }}</span
          ><Button
            variant="ghost"
            size="icon"
            aria-label="Próximas faturas"
            :disabled="invoicesLoading || busy || invoices.page >= invoices.totalPages"
            @click="emit('page', invoices.page + 1)"
            ><ChevronRight class="size-4"
          /></Button>
        </div>
      </div>
      <div v-if="invoicesLoading" class="flex gap-2">
        <Skeleton v-for="i in 4" :key="i" class="h-24 min-w-36 flex-1" />
      </div>
      <div v-else-if="invoicesError" role="alert" class="flex flex-wrap items-center gap-2 text-sm">
        <span class="text-destructive">{{ invoicesError }}</span
        ><Button variant="outline" size="sm" @click="emit('page', invoices.page)"
          >Recarregar meses</Button
        >
      </div>
      <div v-else class="flex gap-2 overflow-x-auto pb-1">
        <button
          v-for="f in meses"
          :key="f.id"
          type="button"
          :aria-pressed="faturaId === f.id"
          :disabled="busy"
          :aria-label="`Fatura ${formatFinancialMonth(f.referencia)}`"
          class="min-w-36 shrink-0 space-y-2 rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          :class="
            faturaId === f.id
              ? 'border-primary bg-primary/5 ring-1 ring-inset ring-primary'
              : 'border-border bg-card hover:bg-muted/40'
          "
          @click="emit('select', f.id)"
        >
          <span class="block text-xs capitalize text-muted-foreground">{{
            formatFinancialMonth(f.referencia)
          }}</span
          ><strong class="block text-base tabular-nums">{{ privateCurrency(f.valor) }}</strong
          ><span
            class="inline-block rounded-full px-2 py-0.5 text-[11px] font-medium"
            :class="badge(f)"
            >{{ estado(f) }}</span
          >
        </button>
      </div>
    </section>
    <Tabs v-if="detail" v-model="aba" class="min-w-0">
      <TabsList class="mb-4 w-full justify-start rounded-none border-b bg-transparent p-0"
        ><TabsTrigger value="lancamentos" class="gap-2"
          ><ReceiptText class="size-4" aria-hidden="true" />Lançamentos</TabsTrigger
        ><TabsTrigger value="parcelamentos" class="gap-2"
          ><Repeat2 class="size-4" aria-hidden="true" />Parcelamentos</TabsTrigger
        ><TabsTrigger value="historico" class="gap-2"
          ><History class="size-4" aria-hidden="true" />Histórico</TabsTrigger
        ></TabsList
      >
      <Skeleton v-if="loading" class="h-52 w-full" />
      <template v-else-if="!error">
        <TabsContent value="lancamentos" class="space-y-3">
          <div class="flex flex-wrap gap-2">
            <div class="relative min-w-0 flex-1 basis-52">
              <Search
                class="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground"
                aria-hidden="true"
              /><Input
                v-model="busca"
                aria-label="Buscar lançamento na fatura"
                placeholder="Buscar descrição ou categoria..."
                class="pl-9"
              />
            </div>
            <Select v-model="situacao"
              ><SelectTrigger class="w-40 relative overflow-visible" aria-label="Situação dos lançamentos"
    ><SelectValue />
    <FilterCount :count="filterFeedback.count.value" />
  </SelectTrigger><SelectContent
                ><SelectItem value="TODOS">Todos</SelectItem
                ><SelectItem value="PENDENTES">Pendentes</SelectItem
                ><SelectItem value="PAGAS">Efetivados</SelectItem></SelectContent
              ></Select
            >
            <ActiveFilterStatus :count="filterFeedback.count.value" @clear="filterFeedback.clear" />
            <Button variant="outline" :disabled="!parcelas.length" @click="exportar"
              ><Download class="size-4" aria-hidden="true" />Exportar CSV</Button
            ><Button v-if="card?.ativo" variant="outline" :disabled="busy" @click="emit('link')"
              ><Link2 class="size-4" aria-hidden="true" />Vincular despesa</Button
            >
          </div>
          <div class="overflow-x-auto rounded-lg border">
            <table v-table-text-tooltips class="w-full text-sm">
              <thead class="bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  <th scope="col" class="whitespace-nowrap px-3 py-2 text-left font-medium">
                    Data
                  </th>
                  <th scope="col" class="min-w-48 px-3 py-2 text-left font-medium">
                    Descrição / Categoria
                  </th>
                  <th scope="col" class="px-3 py-2 text-left font-medium">Parcela</th>
                  <th scope="col" class="px-3 py-2 text-right font-medium">Valor</th>
                  <th scope="col" class="px-3 py-2 text-left font-medium">Situação</th>
                  <th scope="col" class="px-3 py-2"><span class="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                <tr v-for="p in parcelas" :key="p.id">
                  <td class="whitespace-nowrap px-3 py-1.5 text-xs text-muted-foreground">
                    {{ p.dataLancamento ? formatFinancialDate(p.dataLancamento) : '—' }}
                  </td>
                  <td class="px-3 py-1.5">
                    <RouterLink
                      :to="{
                        name: 'lancamentos-financeiro-detalhes',
                        query: { id: p.lancamentoId },
                      }"
                      class="block font-medium leading-tight text-primary hover:underline"
                      >{{ p.descricao }}</RouterLink
                    >
                    <p class="text-xs leading-tight text-muted-foreground">
                      {{ p.categoria || 'Sem categoria' }}
                    </p>
                  </td>
                  <td class="whitespace-nowrap px-3 py-1.5 text-xs">
                    {{ formatParcelaLabel(p.numero, p.totalParcelas, 'curto') }}
                  </td>
                  <td class="whitespace-nowrap px-3 py-1.5 text-right font-medium tabular-nums">
                    {{ privateCurrency(p.valor) }}
                  </td>
                  <td class="px-3 py-1.5 text-xs">
                    <span
                      :class="
                        p.pago ? 'text-emerald-700 dark:text-emerald-300' : 'text-muted-foreground'
                      "
                      >{{
                        p.pagoIndividualmente
                          ? 'Paga individualmente'
                          : p.pago
                            ? 'Efetivada'
                            : 'Pendente'
                      }}</span
                    >
                  </td>
                  <td class="px-3 py-1.5">
                    <AppTooltip v-if="!detail.paga && (p.podeDesvincular ?? !p.pago)" :text="`Desvincular ${p.descricao} desta fatura`">
                      <Button
                        variant="ghost"
                        size="icon"
                        class="size-11 sm:size-7"
                        :aria-label="`Desvincular ${p.descricao}`"
                        :disabled="busy"
                        @click="emit('unlink', p.lancamentoId)"
                        ><Unlink class="size-4" aria-hidden="true"
                      /></Button>
                    </AppTooltip>
                  </td>
                </tr>
                <tr v-if="!parcelas.length">
                  <td colspan="6" class="px-4 py-10 text-center text-sm text-muted-foreground">
                    {{
                      busca || situacao !== 'TODOS'
                        ? 'Nenhum lançamento corresponde aos filtros.'
                        : 'Nenhum lançamento nesta fatura.'
                    }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
            <span>{{ parcelas.length }} lançamento(s)</span
            ><span
              >Subtotal exibido
              <strong class="ml-1 text-foreground tabular-nums">{{
                privateCurrency(subtotal)
              }}</strong></span
            >
          </div>
        </TabsContent>
        <TabsContent value="parcelamentos" class="space-y-3">
          <article v-for="p in parcelamentos" :key="p.id" class="space-y-3 rounded-lg border p-4">
            <div class="flex flex-wrap justify-between gap-2">
              <RouterLink
                :to="{ name: 'lancamentos-financeiro-detalhes', query: { id: p.id } }"
                class="font-medium text-primary hover:underline"
                >{{ p.descricao }}</RouterLink
              ><span class="text-sm font-semibold tabular-nums"
                >{{ privateCurrency(p.valor / 100) }} nesta fatura</span
              >
            </div>
            <p class="text-xs text-muted-foreground">
              {{ p.total }} parcelas no lançamento · {{ p.pagas }} efetivada(s)
            </p>
            <div
              class="h-1.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              :aria-label="`Parcelas efetivadas de ${p.descricao}`"
              :aria-valuenow="p.pagas"
              aria-valuemin="0"
              :aria-valuemax="p.total"
            >
              <div
                class="h-full rounded-full bg-primary"
                :style="{ width: `${Math.min(100, (p.pagas / p.total) * 100)}%` }"
              />
            </div>
            <p class="text-xs text-muted-foreground">
              Parcela(s) {{ p.numeros.join(', ') }} nesta fatura
            </p>
          </article>
          <p
            v-if="!parcelamentos.length"
            class="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground"
          >
            Esta fatura não possui lançamentos parcelados.
          </p>
        </TabsContent>
        <TabsContent value="historico" class="space-y-3">
          <article
            v-for="h in detail.historico ?? []"
            :key="h.id"
            class="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
          >
            <div>
              <p class="text-sm font-medium">{{ h.descricao }}</p>
              <p class="mt-1 text-xs text-muted-foreground">
                {{ formatFinancialDate(h.data) }}{{ h.conta ? ` · ${h.conta}` : '' }}
              </p>
            </div>
            <strong class="text-sm tabular-nums">{{ privateCurrency(h.valor) }}</strong>
          </article>
          <p
            v-if="!detail.historico?.length"
            class="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground"
          >
            Nenhum pagamento registrado nesta fatura.
          </p>
        </TabsContent>
      </template>
    </Tabs>
    <template #footer
      ><div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p class="text-xs text-muted-foreground">Saldo da fatura</p>
          <Skeleton v-if="loading" class="mt-1 h-7 w-32" />
          <p v-else class="text-2xl font-semibold tabular-nums">
            {{ privateCurrency(detail ? saldoDaFatura(detail) : 0) }}
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <Button variant="outline" :disabled="busy" @click="open = false">Fechar</Button
          ><Button
            v-if="detail && !detail.paga && saldoDaFatura(detail) > 0"
            :disabled="busy || loading || Boolean(error)"
            @click="emit('pay', detail)"
            >Pagar fatura</Button
          ><Button
            v-if="detail?.paga && detail.parcelas.some((p) => !p.pago)"
            :disabled="busy || loading || Boolean(error)"
            @click="emit('settle')"
            ><Check class="size-4" aria-hidden="true" />Efetivar lançamentos desta fatura</Button
          >
        </div>
      </div></template
    >
  </ModalView>
</template>
