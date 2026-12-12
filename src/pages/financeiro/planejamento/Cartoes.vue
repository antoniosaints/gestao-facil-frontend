<script setup lang="ts">
import { formatFinancialMonth } from '@/utils/financialDate'

import Calendarpicker from '@/components/formulario/calendarpicker.vue'

import { includesSearchText } from '@/utils/searchText'

import { computed, onMounted, reactive, ref } from 'vue'
import {
  CreditCard,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  ReceiptText,
  Link2,
  RotateCw,
  Unlink,
  Check,
} from 'lucide-vue-next'
import { useToast } from 'vue-toastification'
import ModalView from '@/components/formulario/ModalView.vue'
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
const toast = useToast(),
  rows = ref<CartaoCredito[]>([]),
  search = ref(''),
  arquivados = ref(false)
const { loading, initialLoading, error, run } = useViewRequest()
const filtered = computed(() =>
  rows.value.filter(
    (c) =>
      (arquivados.value || c.ativo) &&
      includesSearchText(c.nome, search.value.toLocaleLowerCase()),
  ),
)
const total = computed(() => rows.value.reduce((n, c) => n + c.utilizado, 0))
const today = () => financialDatePayload(financialDateInput())
async function carregar() {
  await run(
    (signal) => repo.cartoes(signal),
    (data) => {
      rows.value = data
    },
  )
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
  invoicesOpen = ref(false),
  invoiceLoading = ref(false),
  invoiceError = ref(''),
  invoices = ref<Pagina<FaturaCartao>>({ items: [], page: 1, totalPages: 1, total: 0 })
async function faturas(c: CartaoCredito, page = 1) {
  selected.value = c
  invoicesOpen.value = true
  invoiceLoading.value = true
  invoiceError.value = ''
  try {
    invoices.value = await repo.faturas(c.id, page)
  } catch {
    invoiceError.value = 'Não foi possível carregar as faturas.'
  } finally {
    invoiceLoading.value = false
  }
}
const detailOpen = ref(false),
  detailLoading = ref(false),
  detailError = ref(''),
  detail = ref<FaturaDetalhe | null>(null),
  actionBusy = ref(false)
async function detalhes(id: number) {
  detailOpen.value = true
  detailLoading.value = true
  detailError.value = ''
  try {
    detail.value = await repo.fatura(id)
  } catch {
    detail.value = null
    detailError.value = 'Não foi possível carregar a fatura.'
  } finally {
    detailLoading.value = false
  }
}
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
  efetivarLancamentos: true,
})
let tentativa: { assinatura: string; chave: string } | null = null
function abrirPagamento(f: FaturaCartao, c: CartaoCredito) {
  paymentInvoice.value = f
  selected.value = c
  paymentError.value = ''
  Object.assign(payment, {
    contaFinanceiraId: c.contaPagamentoId,
    data: today(),
    efetivarLancamentos: true,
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
      efetivarLancamentos: payment.efetivarLancamentos,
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
    if (invoicesOpen.value && selected.value) await faturas(selected.value, invoices.value.page)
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
async function vincular(lancamentoId: number) {
  if (!selected.value || linkBusy.value) return
  linkBusy.value = true
  linkError.value = ''
  try {
    await repo.vincular(lancamentoId, selected.value.id)
    toast.success('Lançamento vinculado às faturas.')
    await disponiveis(available.value.page)
    await carregar()
  } catch (e: any) {
    linkError.value = e.response?.data?.message ?? 'Não foi possível vincular o lançamento.'
  } finally {
    linkBusy.value = false
  }
}
const saldoDaFatura = (f: FaturaCartao) => f.saldoDevedor ?? (f.paga ? 0 : f.valor)
const estado = (f: FaturaCartao) =>
  f.paga
    ? 'Paga'
    : (f.valorPago ?? 0) > 0 ? 'Parcialmente paga'
    : f.vencimento < today()
      ? 'Vencida'
      : f.fechamento <= today()
        ? 'Fechada'
        : 'Aberta'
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
    <Card
      ><CardContent class="flex flex-wrap items-center justify-between gap-3 p-4"
        ><div>
          <p class="text-xs text-muted-foreground">Faturas em aberto</p>
          <p class="whitespace-nowrap text-xl font-semibold tabular-nums sm:text-2xl">
            {{ formatCurrencyBR(total) }}
          </p>
        </div>
        <p class="max-w-xl text-sm text-muted-foreground">
          Vincule despesas novas ou já cadastradas. Cada parcela fica na fatura correspondente.
        </p></CardContent
      ></Card
    >
    <div class="flex flex-wrap items-center gap-3">
      <Input
        v-model="search"
        aria-label="Buscar cartão"
        placeholder="Buscar cartão..."
        class="w-full sm:max-w-sm"
      /><label class="flex items-center gap-2 text-sm"
        ><input v-model="arquivados" type="checkbox" />Mostrar arquivados</label
      >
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
                {{ c.bandeira || 'Cartão de crédito' }}{{ c.final ? ` · Final ${c.final}` : ''
                }}{{ !c.ativo ? ' · Arquivado' : '' }}
              </p>
            </div>
            <Button variant="ghost" size="icon" :aria-label="`Editar ${c.nome}`" @click="editar(c)"
              ><Pencil class="size-4"
            /></Button>
          </div>
          <div class="grid gap-2 text-sm">
            <div class="flex flex-wrap justify-between gap-1">
              <span class="text-muted-foreground">Em aberto</span
              ><span class="font-semibold tabular-nums">{{ formatCurrencyBR(c.utilizado) }}</span>
            </div>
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
                <span>Disponível {{ formatCurrencyBR(c.disponivel) }}</span
                ><span>Limite {{ formatCurrencyBR(c.limite) }}</span>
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
              c.faturas[0]
                ? `Próximo vencimento: ${formatFinancialDate(c.faturas[0].vencimento)}`
                : 'Nenhuma fatura em aberto.'
            }}
            <span
              v-if="c.faturas[0]?.lembrar"
              class="font-medium text-amber-600 dark:text-amber-400"
            >
              ·
              {{ c.faturas[0].vencimento < today() ? 'Fatura vencida' : 'Pagamento próximo' }}</span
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
    <ModalView
      v-model:open="invoicesOpen"
      :title="`Faturas · ${selected?.nome ?? ''}`"
      description="Histórico de faturas do cartão."
      size="2xl"
      ><div class="space-y-3 px-4">
        <Skeleton v-if="invoiceLoading" class="h-32" />
        <div v-else-if="invoiceError" role="alert" class="space-y-2 text-sm">
          <p>{{ invoiceError }}</p>
          <Button variant="outline" @click="selected && faturas(selected, invoices.page)"
            >Tentar novamente</Button
          >
        </div>
        <template v-else
          ><p v-if="!invoices.items.length" class="text-sm text-muted-foreground">
            As faturas aparecerão quando você vincular os lançamentos.
          </p>
          <div v-for="f in invoices.items" :key="f.id" class="space-y-2 rounded-lg border p-3">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p class="text-sm font-medium">Fatura {{ formatFinancialMonth(f.referencia) }} · {{ estado(f) }}</p>
                <p class="text-xs text-muted-foreground">
                  Vence {{ formatFinancialDate(f.vencimento) }} ·
                  {{ f._count?.parcelas ?? 0 }} parcela(s)
                </p>
              </div>
              <span class="whitespace-nowrap text-sm font-semibold tabular-nums">{{
                formatCurrencyBR(f.paga ? f.valor : saldoDaFatura(f))
              }}</span>
            </div>
            <p v-if="!f.paga && (f.valorPago ?? 0) > 0" class="text-xs text-muted-foreground">
              Total {{ formatCurrencyBR(f.valor) }} · Pago {{ formatCurrencyBR(f.valorPago ?? 0) }} · Restante {{ formatCurrencyBR(saldoDaFatura(f)) }}
            </p>
            <div class="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" @click="detalhes(f.id)">Ver detalhes</Button
              ><Button v-if="!f.paga" size="sm" @click="selected && abrirPagamento(f, selected)"
                >Pagar fatura</Button
              >
            </div>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <Button
              variant="outline"
              :disabled="invoices.page <= 1"
              @click="selected && faturas(selected, invoices.page - 1)"
              >Anterior</Button
            ><span class="text-xs">{{ invoices.page }} de {{ invoices.totalPages }}</span
            ><Button
              variant="outline"
              :disabled="invoices.page >= invoices.totalPages"
              @click="selected && faturas(selected, invoices.page + 1)"
              >Próximo</Button
            >
          </div></template
        >
      </div></ModalView
    >
    <ModalView
      v-model:open="detailOpen"
      :title="detail ? `Fatura ${formatFinancialMonth(detail.referencia)} · ${detail.cartao.nome}` : 'Detalhes da fatura'"
      description="Compras e parcelas vinculadas a esta fatura."
      size="2xl"
      ><div class="space-y-3 px-4">
        <Skeleton v-if="detailLoading" class="h-32" />
        <p v-else-if="detailError" role="alert" class="text-sm text-destructive">
          {{ detailError }}
        </p>
        <template v-else-if="detail"
          ><div class="space-y-1 rounded-lg border bg-muted/20 p-3">
            <p class="text-xl font-semibold tabular-nums">{{ formatCurrencyBR(detail.paga ? detail.valor : saldoDaFatura(detail)) }}</p>
            <p class="text-xs text-muted-foreground">
              Total {{ formatCurrencyBR(detail.valor) }} · Pago {{ formatCurrencyBR(detail.valorPago ?? 0) }} · Restante {{ formatCurrencyBR(saldoDaFatura(detail)) }}
            </p>
            <p class="text-xs text-muted-foreground">
              Fecha {{ formatFinancialDate(detail.fechamento) }} · Vence
              {{ formatFinancialDate(detail.vencimento) }} · {{ estado(detail) }}
            </p>
          </div>
          <div v-for="p in detail.parcelas" :key="p.id" class="space-y-2 rounded-lg border p-3">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <RouterLink
                :to="{ name: 'lancamentos-financeiro-detalhes', query: { id: p.lancamentoId } }"
                class="min-w-0 flex-1 break-words text-sm font-medium text-primary"
                >{{ p.descricao }}</RouterLink
              ><span class="whitespace-nowrap text-sm font-semibold tabular-nums">{{
                formatCurrencyBR(p.valor)
              }}</span>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-xs text-muted-foreground">
                Parcela {{ p.numero }} · {{ p.pagoIndividualmente ? 'Paga individualmente · abatida da fatura' : p.pago ? 'Efetivada' : 'Pendente' }}
              </p>
              <Button
                v-if="!detail.paga && !p.pago"
                variant="ghost"
                size="sm"
                :disabled="actionBusy"
                @click="desvincular(p.lancamentoId)"
                ><Unlink class="size-3" />Desvincular lançamento</Button
              >
            </div>
          </div>
          <div class="flex flex-wrap justify-end gap-2">
            <Button
              v-if="!detail.paga && detail.valor > 0"
              @click="abrirPagamento(detail, detail.cartao)"
              >Pagar fatura</Button
            ><Button
              v-if="detail.paga && detail.parcelas.some((p) => !p.pago)"
              :disabled="actionBusy"
              class="h-auto min-h-9 whitespace-normal"
              @click="efetivar"
              ><Check class="size-4" />Efetivar lançamentos desta fatura</Button
            >
          </div></template
        >
      </div></ModalView
    >
    <ModalView
      :open="paymentOpen"
      @update:open="
        (v) => {
          if (!paymentBusy) paymentOpen = v
        }
      "
      title="Pagar fatura"
      description="Registre o pagamento e escolha como tratar os lançamentos."
      size="lg"
      ><form class="space-y-4 px-4" @submit.prevent="pagar">
        <fieldset :disabled="paymentBusy" class="min-w-0 space-y-4">
          <div class="rounded-lg border bg-muted/20 p-3">
            <p class="text-sm">{{ selected?.nome }} · {{ formatFinancialMonth(paymentInvoice?.referencia) }}</p>
            <p class="mt-1 text-xs text-muted-foreground">Saldo restante da fatura</p>
            <p class="mt-1 text-xl font-semibold tabular-nums">
              {{ formatCurrencyBR(paymentInvoice ? saldoDaFatura(paymentInvoice) : 0) }}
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
          <label class="flex items-start gap-2 rounded-lg border p-3 text-sm"
            ><input
              v-model="payment.efetivarLancamentos"
              type="checkbox"
              class="mt-1 shrink-0"
            /><span class="min-w-0"
              >Efetivar todos os lançamentos desta fatura<span
                class="mt-1 block text-xs text-muted-foreground"
                >Marque para dar baixa nas parcelas vinculadas. Se desmarcar, você poderá
                efetivá-las depois pela fatura, sem registrar um novo pagamento.</span
              ></span
            ></label
          >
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
                formatCurrencyBR(l.valorTotal)
              }}</span>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="min-w-0 space-y-1">
                <span class="inline-flex rounded-md bg-muted px-2 py-0.5 text-xs font-medium">{{
                  l._count.parcelas === 1 ? 'Compra única' : `${l._count.parcelas} parcelas`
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
  </div>
</template>
