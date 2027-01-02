<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { AppTooltip } from '@/components/ui/tooltip'
import EntityLink from '@/components/navigation/EntityLink.vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { addDays } from 'date-fns'
import { useToast } from 'vue-toastification'
import {
  BadgeCheck,
  BanknoteArrowDown,
  CircleDollarSign,
  CircleX,
  Copy,
  FileClock,
  FileText,
  FlagTriangleRight,
  Inbox,
  Loader,
  MessageCircleMore,
  MoreVertical,
  Package,
  PenLine,
  Printer,
  RefreshCcw,
  ReceiptText,
  ShieldCheck,
  Trash2,
  Undo2,
} from 'lucide-vue-next'

import ModalView from '@/components/formulario/ModalView.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import { useConfirm } from '@/composables/useConfirm'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { VendaRepository } from '@/repositories/venda-repository'
import { useCobrancasFinanceirasStore } from '@/stores/lancamentos/useCobrancas'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { useUiStore } from '@/stores/ui/uiStore'
import { useVendasStore } from '@/stores/vendas/useVenda'
import { resolveFileUrl } from '@/utils/fileUrl'
import { formatPaymentMethodLabel, formatParcelaLabel } from '@/utils/formatters'
import FormularioEfertivar from '@/pages/financeiro/lancamentos/modais/FormularioEfertivar.vue'
import VendaNotasFiscais from './VendaNotasFiscais.vue'
import FiscalDocumentDetails from '@/pages/notas-fiscais/FiscalDocumentDetails.vue'
import {
  deletarVenda,
  editarVenda,
  enviarComprovanteVenda,
  gerarCupomVenda,
  openModalFaturarVenda,
} from '../ActionsVendas'

type BadgeColor =
  | 'cyan'
  | 'yellow'
  | 'gray'
  | 'violet'
  | 'purple'
  | 'green'
  | 'emerald'
  | 'orange'
  | 'red'
  | 'blue'

/// Faturar, editar, comprovante e cobrança abrem modais que pertencem à tela
/// hospedeira. A tela declara o que monta para não sobrar botão que não faz nada
/// — as demais ações (cupom, impressão, estorno, exclusão) são autossuficientes.
type AcaoHost = 'faturar' | 'editar' | 'comprovante' | 'cobranca'

const props = withDefaults(defineProps<{ acoesHost?: AcaoHost[] }>(), { acoesHost: () => [] })

function hostSuporta(acao: AcaoHost) {
  return props.acoesHost.includes(acao)
}

const store = useVendasStore()
onBeforeUnmount(() => store.fecharDetalhes?.())
const storeCobranca = useCobrancasFinanceirasStore()
const storeLancamentos = useLancamentosStore()
const uiStore = useUiStore()
const toast = useToast()

const financeiroAberto = ref(false)
watch([() => store.openModalDetalhes, () => store.venda?.id], () => {
  financeiroAberto.value = false
})

const venda = computed(() => store.venda ?? null)
const itens = computed(() => venda.value?.ItensVendas ?? [])
const cobrancas = computed(() => venda.value?.CobrancasFinanceiras ?? [])
const lancamentosFinanceiros = computed(() => venda.value?.LancamentoFinanceiro || [])
const fiscalAtivo = computed(() => uiStore.hasActiveModule('notas-fiscais'))

async function atualizarNotasFiscais() {
  store.updateTable()
  if (store.openModalDetalhes) await recarregar()
}

const subtotal = computed(() =>
  itens.value.reduce(
    (acc, item) => acc + Number(item.quantidade || 0) * Number(item.valor || 0),
    0,
  ),
)
const desconto = computed(() => Number(venda.value?.desconto || 0))
const total = computed(() => subtotal.value - desconto.value)
const quantidadeItens = computed(() =>
  itens.value.reduce((acc, item) => acc + Number(item.quantidade || 0), 0),
)
const tipoItens = computed(() => {
  if (itens.value.length === 1) return itens.value[0]?.servico ? 'serviço' : 'produto'
  return itens.value.some((item) => item.servico) ? 'itens' : 'produtos'
})
const percentualDesconto = computed(() =>
  subtotal.value > 0 ? (desconto.value / subtotal.value) * 100 : 0,
)

const isFaturada = computed(() => venda.value?.status === 'FATURADO')

// Venda faturada é um registro fechado: editar refaria itens e estoque já baixados,
// e cobrar de novo duplicaria o recebimento. O caminho é estornar antes.
const podeEditar = computed(() => hostSuporta('editar') && !isFaturada.value)
const podeCobrar = computed(
  () => hostSuporta('cobranca') && uiStore.canCreateCharge && !isFaturada.value,
)
const metodoPagamento = computed(() => {
  const pagamento = venda.value?.PagamentoVendas
  if (!pagamento) return null

  const detalhes = Array.isArray(pagamento.detalhes) ? pagamento.detalhes : []
  if (detalhes.length) {
    return [...new Set(detalhes.map((item) => formatPaymentMethodLabel(item.metodo)))].join(' + ')
  }

  return pagamento.metodo ? formatPaymentMethodLabel(pagamento.metodo) : null
})

// Mesmo mapeamento de cor/ícone da coluna de status da tabela de vendas.
const statusMeta = computed((): { label: string; color: BadgeColor; icon: typeof FileClock } => {
  switch (venda.value?.status) {
    case 'PENDENTE':
      return { label: 'Pendente', color: 'yellow', icon: FileClock }
    case 'CANCELADO':
      return { label: 'Cancelado', color: 'red', icon: CircleX }
    case 'FINALIZADO':
      return { label: 'Finalizado', color: 'purple', icon: BadgeCheck }
    case 'ANDAMENTO':
      return { label: 'Em andamento', color: 'blue', icon: Loader }
    case 'FATURADO':
      return { label: 'Faturado', color: 'green', icon: BanknoteArrowDown }
    default:
      return { label: venda.value?.status || 'Sem status', color: 'gray', icon: FlagTriangleRight }
  }
})

// A garantia só faz sentido quando há prazo E data de venda válida.
const garantiaLabel = computed(() => {
  const dias = Number(venda.value?.garantia || 0)
  if (!dias) return 'Sem garantia'

  const base = venda.value?.data ? new Date(venda.value.data) : null
  if (!base || Number.isNaN(base.getTime())) return `${dias} dia(s)`

  return `${dias} dia(s) • até ${addDays(base, dias).toLocaleDateString('pt-BR')}`
})

function formatDate(value?: Date | string | null, comHora = false) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return comHora ? date.toLocaleString('pt-BR') : date.toLocaleDateString('pt-BR')
}

function getItemMeta(item: any) {
  return item.servico
    ? { label: 'Serviço', color: 'yellow' as BadgeColor, icon: ShieldCheck }
    : { label: 'Produto', color: 'emerald' as BadgeColor, icon: Package }
}

function getComboComponents(item: any) {
  return (
    venda.value?.ComboSaidas?.find((combo) => combo.nomeSnapshot === item.itemName)?.componentes ||
    []
  )
}

function getParcelasPendentes(lancamento: any) {
  const parcelas = Array.isArray(lancamento.parcelas) ? lancamento.parcelas : []
  const pendentes = parcelas.filter((parcela: any) => !parcela.pago)
  return pendentes.length ? pendentes : parcelas
}

function copiarUid() {
  navigator.clipboard.writeText(venda.value?.Uid ?? '')
  toast.success('ID da venda copiado.')
}

async function recarregar() {
  if (!store.idMutation) return
  await store.openDetalhes(store.idMutation)
}

function abrirCobranca() {
  if (!venda.value?.id) return
  storeCobranca.openSave({ id: venda.value.id, tipo: 'venda', valor: total.value })
}

function efetivarParcelaFinanceira(parcela: any, lancamento?: any) {
  if (!parcela?.id) return
  storeLancamentos.idMutation = Number(parcela.id)
  storeLancamentos.cartaoParcelaEfetivar = parcela.cartaoVinculo?.fatura ?? null
  storeLancamentos.valorParcelaEfetivar = Number(parcela.valor || 0)
  storeLancamentos.contaFinanceiraParcelaEfetivar =
    lancamento?.contasFinanceiroId ?? parcela.contaFinanceira ?? null
  storeLancamentos.openModalEfetivar = true
}

async function excluirLancamentoFinanceiro(id?: number) {
  if (!id) return

  const confirmado = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Excluir lançamento financeiro',
    message: 'Deseja excluir o lançamento financeiro vinculado a esta venda?',
    confirmText: 'Sim, excluir',
  })

  if (!confirmado) return

  try {
    await LancamentosRepository.remove(id)
    toast.success('Lançamento financeiro excluído com sucesso')
    store.updateTable()
    await recarregar()
  } catch (error: any) {
    console.error(error)
    toast.error(error?.response?.data?.message || 'Erro ao excluir o lançamento financeiro')
  }
}

function faturar() {
  if (!venda.value?.id) return
  store.openModalDetalhes = false
  openModalFaturarVenda(venda.value.id)
}

async function estornar() {
  if (!venda.value?.id) return

  const confirmado = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Estornar venda',
    message: 'O faturamento será desfeito e a venda volta para pendente. Deseja continuar?',
    confirmText: 'Sim, estornar',
  })

  if (!confirmado) return

  try {
    await VendaRepository.estornar(venda.value.id)
    toast.success('Venda estornada com sucesso')
    store.updateTable()
    await recarregar()
  } catch (error: any) {
    console.error(error)
    toast.error(error?.response?.data?.message || 'Erro ao estornar a venda')
  }
}

async function editar() {
  if (!venda.value?.id) return
  const id = venda.value.id
  store.openModalDetalhes = false
  await editarVenda(id)
}

async function imprimirCupom() {
  if (!venda.value?.id) return
  try {
    await VendaRepository.printCupom(venda.value.id)
    toast.success('Cupom enviado para impressão.')
  } catch (error: any) {
    console.error(error)
    toast.error(error?.response?.data?.message || 'Erro ao imprimir o cupom.')
  }
}

function enviarComprovante() {
  if (!venda.value) return
  enviarComprovanteVenda(venda.value as any)
}

async function excluir() {
  if (!venda.value?.id) return
  const id = venda.value.id
  await deletarVenda(id)
  store.openModalDetalhes = false
}

watch(() => storeCobranca.filters.update, recarregar)
</script>

<template>
  <ModalView
    v-model:open="store.openModalDetalhes"
    size="2xl"
    title="Detalhes da venda"
    content-class="gap-0"
    header-class="shrink-0 px-4 pt-5 text-left sm:px-6"
    body-class="overflow-y-auto overscroll-contain px-4 py-5 sm:px-6"
  >
    <template #title>
      <span class="flex flex-wrap items-center gap-3 text-lg font-semibold">
        Detalhes da venda
        <BadgeCell
          v-if="venda"
          :label="statusMeta.label"
          :color="statusMeta.color"
          :icon="statusMeta.icon"
          :capitalize="false"
          size="sm"
        />
      </span>
    </template>
    <template v-if="venda" #description>
      <span class="flex flex-wrap items-center gap-x-3 pt-1 text-xs">
        <AppTooltip text="Copiar ID">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 py-1 hover:text-primary"

            aria-label="Copiar ID da venda"
            @click="copiarUid"
          >
            {{ venda.Uid || venda.id }} <Copy class="size-3.5" />
          </button>
        </AppTooltip>
        {{ formatDate(venda.data, true) }}
        <span v-if="!isFaturada && venda.status !== 'CANCELADO'">Aguardando faturamento</span>
      </span>
    </template>
    <div v-if="venda" class="min-w-0 text-sm tabular-nums">
      <dl class="grid grid-cols-2 items-center gap-3 rounded-xl bg-muted/50 p-4 sm:grid-cols-3">
        <div class="col-span-2 sm:col-span-1">
          <dt class="text-xs text-muted-foreground">Total da venda</dt>
          <dd class="text-2xl font-semibold tracking-tight">{{ privateCurrency(total) }}</dd>
        </div>
        <div>
          <dt class="text-xs text-muted-foreground">Pagamento</dt>
          <dd class="mt-1 break-words font-medium">{{ metodoPagamento || 'Não informado' }}</dd>
        </div>
        <div>
          <dt class="text-xs text-muted-foreground">Garantia</dt>
          <dd class="mt-1 font-medium">{{ garantiaLabel }}</dd>
        </div>
      </dl>
      <div class="mb-4 flex gap-6 border-b">
        <button
          type="button"
          v-for="(label, i) in ['Resumo', 'Financeiro']"
          :key="label"
          :aria-pressed="financeiroAberto === (i === 1)"
          @click="financeiroAberto = i === 1"
          class="border-b-2 px-1 pb-3 pt-5 font-medium transition-colors"
          :class="
            financeiroAberto === (i === 1)
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          "
        >
          {{ label }}
        </button>
      </div>
      <div v-show="!financeiroAberto" class="grid min-w-0 gap-5">
        <dl class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <dt class="text-xs text-muted-foreground">Cliente</dt>
            <dd class="mt-1 break-words font-medium">
              <EntityLink
                kind="cliente" client-tab="vendas"
                :record-id="venda.clienteId ?? venda.cliente?.id"
                :label="venda.cliente?.nome || 'Não informado'"
              />
            </dd>
          </div>
          <div>
            <dt class="text-xs text-muted-foreground">Vendedor</dt>
            <dd class="mt-1 break-words font-medium">
              {{ venda.vendedor?.nome || 'Não informado' }}
            </dd>
          </div>
        </dl>
        <VendaNotasFiscais
          v-if="fiscalAtivo && store.openModalDetalhes"
          :notes="venda.NotaFiscals || []"
          @open-detail="store.openNotaFiscal($event, 'acompanhamento')"
          @changed="atualizarNotasFiscais"
        />

        <section class="min-w-0">
          <div class="mb-3 flex items-center gap-2">
            <h3 class="text-sm font-semibold">Itens da venda</h3>
            <span class="ml-auto text-right text-xs text-muted-foreground">
              {{ itens.length }} {{ tipoItens }} · {{ quantidadeItens }}
              {{ quantidadeItens === 1 ? 'unidade' : 'unidades' }}
            </span>
          </div>

          <div
            v-if="!itens.length"
            class="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground"
          >
            <Inbox class="h-8 w-8 opacity-50" />
            Nenhum item registrado nesta venda.
          </div>

          <template v-else>
            <div class="overflow-hidden rounded-lg border">
              <div
                v-for="(item, index) in itens"
                :key="item.id ?? index"
                class="flex items-center justify-between gap-3 border-b bg-background p-3 text-sm last:border-b-0"
              >
                <div class="flex min-w-0 items-center gap-3">
                  <Popover v-if="item.produto?.imagem">
                    <PopoverTrigger as-child>
                      <button
                        type="button"
                        class="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg border bg-muted/40 transition hover:ring-2 hover:ring-primary/40"
                        v-tooltip="'Ver imagem'"
                      >
                        <img
                          :src="resolveFileUrl(item.produto.imagem)"
                          :alt="item.produto?.nome || 'Produto'"
                          class="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent side="right" align="start" class="w-auto p-1.5">
                      <img
                        :src="resolveFileUrl(item.produto.imagem)"
                        :alt="item.produto?.nome || 'Produto'"
                        class="h-56 w-56 rounded-md object-contain"
                      />
                      <p
                        class="mt-1 max-w-56 truncate px-1 pb-0.5 text-center text-xs text-muted-foreground"
                      >
                        {{ item.produto?.nome }}
                      </p>
                    </PopoverContent>
                  </Popover>
                  <div
                    v-else
                    class="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg border bg-muted/40"
                  >
                    <component :is="getItemMeta(item).icon" class="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div class="min-w-0">
                    <p class="break-words font-medium">
                      <EntityLink
                        kind="produto"
                        :record-id="item.produto?.produtoBaseId"
                        :label="item.produto?.nome || item.servico?.nome || item.itemName || 'Item'"
                        :variant-id="item.produto?.id"
                      />
                    </p>
                    <p class="text-xs tabular-nums text-muted-foreground">
                      {{ item.quantidade }} x {{ privateCurrency(Number(item.valor || 0)) }}
                    </p>
                    <div
                      v-if="getComboComponents(item).length"
                      class="mt-1 space-y-0.5 text-[11px] text-muted-foreground"
                    >
                      <p v-for="component in getComboComponents(item)" :key="component.id">
                        {{ component.quantidadePorCombo }}x {{ component.nomeSnapshot }}
                      </p>
                    </div>
                  </div>
                </div>
                <strong class="shrink-0 tabular-nums">
                  {{ privateCurrency(Number(item.quantidade || 0) * Number(item.valor || 0)) }}
                </strong>
              </div>
            </div>
          </template>
          <dl
            v-if="itens.length || desconto"
            class="mt-3 flex flex-wrap justify-end gap-x-6 gap-y-1 text-xs text-muted-foreground"
          >
            <div class="flex gap-1.5">
              <dt>Subtotal</dt>
              <dd>{{ privateCurrency(subtotal) }}</dd>
            </div>
            <div class="flex gap-1.5">
              <dt>
                Desconto<span v-if="desconto > 0">
                  ({{ percentualDesconto.toFixed(1).replace('.', ',') }}%)</span
                >
              </dt>
              <dd>{{ desconto > 0 ? '− ' : '' }}{{ privateCurrency(desconto) }}</dd>
            </div>
          </dl>
        </section>
        <section v-if="venda.observacoes">
          <h3 class="mb-1 font-semibold">Observações</h3>
          <p class="whitespace-pre-wrap break-words text-muted-foreground">
            {{ venda.observacoes }}
          </p>
        </section>
      </div>
      <div v-show="financeiroAberto" class="grid min-w-0 gap-5">
        <!-- Cobranças -->
        <section class="min-w-0">
          <div class="mb-3 flex items-center gap-2">
            <CircleDollarSign class="h-4 w-4 shrink-0 text-primary" />
            <h3 class="text-sm font-semibold">Cobranças</h3>
            <Badge variant="outline" class="ml-auto tabular-nums">{{ cobrancas.length }}</Badge>
          </div>

          <div v-if="cobrancas.length" class="grid gap-2">
            <div
              v-for="cobranca in cobrancas"
              :key="cobranca.id"
              class="flex items-start justify-between gap-3 rounded-lg border bg-background px-3 py-2.5"
            >
              <div class="min-w-0">
                <p class="text-sm font-semibold tabular-nums">
                  {{ privateCurrency(Number(cobranca.valor || 0)) }}
                </p>
                <p class="truncate text-[11px] text-muted-foreground">
                  {{ cobranca.gateway }} • {{ cobranca.status }}
                </p>
              </div>
              <a
                v-if="cobranca.externalLink"
                :href="cobranca.externalLink"
                target="_blank"
                class="shrink-0 text-xs text-blue-600 hover:underline dark:text-blue-400"
              >
                Abrir
              </a>
            </div>
          </div>

          <div
            v-else
            class="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground"
          >
            <Inbox class="h-8 w-8 opacity-50" />
            Nenhuma cobrança gerada para esta venda.
          </div>

          <Button
            v-if="podeCobrar"
            type="button"
            variant="outline"
            size="sm"
            class="mt-3 w-full"
            @click="abrirCobranca"
          >
            <CircleDollarSign class="h-4 w-4 text-emerald-500" /> Gerar cobrança
          </Button>
          <p
            v-else-if="isFaturada && hostSuporta('cobranca')"
            class="mt-3 text-center text-[11px] text-muted-foreground"
          >
            Venda já faturada — estorne o faturamento para gerar uma nova cobrança.
          </p>
        </section>

        <!-- Financeiro vinculado -->
        <section class="min-w-0">
          <div class="mb-3 flex items-center gap-2">
            <ReceiptText class="h-4 w-4 shrink-0 text-primary" />
            <h3 class="text-sm font-semibold">Lançamentos financeiros</h3>
            <Badge variant="outline" class="ml-auto tabular-nums">{{
              lancamentosFinanceiros.length
            }}</Badge>
          </div>

          <div v-if="lancamentosFinanceiros.length" class="grid gap-2">
            <div
              v-for="lancamento in lancamentosFinanceiros"
              :key="lancamento.id"
              class="min-w-0 rounded-lg border bg-background px-3 py-2.5"
            >
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="truncate text-sm font-medium">
                    <EntityLink
                      kind="lancamento"
                      :record-id="lancamento.id"
                      :label="lancamento.descricao || `Lançamento #${lancamento.id}`"
                    />
                  </p>
                  <p class="text-xs font-semibold tabular-nums text-muted-foreground">
                    {{ privateCurrency(Number(lancamento.valorTotal || 0)) }}
                  </p>
                </div>
                <div class="flex shrink-0 items-center gap-1 self-end sm:self-auto">
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    class="h-8 w-8 text-rose-600 hover:text-rose-700"
                    aria-label="Excluir lançamento"
                    v-tooltip="'Excluir lançamento'"
                    @click="excluirLancamentoFinanceiro(lancamento.id)"
                  >
                    <Trash2 class="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div
                v-if="getParcelasPendentes(lancamento).length"
                class="mt-2 space-y-1 border-t pt-2"
              >
                <div
                  v-for="parcela in getParcelasPendentes(lancamento)"
                  :key="parcela.id"
                  class="flex flex-col gap-1.5 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between"
                >
                  <span class="min-w-0"
                    >{{
                      formatParcelaLabel(parcela.numero, lancamento.parcelas?.length, 'numero')
                    }}
                    • vence {{ formatDate(parcela.vencimento) }}</span
                  >
                  <div class="flex shrink-0 items-center justify-between gap-1.5 sm:justify-end">
                    <span class="tabular-nums">{{
                      privateCurrency(Number(parcela.valor || 0))
                    }}</span>
                    <Button
                      v-if="!parcela.pago"
                      type="button"
                      size="sm"
                      class="h-7 gap-1 px-2 text-white"
                      @click="efetivarParcelaFinanceira(parcela, lancamento)"
                    >
                      <BadgeCheck class="h-3.5 w-3.5" />
                      {{ lancamento.tipo === 'DESPESA' ? 'Pagar' : 'Receber' }}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            v-else
            class="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground"
          >
            <Inbox class="h-8 w-8 opacity-50" />
            Nenhum lançamento financeiro vinculado.
          </div>
        </section>
      </div>
    </div>

    <div
      v-else
      class="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-muted-foreground"
    >
      <Inbox class="h-8 w-8 opacity-50" />
      Não foi possível carregar os dados desta venda.
    </div>

    <template v-if="venda" #footer>
      <div class="flex items-center justify-between gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button type="button" variant="outline" class="px-2 sm:px-4">
              <MoreVertical class="h-4 w-4" /> Mais ações
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-56">
            <DropdownMenuItem v-if="podeEditar" @click="editar">
              <PenLine class="mr-2 h-4 w-4 text-violet-500" /> Editar venda
            </DropdownMenuItem>
            <DropdownMenuItem @click="imprimirCupom">
              <Printer class="mr-2 h-4 w-4 text-blue-500" /> Imprimir cupom
            </DropdownMenuItem>
            <DropdownMenuItem v-if="hostSuporta('comprovante')" @click="enviarComprovante">
              <MessageCircleMore class="mr-2 h-4 w-4 text-emerald-500" /> Enviar comprovante
            </DropdownMenuItem>
            <DropdownMenuItem v-if="podeCobrar" @click="abrirCobranca">
              <CircleDollarSign class="mr-2 h-4 w-4 text-emerald-500" /> Gerar cobrança
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem @click="recarregar">
              <RefreshCcw class="mr-2 h-4 w-4 text-cyan-500" /> Atualizar dados
            </DropdownMenuItem>
            <DropdownMenuItem
              v-if="isFaturada"
              class="text-red-600 focus:text-red-600"
              @click="estornar"
            >
              <Undo2 class="mr-2 h-4 w-4" /> Estornar venda
            </DropdownMenuItem>
            <DropdownMenuItem v-else class="text-red-600 focus:text-red-600" @click="excluir">
              <Trash2 class="mr-2 h-4 w-4" /> Excluir venda
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <div class="flex flex-wrap gap-2">
          <Button
            type="button"
            :variant="!isFaturada && hostSuporta('faturar') ? 'outline' : 'default'"
            @click="gerarCupomVenda(venda.id!)"
          >
            <FileText /> Cupom
          </Button>
          <Button v-if="!isFaturada && hostSuporta('faturar')" type="button" @click="faturar">
            <ReceiptText /> Faturar
          </Button>
        </div>
      </div>
    </template>
    <FormularioEfertivar @success="recarregar" />
  </ModalView>
  <FiscalDocumentDetails
    v-if="fiscalAtivo"
    v-model:open="store.openModalNotaFiscal"
    :document-id="store.notaFiscalId"
    :initial-view="store.notaFiscalView"
    @changed="atualizarNotasFiscais"
  />
</template>
