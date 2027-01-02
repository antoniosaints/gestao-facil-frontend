<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import CompactMetricCard from '@/components/dashboard/CompactMetricCard.vue'
import CompactMetricRow from '@/components/dashboard/CompactMetricRow.vue'
import type { ListingOverviewCard } from '@/components/dashboard/listingOverview'
import { Switch } from '@/components/ui/switch'
import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'

import ConfirmarLimiteCartaoDialog from '@/components/financeiro/ConfirmarLimiteCartaoDialog.vue'
import { useConfirmacaoLimiteCartao } from '@/composables/useConfirmacaoLimiteCartao'

import { formatFinancialMonth } from '@/utils/financialDate'

import Calendarpicker from '@/components/formulario/calendarpicker.vue'

import { includesSearchText } from '@/utils/searchText'

import { computed, onBeforeUnmount, onMounted, reactive, ref, watch, useId } from 'vue'
import {
  CreditCard,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  ReceiptText,
  Link2,
  RotateCw,
  Trash2,
  Unlink,
  Check,
} from 'lucide-vue-next'
import { useToast } from 'vue-toastification'
import ModalView from '@/components/formulario/ModalView.vue'
import FaturaDetalhesModal from './components/FaturaDetalhesModal.vue'
import { saldoDaFatura, faturaVigenteDoCartao } from './faturaPresentation'
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  PlanejamentoFinanceiroRepository as repo,
  type CartaoCredito,
  type FaturaCartao,
  type FaturaDetalhe,
  type Pagina,
  type LancamentoDisponivel,
} from '@/repositories/planejamento-financeiro-repository'
import { formatCurrencyBR, formatToNumberValue } from '@/utils/formatters'
import {
  financialDateInput,
  financialDatePayload,
  formatFinancialDate,
} from '@/utils/financialDate'
import { useViewRequest } from '@/composables/useViewRequest'
import { useSocketEvent } from '@/composables/useSocketEvent'
import { useConfirm } from '@/composables/useConfirm'
import { vMaska } from '@/lib/maska'
import { moneyMaskOptions } from '@/lib/imaska'
import { useUiStore } from '@/stores/ui/uiStore'
import { canPerform } from '@/hooks/authorize'
import { AppTooltip } from '@/components/ui/tooltip'
const ui = useUiStore()
const deletingId = ref<number | null>(null)
const toast = useToast(),
  rows = ref<CartaoCredito[]>([]),
  search = ref(''),
  arquivados = ref(false)
const { loading, initialLoading, hasLoaded, error, run } = useViewRequest()
const arquivadosSwitchId = useId()
const filtered = computed(() =>
  rows.value
    .filter(
      (c) =>
        (arquivados.value || c.ativo) &&
        includesSearchText(c.nome, search.value.toLocaleLowerCase()),
    )
    .map((c) => ({ ...c, faturaVigente: faturaVigenteDoCartao(c) })),
)
const total = computed(() =>
  rows.value
    .filter((c) => c.ativo)
    .reduce((n, c) => {
      const vigente = faturaVigenteDoCartao(c)
      return n + (vigente ? saldoDaFatura(vigente) : 0)
    }, 0),
)
const overviewCards = computed<ListingOverviewCard[]>(() => {
  const ativos = rows.value.filter((c) => c.ativo)
  const arquivados = rows.value.length - ativos.length
  const limite = ativos.reduce((n, c) => n + c.limite, 0)
  const utilizado = ativos.reduce((n, c) => n + c.utilizado, 0)
  const disponivel = ativos.reduce((n, c) => n + c.disponivel, 0)
  const comFatura = ativos.filter((c) => faturaVigenteDoCartao(c))
  return [
    {
      label: 'Faturas vigentes',
      value: formatCurrencyBR(total.value),
      description: 'Primeira fatura pendente de cada cartão ativo',
      chart: {
        type: 'bar',
        tone: 'amber',
        values: [comFatura.length, ativos.length - comFatura.length],
        labels: ['Com fatura pendente', 'Sem fatura pendente'],
        description: 'Cartões ativos por situação da fatura',
        highlight: 0,
      },
    },
    {
      label: 'Cartões ativos',
      value: ativos.length.toLocaleString('pt-BR'),
      description: `${arquivados} arquivado(s)`,
      chart: {
        type: 'bar',
        tone: 'blue',
        values: [ativos.length, arquivados],
        labels: ['Ativos', 'Arquivados'],
        description: 'Cartões por situação',
        highlight: 0,
      },
    },
    {
      label: 'Limite total',
      value: formatCurrencyBR(limite),
      description: 'Limites dos cartões ativos',
    },
    {
      label: 'Limite disponível',
      value: formatCurrencyBR(disponivel),
      description: 'Disponível nos cartões ativos',
      chart:
        utilizado >= 0 && disponivel >= 0
          ? {
              type: 'bar',
              tone: 'blue',
              values: [utilizado, disponivel],
              labels: ['Utilizado', 'Disponível'],
              description: 'Limites dos cartões ativos',
              highlight: 1,
            }
          : undefined,
    },
  ]
})
const today = () => financialDatePayload(financialDateInput())
async function carregar() {
  await run(
    (signal) => repo.cartoes(signal),
    (data) => {
      rows.value = data
    },
  )
}
async function excluir(c: CartaoCredito) {
  if (
    deletingId.value != null ||
    c.possuiParcelasVinculadas ||
    !canPerform(ui.usuarioLogged, 'cartoes:excluir')
  )
    return
  const confirmed = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Excluir cartão',
    message: `Deseja excluir o cartão “${c.nome}”? Ele será removido da listagem. O histórico financeiro será preservado.`,
    confirmText: 'Excluir cartão',
    cancelText: 'Cancelar',
    colorButton: 'danger',
  })
  if (!confirmed || deletingId.value != null) return
  deletingId.value = c.id
  try {
    await repo.excluirCartao(c.id)
    if (selected.value?.id === c.id) {
      detailOpen.value = false
      selected.value = null
      invoiceRequest++
      detailRequest++
      detailController?.abort()
    }
    toast.success('Cartão excluído.')
    await carregar()
  } catch (cause: any) {
    toast.error(cause.response?.data?.message || 'Não foi possível excluir o cartão.')
    await carregar()
  } finally {
    deletingId.value = null
  }
}
onMounted(carregar)
useSocketEvent('financeiro:updated', carregar)
const editOpen = ref(false),
  editId = ref<number>(),
  saving = ref(false),
  formError = ref('')
const form = reactive({
  nome: '',
  bandeira: '',
  final: '',
  cor: '#2563EB',
  ativo: true,
  limite: '',
  diaFechamento: 5,
  diaVencimento: 12,
  diasLembrete: 3,
  lembrarVencimento: true,
  contaPagamentoId: null as number | string | null,
})
function editar(c?: CartaoCredito) {
  editId.value = c?.id
  formError.value = ''
  Object.assign(form, {
    nome: c?.nome ?? '',
    bandeira: c?.bandeira ?? '',
    final: c?.final ?? '',
    cor: c?.cor ?? '#2563EB',
    ativo: c?.ativo ?? true,
    limite: c?.limite ? formatCurrencyBR(c.limite).replace(/[^\d,.]/g, '') : '',
    diaFechamento: c?.diaFechamento ?? 5,
    diaVencimento: c?.diaVencimento ?? 12,
    diasLembrete: c?.diasLembrete ?? 3,
    lembrarVencimento: c?.lembrarVencimento ?? true,
    contaPagamentoId: c?.contaPagamentoId ?? null,
  })
  editOpen.value = true
}
async function salvar() {
  if (saving.value) return
  saving.value = true
  formError.value = ''
  try {
    await repo.salvarCartao(
      {
        ...form,
        bandeira: form.bandeira || null,
        final: form.final || null,
        limite: formatToNumberValue(form.limite),
        diaFechamento: Number(form.diaFechamento),
        diaVencimento: Number(form.diaVencimento),
        diasLembrete: Number(form.diasLembrete),
        contaPagamentoId: form.contaPagamentoId ? Number(form.contaPagamentoId) : null,
      },
      editId.value,
    )
    editOpen.value = false
    toast.success('Cartão salvo.')
    await carregar()
  } catch (e: any) {
    formError.value = e.response?.data?.message ?? 'Não foi possível salvar o cartão.'
  } finally {
    saving.value = false
  }
}
const selected = ref<CartaoCredito | null>(null),
  invoiceLoading = ref(false),
  invoiceError = ref(''),
  invoices = ref<Pagina<FaturaCartao>>({ items: [], page: 1, totalPages: 1, total: 0 })
let invoiceRequest = 0,
  detailRequest = 0
let detailController: AbortController | undefined
async function faturas(c: CartaoCredito, page = 1) {
  const selecionar = !detailOpen.value || selected.value?.id !== c.id || !detail.value
  const token = ++invoiceRequest
  selected.value = c
  if (selecionar) {
    detail.value = null
    detailLoading.value = true
    detailError.value = ''
  }
  detailOpen.value = true
  invoiceLoading.value = true
  invoiceError.value = ''
  try {
    const result = await repo.faturas(c.id, page)
    if (token !== invoiceRequest || !detailOpen.value) return
    invoices.value = result
    if (selecionar) {
      const inicial =
        faturaVigenteDoCartao(c) ??
        result.items.find((f) => !f.paga && saldoDaFatura(f) > 0) ??
        result.items.at(-1)
      if (inicial) await detalhes(inicial.id)
      else detailLoading.value = false
    }
  } catch {
    if (token === invoiceRequest) {
      invoiceError.value = 'Não foi possível carregar as faturas.'
      detailLoading.value = false
    }
  } finally {
    if (token === invoiceRequest) invoiceLoading.value = false
  }
}
const detailOpen = ref(false),
  detailLoading = ref(false),
  detailError = ref(''),
  detail = ref<FaturaDetalhe | null>(null),
  detailId = ref<number | null>(null),
  actionBusy = ref(false)
async function detalhes(id: number) {
  const token = ++detailRequest
  detailController?.abort()
  detailController = new AbortController()
  detailId.value = id
  detailOpen.value = true
  detailLoading.value = true
  detailError.value = ''
  try {
    const data = await repo.fatura(id, detailController.signal)
    if (token === detailRequest && detailOpen.value) detail.value = data
  } catch {
    if (token === detailRequest) {
      detail.value = null
      detailError.value = 'Não foi possível carregar a fatura.'
    }
  } finally {
    if (token === detailRequest) detailLoading.value = false
  }
}
watch(detailOpen, (value) => {
  if (!value) {
    detailRequest++
    invoiceRequest++
    detailController?.abort()
  }
})
onBeforeUnmount(() => {
  detailRequest++
  invoiceRequest++
  detailController?.abort()
})
async function desvincular(lancamentoId: number) {
  if (actionBusy.value || !detail.value) return
  const ok = await useConfirm().confirm({
    title: 'Desvincular lançamento',
    message:
      'Todas as parcelas deste lançamento serão retiradas do cartão e voltarão aos vencimentos e à conta de origem.',
    confirmText: 'Desvincular',
  })
  if (!ok) return
  actionBusy.value = true
  try {
    await repo.desvincular(lancamentoId)
    toast.success('Lançamento desvinculado.')
    await detalhes(detail.value.id)
    await carregar()
    if (selected.value) await faturas(selected.value, invoices.value.page)
  } catch (e: any) {
    toast.error(e.response?.data?.message ?? 'Não foi possível desvincular.')
  } finally {
    actionBusy.value = false
  }
}
const paymentOpen = ref(false),
  paymentBusy = ref(false),
  paymentError = ref(''),
  paymentInvoice = ref<FaturaCartao | null>(null)
const payment = reactive({
  contaFinanceiraId: null as number | string | null,
  data: today(),
})
let tentativa: { assinatura: string; chave: string } | null = null
function abrirPagamento(f: FaturaCartao, c: CartaoCredito) {
  paymentInvoice.value = f
  selected.value = rows.value.find((row) => row.id === c.id) ?? c
  paymentError.value = ''
  Object.assign(payment, {
    contaFinanceiraId: c.contaPagamentoId,
    data: today(),
  })
  paymentOpen.value = true
}
async function pagar() {
  if (paymentBusy.value || !paymentInvoice.value) return
  paymentBusy.value = true
  paymentError.value = ''
  try {
    if (!payment.contaFinanceiraId) throw Error('Selecione a conta de pagamento.')
    const payload = {
      contaFinanceiraId: Number(payment.contaFinanceiraId),
      data: payment.data,
      efetivarLancamentos: true,
    }
    const assinatura = JSON.stringify({ id: paymentInvoice.value.id, ...payload })
    if (tentativa?.assinatura !== assinatura) tentativa = { assinatura, chave: crypto.randomUUID() }
    const result = await repo.pagar(paymentInvoice.value.id, {
      ...payload,
      chaveOperacao: tentativa.chave,
    })
    tentativa = null
    paymentOpen.value = false
    toast.success(result.jaPaga ? 'Esta fatura já estava paga.' : 'Pagamento da fatura registrado.')
    await carregar()
    if (detailOpen.value) await detalhes(paymentInvoice.value.id)
    if (detailOpen.value && selected.value) await faturas(selected.value, invoices.value.page)
  } catch (e: any) {
    paymentError.value =
      e.response?.data?.message ?? e.message ?? 'Não foi possível pagar a fatura.'
  } finally {
    paymentBusy.value = false
  }
}
async function efetivar() {
  if (!detail.value || actionBusy.value) return
  actionBusy.value = true
  try {
    await repo.efetivar(detail.value.id)
    toast.success('Lançamentos da fatura efetivados.')
    await detalhes(detail.value.id)
    await carregar()
  } catch (e: any) {
    toast.error(e.response?.data?.message ?? 'Não foi possível efetivar os lançamentos.')
  } finally {
    actionBusy.value = false
  }
}
const linkOpen = ref(false),
  linkLoading = ref(false),
  linkBusy = ref(false),
  linkError = ref(''),
  linkSearch = ref(''),
  available = ref<Pagina<LancamentoDisponivel>>({ items: [], page: 1, totalPages: 1, total: 0 })
async function disponiveis(page = 1) {
  linkLoading.value = true
  linkError.value = ''
  try {
    const result = await repo.disponiveis(linkSearch.value.trim(), page)
    if (page > result.totalPages) {
      available.value = await repo.disponiveis(linkSearch.value.trim(), result.totalPages)
    } else available.value = result
  } catch {
    linkError.value = 'Não foi possível carregar os lançamentos.'
  } finally {
    linkLoading.value = false
  }
}
function abrirVinculo(c: CartaoCredito) {
  selected.value = c
  linkSearch.value = ''
  linkOpen.value = true
  disponiveis()
}
const limiteCartao = useConfirmacaoLimiteCartao()
watch(linkOpen, (open) => {
  if (!open) limiteCartao.cancelar()
})
async function vincular(lancamentoId: number) {
  if (!selected.value || linkBusy.value) return
  linkBusy.value = true
  linkError.value = ''
  try {
    const cardId = selected.value.id
    const result = await limiteCartao.executar((confirmacao) =>
      confirmacao
        ? repo.vincular(lancamentoId, cardId, confirmacao)
        : repo.vincular(lancamentoId, cardId),
    )
    if (result.cancelado) return
    toast.success('Lançamento vinculado às faturas.')
    await disponiveis(available.value.page)
    await carregar()
    if (detailOpen.value && selected.value) {
      await faturas(selected.value, invoices.value.page)
      if (detailId.value) await detalhes(detailId.value)
    }
  } catch (e: any) {
    linkError.value = e.response?.data?.message ?? 'Não foi possível vincular o lançamento.'
  } finally {
    linkBusy.value = false
  }
}

const filterFeedback = provideFilterFeedback({
  filters: () => ({ arquivados: arquivados.value }),
  search,
  clear: () => {
    arquivados.value = false
  },
})
</script>
<template>
  <div class="operations-workspace space-y-4">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 class="flex items-center gap-2 text-2xl font-bold">
          <CreditCard class="size-6 shrink-0 text-primary" />Cartões de crédito
        </h2>
        <p class="text-sm text-muted-foreground">
          Acompanhe compras, limites e o pagamento das faturas.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Atualizar cartões"
          :disabled="loading"
          @click="carregar"
          ><RotateCw class="size-4" :class="{ 'motion-safe:animate-spin': loading }" /></Button
        ><Button @click="editar()"><Plus class="size-4" />Novo cartão</Button>
      </div>
    </header>
    <CompactMetricRow
      title="Indicadores de cartões de crédito"
      description="Totais dos cartões ativos, independentes da busca e do filtro de arquivados."
    >
      <CompactMetricCard
        v-for="card in overviewCards"
        :key="card.label"
        :label="card.label"
        :value="hasLoaded ? card.value : '—'"
        :description="card.description"
        :chart="card.chart"
        :loading="initialLoading"
      />
      <template #feedback>
        <p class="mt-2 text-xs text-muted-foreground">
          Vincule despesas novas ou já cadastradas. Cada parcela fica na fatura correspondente.
        </p>
      </template>
    </CompactMetricRow>
    <div class="flex flex-wrap items-center gap-3">
      <div
        class="flex w-full min-w-0 items-center gap-2 sm:max-w-xl"
        aria-label="Busca e limpeza de filtros"
      >
        <Input
          v-model="search"
          aria-label="Buscar cartão"
          placeholder="Buscar cartão..."
          class="min-w-0 flex-1"
        />
        <ActiveFilterStatus
          inline
          class="shrink-0"
          :count="filterFeedback.count.value"
          @clear="filterFeedback.clear"
        />
      </div>
      <div class="flex items-center gap-2">
        <Switch :id="arquivadosSwitchId" v-model="arquivados" />
        <Label :for="arquivadosSwitchId" class="cursor-pointer font-normal"
          >Mostrar arquivados</Label
        >
      </div>
    </div>
    <div v-if="initialLoading" class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <Skeleton v-for="i in 3" :key="i" class="h-60 rounded-xl" />
    </div>
    <div v-else-if="error" role="alert" class="space-y-2 rounded-lg border p-4 text-sm">
      <p>Não foi possível carregar os cartões.</p>
      <Button variant="outline" @click="carregar">Tentar novamente</Button>
    </div>
    <div
      v-else-if="!filtered.length"
      class="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground"
    >
      {{
        search
          ? 'Nenhum cartão encontrado.'
          : 'Cadastre seu primeiro cartão para organizar as faturas.'
      }}
    </div>
    <div v-else class="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
      <Card v-for="c in filtered" :key="c.id" class="operation-card min-w-0"
        ><CardHeader class="space-y-2 p-4 pb-3"
          ><div class="flex min-w-0 items-start gap-3">
            <div
              class="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
              :style="{ color: c.cor, backgroundColor: `${c.cor}14` }"
            >
              <CreditCard class="size-4" />
            </div>
            <div class="min-w-0 flex-1">
              <CardTitle class="break-words text-base">{{ c.nome }}</CardTitle>
              <p class="mt-1 text-xs text-muted-foreground">
                {{ c.bandeira || 'Cartão de crédito' }}{{ !c.ativo ? ' · Arquivado' : '' }}
              </p>
              <p
                class="mt-2 whitespace-nowrap text-sm font-medium tracking-[0.12em] tabular-nums"
                :aria-label="c.final ? `Final ${c.final}` : 'Final não informado'"
              >
                •••• •••• •••• {{ c.final || '••••' }}
              </p>
            </div>
            <div class="flex shrink-0 items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                :aria-label="`Editar ${c.nome}`"
                @click="editar(c)"
                ><Pencil class="size-4"
              /></Button>
              <AppTooltip
                v-if="canPerform(ui.usuarioLogged, 'cartoes:excluir')"
                :text="
                  c.possuiParcelasVinculadas
                    ? 'Este cartão possui parcelas vinculadas, inclusive de faturas pagas.'
                    : 'Excluir cartão'
                "
                :disabled-trigger="c.possuiParcelasVinculadas === true || deletingId != null"
                ><Button
                  variant="ghost"
                  size="icon"
                  class="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  :aria-label="`Excluir cartão ${c.nome}`"
                  :disabled="c.possuiParcelasVinculadas === true || deletingId != null"
                  @click="excluir(c)"
                  ><Trash2 class="size-4" aria-hidden="true" /></Button
              ></AppTooltip>
            </div>
          </div>
          <div class="grid gap-2 text-sm">
            <div class="flex flex-wrap justify-between gap-1">
              <span class="text-muted-foreground">Fatura vigente</span
              ><span class="font-semibold tabular-nums">{{
                privateCurrency(c.faturaVigente ? saldoDaFatura(c.faturaVigente) : 0)
              }}</span>
            </div>
            <p v-if="c.faturaVigente" class="-mt-1 text-xs text-muted-foreground">
              {{ formatFinancialMonth(c.faturaVigente.referencia) }}
            </p>
            <template v-if="c.limite"
              ><div class="h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  class="h-full rounded-full bg-primary"
                  :style="{
                    width: `${Math.min(100, (c.utilizado / c.limite) * 100)}%`,
                    backgroundColor: c.cor,
                  }"
                />
              </div>
              <div class="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
                <span>Disponível {{ privateCurrency(c.disponivel) }}</span
                ><span>Limite {{ privateCurrency(c.limite) }}</span>
              </div></template
            >
            <div class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>Fecha dia {{ c.diaFechamento }}</span
              ><span>Vence dia {{ c.diaVencimento }}</span>
            </div>
          </div></CardHeader
        ><CardContent class="space-y-2 px-4 pb-4"
          ><p class="text-xs text-muted-foreground">
            {{
              c.faturaVigente
                ? `Próximo vencimento: ${formatFinancialDate(c.faturaVigente.vencimento)}`
                : 'Nenhuma fatura em aberto.'
            }}
            <span
              v-if="c.faturaVigente?.lembrar"
              class="font-medium text-amber-600 dark:text-amber-400"
            >
              ·
              {{
                c.faturaVigente!.vencimento < today() ? 'Fatura vencida' : 'Pagamento próximo'
              }}</span
            >
          </p>
          <div class="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              class="h-auto min-h-8 flex-1 whitespace-normal"
              @click="faturas(c)"
              ><ReceiptText class="size-4" />Ver faturas</Button
            ><Button
              v-if="c.ativo"
              variant="outline"
              size="sm"
              class="h-auto min-h-8 flex-1 whitespace-normal"
              @click="abrirVinculo(c)"
              ><Link2 class="size-4" />Vincular despesa</Button
            >
          </div></CardContent
        ></Card
      >
    </div>
    <ModalView
      :open="editOpen"
      @update:open="
        (v) => {
          if (!saving) editOpen = v
        }
      "
      :title="editId ? 'Editar cartão' : 'Novo cartão'"
      description="Configure o fechamento, o vencimento e os lembretes."
      size="2xl"
      ><form class="space-y-4 px-4" @submit.prevent="salvar">
        <fieldset :disabled="saving" class="min-w-0 space-y-4">
          <div>
            <Label for="cartao-nome">Nome *</Label
            ><Input
              id="cartao-nome"
              v-model="form.nome"
              required
              minlength="2"
              maxlength="120"
              placeholder="Ex.: Cartão da empresa"
            />
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <Label for="cartao-bandeira">Bandeira ou banco</Label
              ><Input
                id="cartao-bandeira"
                v-model="form.bandeira"
                maxlength="40"
                placeholder="Ex.: Mastercard"
              />
            </div>
            <div>
              <Label for="cartao-final">Últimos quatro dígitos</Label
              ><Input
                id="cartao-final"
                v-model="form.final"
                inputmode="numeric"
                maxlength="4"
                pattern="[0-9]{4}"
                placeholder="1234"
              />
            </div>
            <div>
              <Label for="cartao-fechamento">Dia de fechamento *</Label
              ><Input
                id="cartao-fechamento"
                v-model="form.diaFechamento"
                type="number"
                min="1"
                max="31"
                placeholder="Ex.: 5"
                required
              />
            </div>
            <div>
              <Label for="cartao-vencimento">Dia de vencimento *</Label
              ><Input
                id="cartao-vencimento"
                v-model="form.diaVencimento"
                type="number"
                min="1"
                max="31"
                placeholder="Ex.: 12"
                required
              />
            </div>
            <div>
              <Label for="cartao-limite">Limite de crédito</Label
              ><Input
                id="cartao-limite"
                v-model="form.limite"
                v-maska="moneyMaskOptions"
                inputmode="decimal"
                icon-label="R$"
                placeholder="0,00"
              />
            </div>
            <div>
              <Label for="cartao-cor">Cor</Label
              ><Input id="cartao-cor" v-model="form.cor" type="color" class="w-16 p-1" />
            </div>
          </div>
          <p class="rounded-lg border bg-muted/20 p-3 text-xs text-muted-foreground">
            Compras no dia do fechamento entram na próxima fatura. Em meses curtos, usamos o último
            dia. Alterações valem para novos vínculos; as faturas existentes mantêm suas datas.
          </p>
          <div>
            <Label>Conta de pagamento padrão</Label
            ><Select2Ajax
              v-model="form.contaPagamentoId"
              url="/lancamentos/contas/select2"
              placeholder="Selecione a conta de pagamento"
              aria-label="Conta de pagamento padrão"
              allow-clear
            />
          </div>
          <label class="flex items-center gap-2 rounded-lg border p-3 text-sm"
            ><input v-model="form.lembrarVencimento" type="checkbox" />Lembrar do vencimento no
            acompanhamento</label
          >
          <div v-if="form.lembrarVencimento">
            <Label for="cartao-lembrete">Dias de antecedência</Label
            ><Input
              id="cartao-lembrete"
              v-model="form.diasLembrete"
              type="number"
              min="0"
              max="30"
              placeholder="Ex.: 3"
            />
            <p class="mt-1 text-xs text-muted-foreground">
              O aviso aparece no card e na tela de cartões. Nenhum pagamento é feito
              automaticamente.
            </p>
          </div>
          <label class="flex items-center gap-2 text-sm"
            ><input v-model="form.ativo" type="checkbox" />Cartão ativo</label
          >
        </fieldset>
        <p v-if="formError" role="alert" class="text-sm text-destructive">{{ formError }}</p>
        <div class="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" :disabled="saving" @click="editOpen = false"
            >Cancelar</Button
          ><Button type="submit" :disabled="saving">{{
            saving ? 'Salvando...' : 'Salvar cartão'
          }}</Button>
        </div>
      </form></ModalView
    >
    <FaturaDetalhesModal
      v-model:open="detailOpen"
      :detail="detail"
      :cartao="selected"
      :fatura-id="detailId"
      :loading="detailLoading"
      :error="detailError"
      :busy="actionBusy || paymentBusy"
      :invoices="invoices"
      :invoices-loading="invoiceLoading"
      :invoices-error="invoiceError"
      @select="detalhes"
      @page="selected && faturas(selected, $event)"
      @retry="detailId && detalhes(detailId)"
      @pay="abrirPagamento($event, $event.cartao)"
      @settle="efetivar"
      @unlink="desvincular"
      @link="selected && abrirVinculo(selected)"
    />
    <ModalView
      :open="paymentOpen"
      @update:open="
        (v) => {
          if (!paymentBusy) paymentOpen = v
        }
      "
      title="Pagar fatura"
      description="Quite as parcelas pendentes usando os lançamentos existentes."
      size="lg"
      ><form class="space-y-4 px-4" @submit.prevent="pagar">
        <fieldset :disabled="paymentBusy" class="min-w-0 space-y-4">
          <div class="rounded-lg border bg-muted/20 p-3">
            <p class="text-sm">
              {{ selected?.nome }} · {{ formatFinancialMonth(paymentInvoice?.referencia) }}
            </p>
            <p class="mt-1 text-xs text-muted-foreground">Saldo restante da fatura</p>
            <p class="mt-1 text-xl font-semibold tabular-nums">
              {{ privateCurrency(paymentInvoice ? saldoDaFatura(paymentInvoice) : 0) }}
            </p>
          </div>
          <div>
            <Label>Conta de saída *</Label
            ><Select2Ajax
              v-model="payment.contaFinanceiraId"
              url="/lancamentos/contas/select2"
              placeholder="Selecione a conta de pagamento"
              aria-label="Conta de saída do pagamento"
              required
            />
          </div>
          <div>
            <Label for="dp-input-fatura-data-pagamento">Data do pagamento *</Label
            ><Calendarpicker
              id="fatura-data-pagamento"
              v-model="payment.data"
              model-type="yyyy-MM-dd"
              :max-date="today()"
              required
            />
          </div>
          <p class="rounded-lg border p-3 text-sm text-muted-foreground">
            O pagamento dará baixa nas parcelas pendentes desta fatura, na conta e data informadas.
            Serão usados os lançamentos existentes, sem criar uma nova despesa.
          </p>
        </fieldset>
        <p v-if="paymentError" role="alert" class="text-sm text-destructive">{{ paymentError }}</p>
        <div class="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            :disabled="paymentBusy"
            @click="paymentOpen = false"
            >Cancelar</Button
          ><Button type="submit" :disabled="paymentBusy">{{
            paymentBusy ? 'Registrando...' : 'Confirmar pagamento'
          }}</Button>
        </div>
      </form></ModalView
    >
    <ModalView
      :open="linkOpen"
      @update:open="
        (v) => {
          if (!linkBusy) linkOpen = v
        }
      "
      title="Vincular despesas"
      :description="selected?.nome"
      header-class="px-3 pt-3 pb-0 text-left sm:px-6 sm:pt-5"
      size="2xl"
      mobile-variant="dialog"
      body-class="flex min-h-0 flex-col overflow-hidden p-0"
    >
      <div class="shrink-0 space-y-3 border-b px-3 pb-3 pt-3 sm:px-6">
        <div
          class="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-muted/30 px-3 py-2 text-xs text-muted-foreground"
        >
          <span
            >Fecha dia <strong class="text-foreground">{{ selected?.diaFechamento }}</strong></span
          ><span
            >Vence dia <strong class="text-foreground">{{ selected?.diaVencimento }}</strong></span
          >
        </div>
        <form class="flex gap-2" @submit.prevent="disponiveis()">
          <Input
            v-model="linkSearch"
            aria-label="Buscar lançamento para vincular"
            placeholder="Buscar descrição ou código..."
            class="min-w-0 flex-1"
            :disabled="linkBusy"
          />
          <Button type="submit" variant="outline" :disabled="linkLoading || linkBusy"
            >Buscar</Button
          >
        </form>
        <p class="text-xs text-muted-foreground">{{ available.total }} despesa(s) encontrada(s).</p>
        <p class="text-xs text-muted-foreground">
          Somente as parcelas pendentes serão vinculadas. As já pagas mantêm seu histórico. Se uma
          fatura já estiver paga, o parcelamento seguirá nos próximos meses disponíveis.
        </p>
        <p v-if="linkError" role="alert" class="text-sm text-destructive">{{ linkError }}</p>
      </div>
      <div
        class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 sm:px-6"
        :aria-busy="linkLoading"
      >
        <Skeleton v-if="linkLoading" class="h-36 w-full" />
        <div v-else class="divide-y overflow-hidden rounded-xl border bg-card">
          <p v-if="!available.items.length" class="p-6 text-center text-sm text-muted-foreground">
            Nenhuma despesa encontrada. Tente outra busca.
          </p>
          <article
            v-for="l in available.items"
            :key="l.id"
            class="space-y-2 p-3 transition-colors hover:bg-muted/20 sm:p-4"
          >
            <div class="flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-1">
              <p class="min-w-0 flex-[1_1_12rem] break-words text-sm font-semibold">
                {{ l.descricao }}
              </p>
              <span class="ml-auto shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums">{{
                privateCurrency(l.valorPendente ?? l.valorTotal)
              }}</span>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="min-w-0 space-y-1">
                <span class="inline-flex rounded-md bg-muted px-2 py-0.5 text-xs font-medium">{{
                  `${l.parcelasPendentes ?? l._count.parcelas} pendentes de ${l._count.parcelas} parcelas`
                }}</span>
                <p class="break-words text-xs text-muted-foreground">
                  {{ formatFinancialDate(l.dataLancamento) }} · {{ l.Uid }}
                </p>
              </div>
              <Button
                v-if="l.podeVincular"
                variant="outline"
                size="sm"
                class="min-h-9 shrink-0"
                :disabled="linkBusy"
                @click="vincular(l.id)"
                ><Link2 class="size-3.5" aria-hidden="true" />Vincular</Button
              >
              <span v-else class="rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground"
                >Indisponível</span
              >
            </div>
            <p v-if="!l.podeVincular" class="text-xs leading-relaxed text-muted-foreground">
              {{ l.motivo }}
            </p>
          </article>
        </div>
      </div>
      <template #footer>
        <div class="flex items-center justify-between gap-2">
          <Button
            variant="outline"
            aria-label="Anterior"
            class="size-10 shrink-0 p-0 sm:h-9 sm:w-auto sm:px-3"
            :disabled="available.page <= 1 || linkLoading || linkBusy"
            @click="disponiveis(available.page - 1)"
            ><ChevronLeft class="size-4" aria-hidden="true" /><span class="hidden sm:inline"
              >Anterior</span
            ></Button
          >
          <span class="text-xs text-muted-foreground"
            >{{ available.page }} de {{ available.totalPages }}</span
          >
          <Button
            variant="outline"
            aria-label="Próximo"
            class="size-10 shrink-0 p-0 sm:h-9 sm:w-auto sm:px-3"
            :disabled="available.page >= available.totalPages || linkLoading || linkBusy"
            @click="disponiveis(available.page + 1)"
            ><span class="hidden sm:inline">Próximo</span
            ><ChevronRight class="size-4" aria-hidden="true"
          /></Button>
        </div>
      </template>
    </ModalView>
    <ConfirmarLimiteCartaoDialog
      :aviso="limiteCartao.aviso.value"
      @decisao="limiteCartao.responder"
    />
  </div>
</template>
