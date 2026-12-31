<script setup lang="ts">
import { maskMonetaryText, formatPrivateCurrency as formatCurrencyBR } from '@/utils/monetaryVisibility'

import MonetaryVisibilityToggle from '@/components/financeiro/MonetaryVisibilityToggle.vue'

import { AppTooltip } from '@/components/ui/tooltip'
import FilterCount from '@/components/formulario/FilterCount.vue'

import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'
import { countActiveFilters } from '@/utils/filterFeedback'

import { isFinancialPlanningActive } from '@/layouts/moduleAccess'
import PlanejamentoResumoCard from '@/components/financeiro/PlanejamentoResumoCard.vue'
import MobileBottomBar from '@/components/mobile/MobileBottomBar.vue'
import { useViewRequest } from '@/composables/useViewRequest'
import RefreshFeedback from '@/components/feedback/RefreshFeedback.vue'

import { financialDateInput, financialDatePayload, formatFinancialDate } from '@/utils/financialDate'
import { computed, onMounted, ref } from 'vue'
import { endOfMonth, startOfMonth, startOfDay, endOfDay, subDays, subMonths } from 'date-fns'
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  ChartBar,
  CalendarRange,
  CircleCheckBig,
  Filter,
  HandCoins,
  Landmark,
  RefreshCw,
  RotateCw,
  ReceiptText,
  Search,
  Tags,
  TrendingDown,
  TrendingUp,
  Undo2,
  Wallet,
  X,
} from 'lucide-vue-next'
import { useToast } from 'vue-toastification'

import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import BarChart from '@/components/graficos/BarChart.vue'
import LineChart from '@/components/graficos/LineChart.vue'
import AjudaIndicador from '@/components/dashboard/AjudaIndicador.vue'
import { ajudaFinanceira } from '@/components/dashboard/ajudaFinanceira'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'

import { optionsChartBarDefault, optionsChartLine } from '@/composables/useChartOptions'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { AssinaturaPagarRepository, type AssinaturaPagarListItem } from '@/repositories/assinatura-pagar-repository'
import type { CategoriaFinanceiro, ContasFinanceiro } from '@/types/schemas'
import { useUiStore } from '@/stores/ui/uiStore'

import { resolveFileUrl } from '@/utils/fileUrl'
import { goBack, goTo } from '@/hooks/links'
import ModalView from '@/components/formulario/ModalView.vue'
import { useSocketEvent } from '@/composables/useSocketEvent'
import { useContasFinanceirasStore } from '@/stores/lancamentos/useContasFinanceiras'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import ModalConta from '@/pages/financeiro/contas/ModalConta.vue'
import ContaActions from '@/pages/financeiro/contas/tabela/Actions.vue'
import FormularioEfertivar from './modais/FormularioEfertivar.vue'

type DashboardFinanceiroResponse = {
  data: {
    cards: {
      saldoAtual: number
      saldoPrevisto: number
      receitasRealizadas: number
      despesasRealizadas: number
      receitasPrevistas: number
      despesasPrevistas: number
      aReceberPendente: number
      aPagarPendente: number
      atrasadoReceber: number
      atrasadoPagar: number
    }
    graficos: {
      fluxo: { labels: string[]; datasets: any[] }
      categorias: { labels: string[]; datasets: any[] }
      status: { labels: string[]; datasets: any[] }
    }
    contas: Array<{
      contaId: number
      conta: string
      icone: string | null
      corDestaque: string | null
      saldoInicial: number
      ignorarNosCalculos?: boolean
      saldoAtual: number
      saldoPrevisto: number
      pendenteReceber: number
      pendentePagar: number
    }>
    assinaturasPagar: {
      totalPrevistoPeriodo: number
      proximas: Array<{
        id: number
        Uid: string
        nomeServico: string
        valor: number
        proximoVencimento: string
        status: string
        gerarFinanceiro: boolean
        icone?: string | null
        corDestaque?: string | null
        atrasada: boolean
      }>
      vencidas: Array<{
        id: number
        Uid: string
        nomeServico: string
        valor: number
        proximoVencimento: string
        status: string
        gerarFinanceiro: boolean
        icone?: string | null
        corDestaque?: string | null
        atrasada: boolean
      }>
    }
  }
}

type FiltroTipo = 'TODOS' | 'RECEITA' | 'DESPESA'

const toast = useToast()
const uiStore = useUiStore()
const caixinhasVisiveis = computed(() => isFinancialPlanningActive('caixinhas', uiStore))
const cartoesVisiveis = computed(() => isFinancialPlanningActive('cartoes', uiStore))
const contasFinanceirasStore = useContasFinanceirasStore()
const lancamentosStore = useLancamentosStore()

const { loading, initialLoading, error: loadError, hasLoaded, run } = useViewRequest()
const openModalFiltros = ref(false)
const filtroPeriodo = ref<[Date, Date]>([startOfMonth(financialDateInput()), endOfMonth(financialDateInput())])
const presetAtivo = ref<string>('month')
const contas = ref<ContasFinanceiro[]>([])
const categorias = ref<CategoriaFinanceiro[]>([])
type AssinaturaDashboardItem = DashboardFinanceiroResponse['data']['assinaturasPagar']['proximas'][number]
const assinaturaSelecionada = ref<AssinaturaDashboardItem | null>(null)
const detalhesAssinaturaSelecionada = ref<AssinaturaPagarListItem | null>(null)
const assinaturaActionOpen = ref(false)
const processandoAssinatura = ref(false)
const carregandoSituacaoAssinatura = ref(false)

const presets = [
  { key: 'today', label: 'Hoje' },
  { key: '7d', label: '7 dias' },
  { key: '30d', label: '30 dias' },
  { key: 'month', label: 'Este mês' },
  { key: 'last-month', label: 'Mês passado' },
]

const filtros = ref<{
  search: string
  tipo: FiltroTipo
  contaFinanceiraId: string
  categoriaId: string
}>({
  search: '',
  tipo: 'TODOS',
  contaFinanceiraId: 'all',
  categoriaId: 'all',
})

const cards = ref<DashboardFinanceiroResponse['data']['cards']>({
  saldoAtual: 0,
  saldoPrevisto: 0,
  receitasRealizadas: 0,
  despesasRealizadas: 0,
  receitasPrevistas: 0,
  despesasPrevistas: 0,
  aReceberPendente: 0,
  aPagarPendente: 0,
  atrasadoReceber: 0,
  atrasadoPagar: 0,
})
const fluxoChart = ref<any>({ labels: [], datasets: [] })
const categoriasChart = ref<any>({ labels: [], datasets: [] })
const statusChart = ref<any>({ labels: [], datasets: [] })
const contasResumo = ref<DashboardFinanceiroResponse['data']['contas']>([])
const assinaturasPagarResumo = ref<DashboardFinanceiroResponse['data']['assinaturasPagar']>({
  totalPrevistoPeriodo: 0,
  proximas: [],
  vencidas: [],
})

/// O Calendarpicker em modo range emite também o estado intermediário com uma
/// única data, então o intervalo é sempre lido com fallback para o mês atual.
function getIntervaloSelecionado(): [Date, Date] {
  const inicio = filtroPeriodo.value?.[0] ?? startOfMonth(financialDateInput())
  const fim = filtroPeriodo.value?.[1] ?? endOfMonth(financialDateInput())
  return [inicio, fim]
}

function getPeriodoSelecionado() {
  const [inicio, fim] = getIntervaloSelecionado()
  return { inicio: financialDatePayload(inicio), fim: financialDatePayload(fim) }
}

function getRequestFilters() {
  const { inicio, fim } = getPeriodoSelecionado()

  return {
    inicio,
    fim,
    search: filtros.value.search.trim() || undefined,
    tipo: filtros.value.tipo,
    contaFinanceiraId:
      filtros.value.contaFinanceiraId !== 'all' ? Number(filtros.value.contaFinanceiraId) : null,
    categoriaId: filtros.value.categoriaId !== 'all' ? Number(filtros.value.categoriaId) : null,
  }
}

async function carregarFiltros() {
  try {
    const [responseContas, responseCategorias] = await Promise.all([
      LancamentosRepository.listarContas(),
      LancamentosRepository.listarCategorias(),
    ])

    contas.value = responseContas.data ?? []
    categorias.value = responseCategorias.data ?? []
  } catch (error) {
    console.error(error)
    toast.warning('Não foi possível carregar os filtros do painel financeiro.')
  }
}

async function carregarDashboard(showFeedback = false) {
  const success = await run(
    (signal) => LancamentosRepository.getDashboardVisaoGeral(getRequestFilters(), signal) as Promise<DashboardFinanceiroResponse>,
    (response) => {
    cards.value = response.data.cards
    fluxoChart.value = {
      labels: [...(response.data.graficos.fluxo.labels || [])],
      datasets: [...(response.data.graficos.fluxo.datasets || [])],
    }
    categoriasChart.value = {
      labels: [...(response.data.graficos.categorias.labels || [])],
      datasets: [...(response.data.graficos.categorias.datasets || [])],
    }
    statusChart.value = {
      labels: [...(response.data.graficos.status.labels || [])],
      datasets: [...(response.data.graficos.status.datasets || [])],
    }
    contasResumo.value = response.data.contas || []
    assinaturasPagarResumo.value = response.data.assinaturasPagar || {
      totalPrevistoPeriodo: 0,
      proximas: [],
      vencidas: [],
    }

    },
  )
  if (success && showFeedback) toast.info('Painel financeiro atualizado!')
}

function resolvePeriodoPreset(preset: string): [Date, Date] | null {
  const now = financialDateInput()

  if (preset === 'today') return [startOfDay(now), endOfDay(now)]
  if (preset === '7d') return [startOfDay(subDays(now, 6)), endOfDay(now)]
  if (preset === '30d') return [startOfDay(subDays(now, 29)), endOfDay(now)]
  if (preset === 'month') return [startOfMonth(now), endOfMonth(now)]
  if (preset === 'last-month') {
    const mesPassado = subMonths(now, 1)
    return [startOfMonth(mesPassado), endOfMonth(mesPassado)]
  }

  return null
}

/// Mantém o chip do header coerente com o intervalo escolhido no calendário:
/// se a data bater com um preset conhecido ele fica marcado, senão vira "custom".
function sincronizarPresetAtivo() {
  const [inicio, fim] = getIntervaloSelecionado()
  const encontrado = presets.find((preset) => {
    const intervalo = resolvePeriodoPreset(preset.key)
    if (!intervalo) return false
    return (
      startOfDay(intervalo[0]).getTime() === startOfDay(inicio).getTime() &&
      startOfDay(intervalo[1]).getTime() === startOfDay(fim).getTime()
    )
  })

  presetAtivo.value = encontrado?.key ?? 'custom'
}

function clearFilters(reload = true) {
  filtros.value = {
    search: '',
    tipo: 'TODOS',
    contaFinanceiraId: 'all',
    categoriaId: 'all',
  }
  filtroPeriodo.value = [startOfMonth(financialDateInput()), endOfMonth(financialDateInput())]
  presetAtivo.value = 'month'

  if (reload) {
    carregarDashboard(true)
  }
}

function applyFilters() {
  sincronizarPresetAtivo()
  openModalFiltros.value = false
  carregarDashboard(true)
}

function applyPreset(preset: string) {
  const intervalo = resolvePeriodoPreset(preset)
  if (!intervalo) return

  presetAtivo.value = preset
  filtroPeriodo.value = intervalo
  carregarDashboard(true)
}

function aplicarTipo(tipo: FiltroTipo) {
  filtros.value.tipo = tipo
  carregarDashboard(true)
}

function getContaNomeById(id: string) {
  return contas.value.find((conta) => String(conta.id) === id)?.nome || null
}

function getCategoriaNomeById(id: string) {
  return categorias.value.find((categoria) => String(categoria.id) === id)?.nome || null
}

const filtroLabel = computed(() => {
  const [inicio, fim] = getIntervaloSelecionado()
  return `${inicio.toLocaleDateString('pt-BR')} — ${fim.toLocaleDateString('pt-BR')}`
})

const filtrosAtivos = computed(() => {
  const items: string[] = []

  if (filtros.value.search.trim()) items.push(`Busca: ${filtros.value.search.trim()}`)
  if (filtros.value.tipo !== 'TODOS') items.push(`Tipo: ${filtros.value.tipo}`)
  if (filtros.value.contaFinanceiraId !== 'all') {
    items.push(`Conta: ${getContaNomeById(filtros.value.contaFinanceiraId) || filtros.value.contaFinanceiraId}`)
  }
  if (filtros.value.categoriaId !== 'all') {
    items.push(
      `Categoria: ${getCategoriaNomeById(filtros.value.categoriaId) || filtros.value.categoriaId}`,
    )
  }

  return items
})

const saldoAtualAndPrevistoConcatebed = computed(() => {
  return `${formatCurrencyBR(cards.value.saldoAtual || 0)} / ${formatCurrencyBR(
    cards.value.saldoPrevisto || 0,
  )}`
})

const indicadores = computed(() => [
  {
    titulo: 'Saldo atual / Previsto',
    ajuda: ajudaFinanceira.saldoAtualPrevisto,
    valor: saldoAtualAndPrevistoConcatebed.value,
    detalhe: 'Saldo realizado e previsto com base no filtro.',
    icone: Wallet,
    colorClass: 'text-blue-600 bg-blue-500/10',
  },
  {
    titulo: 'Receitas realizadas',
    ajuda: ajudaFinanceira.receitas,
    valor: formatCurrencyBR(cards.value.receitasRealizadas || 0),
    detalhe: `Previstas: ${formatCurrencyBR(cards.value.receitasPrevistas)}`,
    icone: TrendingUp,
    colorClass: 'text-green-600 bg-green-500/10',
  },
  {
    titulo: 'Despesas realizadas',
    ajuda: ajudaFinanceira.despesas,
    valor: formatCurrencyBR(cards.value.despesasRealizadas || 0),
    detalhe: `Previstas: ${formatCurrencyBR(cards.value.despesasPrevistas)}`,
    icone: TrendingDown,
    colorClass: 'text-rose-600 bg-rose-500/10',
  },
  {
    titulo: 'A receber pendente',
    ajuda: ajudaFinanceira.receber,
    valor: formatCurrencyBR(cards.value.aReceberPendente || 0),
    detalhe: 'Receitas ainda abertas no período.',
    icone: CalendarDays,
    colorClass: 'text-amber-600 bg-amber-500/10',
  },
  {
    titulo: 'A pagar pendente',
    ajuda: ajudaFinanceira.pagar,
    valor: formatCurrencyBR(cards.value.aPagarPendente || 0),
    detalhe: 'Despesas ainda abertas no período.',
    icone: HandCoins,
    colorClass: 'text-orange-600 bg-orange-500/10',
  },
  {
    titulo: 'Assinaturas no período',
    ajuda: ajudaFinanceira.assinaturas,
    valor: formatCurrencyBR(assinaturasPagarResumo.value.totalPrevistoPeriodo || 0),
    detalhe: `${assinaturasPagarResumo.value.vencidas.length} vencida(s) • ${assinaturasPagarResumo.value.proximas.length} próxima(s)`,
    icone: CalendarDays,
    colorClass: 'text-violet-600 bg-violet-500/10',
  },
  {
    titulo: 'Atrasado para receber',
    ajuda: ajudaFinanceira.atrasadoReceber,
    valor: formatCurrencyBR(cards.value.atrasadoReceber || 0),
    detalhe: 'Receitas vencidas e sem baixa financeira.',
    icone: AlertTriangle,
    colorClass: 'text-yellow-600 bg-yellow-500/10',
  },
  {
    titulo: 'Atrasado para pagar',
    ajuda: ajudaFinanceira.atrasadoPagar,
    valor: formatCurrencyBR(cards.value.atrasadoPagar || 0),
    detalhe: 'Despesas vencidas e ainda não pagas.',
    icone: AlertTriangle,
    colorClass: 'text-rose-600 bg-rose-500/10',
  },
])

const assinaturasPagarLista = computed(() => [
  ...assinaturasPagarResumo.value.vencidas,
  ...assinaturasPagarResumo.value.proximas,
].slice(0, 6))

const acaoAssinaturaTitulo = computed(() => assinaturaSelecionada.value?.gerarFinanceiro ? 'Pagar assinatura' : 'Marcar como paga')
const acaoAssinaturaDescricao = computed(() => {
  const assinatura = assinaturaSelecionada.value
  if (!assinatura) return ''
  return assinatura.gerarFinanceiro
    ? `Será aberto o pagamento da parcela financeira de “${assinatura.nomeServico}”.`
    : `Marcar o ciclo atual de “${assinatura.nomeServico}” como pago? O próximo vencimento será atualizado sem gerar lançamento financeiro.`
})

const referenciaPagamentoPendente = computed(() => {
  const lancamento = detalhesAssinaturaSelecionada.value?.lancamentoAtual
  if (!lancamento || !['PENDENTE', 'PARCIAL', 'ATRASADO'].includes(lancamento.status)) return null
  return lancamento.referenciaRecorrencia || null
})

const proximoVencimentoAssinatura = computed(() => detalhesAssinaturaSelecionada.value?.proximoVencimento
  || assinaturaSelecionada.value?.proximoVencimento
  || null)

function formatarReferenciaPagamento(referencia: string) {
  if (/^\d{4}-\d{2}$/.test(referencia)) {
    const [ano, mes] = referencia.split('-')
    return `${mes}/${ano}`
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(referencia)) {
    return formatFinancialDate(referencia)
  }

  return referencia
}

async function abrirAcaoAssinatura(assinatura: AssinaturaDashboardItem) {
  if (!uiStore.permissoes.financeiro.editar) return
  assinaturaSelecionada.value = assinatura
  detalhesAssinaturaSelecionada.value = null
  assinaturaActionOpen.value = true

  try {
    carregandoSituacaoAssinatura.value = true
    const response = await AssinaturaPagarRepository.detalhes(assinatura.id)
    detalhesAssinaturaSelecionada.value = response.data
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Não foi possível consultar a situação da assinatura.')
  } finally {
    carregandoSituacaoAssinatura.value = false
  }
}

async function executarAcaoAssinatura() {
  const assinatura = assinaturaSelecionada.value
  if (!assinatura) return
  try {
    processandoAssinatura.value = true
    if (!assinatura.gerarFinanceiro) {
      const response = await AssinaturaPagarRepository.efetivarManual(assinatura.id)
      toast.success(response?.message || 'Assinatura marcada como paga.')
      assinaturaActionOpen.value = false
      await carregarDashboard()
      return
    }

    const response = await AssinaturaPagarRepository.gerarFinanceiro(assinatura.id)
    const lancamentoId = Number(response?.data?.lancamentoId)
    if (!Number.isInteger(lancamentoId) || lancamentoId <= 0) {
      throw new Error('Não foi possível preparar o lançamento financeiro para pagamento.')
    }
    const lancamentoResponse = await LancamentosRepository.get(lancamentoId) as { data: any }
    const parcela = lancamentoResponse.data?.parcelas?.find((item: any) => !item.pago)
    if (!parcela?.id) {
      toast.info('O ciclo financeiro atual desta assinatura já está pago.')
      assinaturaActionOpen.value = false
      await carregarDashboard()
      return
    }
    lancamentosStore.idMutation = parcela.id
    lancamentosStore.cartaoParcelaEfetivar = parcela.cartaoVinculo?.fatura ?? null
    lancamentosStore.valorParcelaEfetivar = Number(parcela.valor || 0)
    lancamentosStore.contaFinanceiraParcelaEfetivar = lancamentoResponse.data?.contasFinanceiroId ?? parcela.contaFinanceira ?? null
    assinaturaActionOpen.value = false
    lancamentosStore.openModalEfetivar = true
  } catch (error: any) {
    toast.error(error?.response?.data?.message || error?.message || 'Erro ao preparar o pagamento da assinatura.')
  } finally {
    processandoAssinatura.value = false
  }
}

function handleContaSaved() {
  carregarFiltros()
  carregarDashboard()
}

useSocketEvent('financeiro:updated', () => {
  carregarFiltros()
  carregarDashboard()
})

onMounted(async () => {
  await Promise.all([carregarFiltros(), carregarDashboard()])
})

const filterFeedback = provideFilterFeedback({
  filters: () => (filtros.value),
  clear: () => { clearFilters() },
  count: () => countActiveFilters(filtros.value) + Number(presetAtivo.value !== 'month'),
  open: () => { openModalFiltros.value = true },
  appliedOn: loading,
})
</script>

<template>
  <div class="operations-workspace w-full min-w-0 space-y-4 overflow-x-hidden">
    <div class="min-w-0">
      <div class="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="min-w-0 flex-1">
          <h2 class="flex items-center gap-2 text-2xl font-bold text-foreground">
            <Landmark class="h-6 w-6 shrink-0 text-primary dark:text-white" :stroke-width="2.5" />
            <span class="truncate">Painel financeiro</span>
          </h2>
          <div class="flex flex-wrap items-center gap-2">
            <p class="flex items-center gap-1.5 text-sm text-muted-foreground">
              <CalendarRange class="h-3.5 w-3.5 shrink-0" /> {{ filtroLabel }}
            </p>
            <Badge v-for="item in filtrosAtivos" :key="item" variant="outline"
              class="max-w-full text-xs whitespace-normal break-words text-left">
              {{ item }}
            </Badge>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <div class="flex flex-wrap items-center rounded-lg border border-border bg-card p-1">
            <button v-for="preset in presets" :key="preset.key" type="button" @click="applyPreset(preset.key)"
              class="rounded-md px-3 py-1.5 text-xs font-medium transition"
              :class="presetAtivo === preset.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'">
              {{ preset.label }}
            </button>
          </div>
          <Button class="relative overflow-visible" variant="outline" @click="openModalFiltros = true">
            <Filter class="h-4 w-4" /> Filtros
            <FilterCount :count="filterFeedback.count.value" />
          </Button>
          <ActiveFilterStatus :count="filterFeedback.count.value" @clear="filterFeedback.clear" />
          <MonetaryVisibilityToggle />
        <Button variant="outline" size="icon" aria-label="Atualizar painel" v-tooltip="'Atualizar'" :disabled="loading"
            @click="carregarDashboard(true)">
            <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': loading }" />
          </Button>
        </div>
      </div>
    </div>

    <RefreshFeedback :reserve-space="false" :loading="loading" :error="loadError" :has-data="hasLoaded" @retry="carregarDashboard()" />
    <div class="space-y-4" :aria-busy="loading">
    <template v-if="hasLoaded || loading">
    <section v-if="initialLoading" class="grid w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Skeleton style="animation: none" v-for="item in 8" :key="item" class="h-[140px] w-full rounded-2xl" />
    </section>

    <section v-else class="grid w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Card v-for="item in indicadores" :key="item.titulo" class="operation-surface w-full min-w-0 rounded-xl shadow transition">
        <CardHeader class="px-4 py-3 pb-2 sm:px-6">
          <div class="flex items-center justify-between gap-2">
            <CardTitle class="flex min-w-0 items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <span class="shrink-0 rounded-md p-2" :class="item.colorClass">
                <component :is="item.icone" class="size-4" aria-hidden="true" />
              </span>
              <span class="min-w-0 break-words">{{ item.titulo }}</span>
            </CardTitle>
            <AjudaIndicador :titulo="item.titulo" :texto="item.ajuda" class="-mr-2" />
          </div>
        </CardHeader>
        <CardContent class="space-y-1 px-4 pb-3 sm:px-6">
          <p class="break-words text-base font-semibold text-gray-700 dark:text-gray-200 md:text-lg">
            {{ maskMonetaryText(item.valor) }}
          </p>
          <p class="text-xs leading-relaxed text-muted-foreground">{{ maskMonetaryText(item.detalhe) }}</p>
        </CardContent>
      </Card>
    </section>

    <section v-if="caixinhasVisiveis || cartoesVisiveis" class="grid min-w-0 gap-4" :class="{ 'lg:grid-cols-2': caixinhasVisiveis && cartoesVisiveis }" aria-label="Caixinhas e cartões"><PlanejamentoResumoCard v-if="caixinhasVisiveis" tipo="caixinhas" /><PlanejamentoResumoCard v-if="cartoesVisiveis" tipo="cartoes" /></section>

    <div class="grid w-full min-w-0 gap-4 xl:grid-cols-[1.4fr_1fr]">
      <Card class="operation-surface w-full min-w-0 overflow-hidden shadow-sm">
        <CardHeader class="min-w-0 max-w-full">
          <div class="flex items-start justify-between gap-2">
            <CardTitle class="flex min-w-0 items-center gap-2 text-lg">
              <TrendingUp class="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span class="min-w-0 break-words">Evolução do saldo</span>
            </CardTitle>
            <AjudaIndicador titulo="Evolução do saldo" :texto="ajudaFinanceira.evolucao" class="-my-2 -mr-2" />
          </div>
          <CardDescription class="truncate"
            :title="'Comparação entre o saldo realizado acumulado e a projeção prevista para o período filtrado.'">
            Comparação entre o saldo realizado acumulado e a projeção prevista para o período filtrado.
          </CardDescription>
        </CardHeader>
        <CardContent class="min-w-0 px-4 pb-4 sm:px-6">
          <div class="w-full min-w-0 overflow-hidden">
            <LineChart monetary class="max-h-60 w-full" :data="fluxoChart" :options="optionsChartLine" />
          </div>
        </CardContent>
      </Card>

      <Card class="operation-surface w-full min-w-0 overflow-hidden shadow-sm">
        <CardHeader class="min-w-0 max-w-full">
          <div class="flex items-start justify-between gap-2">
            <CardTitle class="flex min-w-0 items-center gap-2 text-lg">
              <Activity class="size-5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span class="min-w-0 break-words">Saúde financeira do período</span>
            </CardTitle>
            <AjudaIndicador titulo="Saúde financeira do período" :texto="ajudaFinanceira.situacao" class="-my-2 -mr-2" />
          </div>
          <CardDescription class="truncate"
            :title="'Valores consolidados por situação financeira para ajudar a priorizar cobranças e pagamentos.'">
            Valores consolidados por situação financeira para ajudar a priorizar cobranças e pagamentos.
          </CardDescription>
        </CardHeader>
        <CardContent class="min-w-0 px-4 pb-4 sm:px-6">
          <div class="w-full min-w-0 overflow-hidden">
            <BarChart monetary class="max-h-60 w-full" :data="statusChart" :options="optionsChartBarDefault" />
          </div>
        </CardContent>
      </Card>
    </div>

    <div class="grid w-full min-w-0 gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <Card class="operation-surface w-full min-w-0 overflow-hidden shadow-sm">
        <CardHeader class="min-w-0 max-w-full">
          <div class="flex items-start justify-between gap-2">
            <CardTitle class="flex min-w-0 items-center gap-2 text-lg">
              <ChartBar class="size-5 shrink-0 text-violet-600 dark:text-violet-400" aria-hidden="true" />
              <span class="min-w-0 break-words">Categorias com maior impacto</span>
            </CardTitle>
            <AjudaIndicador titulo="Categorias com maior impacto" :texto="ajudaFinanceira.categorias" class="-my-2 -mr-2" />
          </div>
          <CardDescription class="truncate"
            :title="'Receitas e despesas previstas agrupadas por categoria no período selecionado.'">
            Receitas e despesas previstas agrupadas por categoria no período selecionado.
          </CardDescription>
        </CardHeader>
        <CardContent class="min-w-0 px-4 pb-4 sm:px-6">
          <div class="w-full min-w-0 overflow-hidden">
            <BarChart monetary class="max-h-80 w-full" :data="categoriasChart" :options="optionsChartBarDefault" />
          </div>
        </CardContent>
      </Card>

      <Card class="operation-surface w-full min-w-0 overflow-hidden shadow-sm">
        <CardHeader class="min-w-0 max-w-full">
          <div class="flex items-start justify-between gap-2">
            <CardTitle class="flex min-w-0 items-center gap-2 text-lg">
              <CalendarClock class="size-5 shrink-0 text-violet-600 dark:text-violet-400" aria-hidden="true" />
              <span class="min-w-0 break-words">Assinaturas a pagar</span>
            </CardTitle>
            <AjudaIndicador titulo="Assinaturas a pagar" :texto="ajudaFinanceira.assinaturas" class="-my-2 -mr-2" />
          </div>
          <CardDescription class="truncate"
            :title="'Próximos vencimentos e assinaturas já atrasadas dentro do contexto financeiro filtrado.'">
            Próximos vencimentos e assinaturas já atrasadas dentro do contexto financeiro filtrado.
          </CardDescription>
        </CardHeader>
        <CardContent class="space-y-3 px-4 pb-4 sm:px-6">
          <div class="rounded-xl border bg-violet-50/70 px-4 py-3 dark:bg-violet-950/20">
            <p class="text-xs uppercase tracking-wide text-violet-700 dark:text-violet-300">Total previsto em
              assinaturas</p>
            <p class="text-lg font-semibold text-violet-900 dark:text-violet-100">
              {{ formatCurrencyBR(assinaturasPagarResumo.totalPrevistoPeriodo) }}
            </p>
          </div>

          <div v-if="!assinaturasPagarLista.length"
            class="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            Nenhuma assinatura a pagar encontrada para os filtros aplicados.
          </div>

          <AppTooltip v-for="assinatura in assinaturasPagarLista" :key="assinatura.id" :text="uiStore.permissoes.financeiro.editar ? (assinatura.gerarFinanceiro ? 'Pagar assinatura' : 'Marcar como paga') : undefined">
            <button   type="button"
              class="flex w-full items-center gap-3 rounded-xl border bg-muted/20 px-4 py-3 text-left transition hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:hover:bg-muted/20"
              :disabled="!uiStore.permissoes.financeiro.editar"

              @click="abrirAcaoAssinatura(assinatura)">
              <div class="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border"
                :style="{ backgroundColor: `${assinatura.corDestaque || '#7C3AED'}14`, borderColor: assinatura.corDestaque || undefined }">
                <img v-if="assinatura.icone" :src="resolveFileUrl(assinatura.icone, { fallback: '/imgs/logo.png' })"
                  alt="Ícone da assinatura" class="h-full w-full object-cover" />
                <HandCoins v-else class="h-5 w-5" :style="{ color: assinatura.corDestaque || '#7C3AED' }" />
              </div>

              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <p class="truncate font-medium text-foreground">{{ assinatura.nomeServico }}</p>
                  <Badge variant="outline"
                    class="border-violet-200 border-none px-0 text-violet-700 dark:border-violet-800 dark:text-violet-300">
                    Assinatura
                  </Badge>
                  <Badge v-if="assinatura.atrasada"
                    class="bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                    Vencida
                  </Badge>
                </div>
                <p class="text-xs text-muted-foreground">
                  {{ formatFinancialDate(assinatura.proximoVencimento) }} • {{ assinatura.Uid }}
                </p>
              </div>

              <div class="text-right">
                <p class="font-semibold text-foreground">{{ formatCurrencyBR(assinatura.valor) }}</p>
              </div>
            </button>
          </AppTooltip>
        </CardContent>
      </Card>
    </div>

    <Card class="operation-surface w-full min-w-0 overflow-hidden shadow-sm">
      <CardHeader class="min-w-0 max-w-full">
        <div class="flex items-start justify-between gap-2">
          <CardTitle class="flex min-w-0 items-center gap-2 text-lg">
            <Landmark class="size-5 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <span class="min-w-0 break-words">Resumo por conta financeira</span>
          </CardTitle>
          <AjudaIndicador titulo="Resumo por conta financeira" :texto="ajudaFinanceira.contas" class="-my-2 -mr-2" />
        </div>
        <CardDescription class="truncate"
          :title="'Saldo atual, saldo previsto e pendências separadas por conta financeira.'">
          Saldo atual, saldo previsto e pendências separadas por conta financeira.
        </CardDescription>
      </CardHeader>
      <CardContent class="px-4 pb-4 sm:px-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div v-if="!contasResumo.length"
          class="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          Nenhuma conta financeira encontrada para os filtros aplicados.
        </div>

        <div v-for="conta in contasResumo" :key="conta.contaId"
          class="w-full min-w-0 rounded-xl border bg-muted/20 px-4 py-3 transition hover:bg-muted/30">
          <div class="flex min-w-0 flex-row gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div class="min-w-0 flex items-center gap-3">
              <div class="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border">
                <img v-if="conta.icone" class="h-full w-full rounded-md object-cover"
                  :src="resolveFileUrl(conta.icone, { fallback: '/imgs/logo.png' })" alt="iconname">
                <Wallet class="h-4 w-4" v-else />
              </div>
              <div>
                <p class="break-words font-semibold text-foreground">{{ conta.conta }}</p>
                <p class="text-xs text-muted-foreground">Saldo inicial {{ formatCurrencyBR(conta.saldoInicial) }}</p>
                <p v-if="conta.ignorarNosCalculos" class="text-xs text-muted-foreground">Fora dos cálculos gerais</p>
              </div>
            </div>
            <div class="flex flex-wrap items-start justify-end gap-2 sm:max-w-[50%] sm:justify-end">
              <span class="max-w-full text-xs py-2 px-2 rounded-md whitespace-normal border-0 text-right break-words"
                :class="conta.saldoPrevisto >= 0 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'">
                Previsto {{ formatCurrencyBR(conta.saldoPrevisto) }}
              </span>
              <ContaActions v-if="uiStore.permissoes.financeiro.visualizar || contasFinanceirasStore.suporteAtivo" :data="{
                id: conta.contaId,
                nome: conta.conta,
                saldoInicial: conta.saldoInicial,
                ignorarNosCalculos: conta.ignorarNosCalculos,
                icone: conta.icone,
                corDestaque: conta.corDestaque,
                saldoAtual: conta.saldoAtual,
              }" />
              <AjudaIndicador :titulo="'Resumo de ' + conta.conta" :texto="ajudaFinanceira.contaIndividual" class="-my-1 -mr-1" />
            </div>
          </div>

          <div class="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-3">
            <div class="min-w-0">
              <p class="text-xs text-muted-foreground">Saldo atual</p>
              <p class="break-words font-semibold text-foreground">{{ formatCurrencyBR(conta.saldoAtual) }}</p>
            </div>
            <div class="min-w-0">
              <p class="text-xs text-muted-foreground">A receber pendente</p>
              <p class="break-words font-semibold text-amber-600">{{ formatCurrencyBR(conta.pendenteReceber) }}</p>
            </div>
            <div class="min-w-0">
              <p class="text-xs text-muted-foreground">A pagar pendente</p>
              <p class="break-words font-semibold text-orange-600">{{ formatCurrencyBR(conta.pendentePagar) }}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    </template>
    </div>

    <MobileBottomBar v-if="uiStore.isMobile">
        <button type="button" @click="goTo('/financeiro/lancamentos')"
          class="flex flex-col items-center text-muted-foreground hover:text-primary transition">
          <Wallet class="h-5 w-5" />
          <span class="text-xs">Lançamentos</span>
        </button>
        <button type="button" @click="carregarDashboard(true)"
          class="flex flex-col items-center text-muted-foreground hover:text-primary transition">
          <RotateCw class="h-5 w-5" />
          <span class="text-xs">Atualizar</span>
        </button>
        <button type="button" @click="goBack"
          class="flex flex-col items-center text-muted-foreground hover:text-primary transition">
          <Undo2 class="h-5 w-5" />
          <span class="text-xs">Voltar</span>
        </button>
    </MobileBottomBar>

    <ModalView content-class="operations-dialog" v-model:open="openModalFiltros" title="Filtros do painel financeiro" size="lg" mobile-variant="dialog">
      <div class="grid gap-4 p-4 md:grid-cols-2">
        <div class="space-y-2 md:col-span-2">
          <label class="flex items-center gap-1.5 text-sm font-medium"><Filter class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Atalhos rápidos</label>
          <div class="flex flex-wrap gap-2">
            <Button v-for="preset in presets" :key="preset.key" type="button" variant="outline" size="sm"
              @click="applyPreset(preset.key); openModalFiltros = false">
              {{ preset.label }}
            </Button>
          </div>
        </div>

        <div class="space-y-2 md:col-span-2">
          <label class="flex items-center gap-1.5 text-sm font-medium"><CalendarDays class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Intervalo de datas</label>
          <Calendarpicker class="w-full" :range="true" v-model="filtroPeriodo" />
        </div>

        <div class="space-y-2 md:col-span-2">
          <label class="flex items-center gap-1.5 text-sm font-medium"><HandCoins class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Somente um tipo</label>
          <div class="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm"
              @click="aplicarTipo('RECEITA'); openModalFiltros = false">Somente receitas</Button>
            <Button type="button" variant="outline" size="sm"
              @click="aplicarTipo('DESPESA'); openModalFiltros = false">Somente despesas</Button>
          </div>
        </div>

        <div class="space-y-2 md:col-span-2">
          <label class="flex items-center gap-1.5 text-sm font-medium"><Search class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Busca</label>
          <div class="relative">
            <Search
              class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input v-model="filtros.search" class="pl-9" placeholder="Descrição, UID, categoria ou cliente" />
          </div>
        </div>

        <div class="space-y-2">
          <label class="flex items-center gap-1.5 text-sm font-medium"><HandCoins class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Tipo</label>
          <Select v-model="filtros.tipo">
            <SelectTrigger>
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos os tipos</SelectItem>
              <SelectItem value="RECEITA">Somente receitas</SelectItem>
              <SelectItem value="DESPESA">Somente despesas</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2">
          <label class="flex items-center gap-1.5 text-sm font-medium"><Wallet class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Conta financeira</label>
          <Select v-model="filtros.contaFinanceiraId">
            <SelectTrigger>
              <SelectValue placeholder="Conta financeira" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as contas</SelectItem>
              <SelectItem v-for="conta in contas" :key="conta.id" :value="String(conta.id)">
                {{ conta.nome }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2 md:col-span-2">
          <label class="flex items-center gap-1.5 text-sm font-medium"><Tags class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Categoria</label>
          <Select v-model="filtros.categoriaId">
            <SelectTrigger>
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as categorias</SelectItem>
              <SelectItem v-for="categoria in categorias" :key="categoria.id" :value="String(categoria.id)">
                {{ categoria.nome }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="flex flex-wrap justify-end gap-2 md:col-span-2">
          <Button variant="outline" @click="clearFilters(false)">
            <X class="h-4 w-4" /> Limpar
          </Button>
          <Button variant="outline" @click="openModalFiltros = false">Cancelar</Button>
          <Button @click="applyFilters">
            <Filter class="h-4 w-4" /> Aplicar filtros
          </Button>
        </div>
      </div>
    </ModalView>

    <ModalConta v-model:open="contasFinanceirasStore.openModal" :conta="contasFinanceirasStore.selectedConta"
      :somente-calculos="contasFinanceirasStore.somenteCalculos" @saved="handleContaSaved" />

    <AlertDialog :open="assinaturaActionOpen" @update:open="assinaturaActionOpen = $event">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ acaoAssinaturaTitulo }}</AlertDialogTitle>
          <AlertDialogDescription>
            <span>{{ acaoAssinaturaDescricao }}</span>
            <span v-if="carregandoSituacaoAssinatura" class="mt-3 block text-xs">
              Consultando a referência de pagamento...
            </span>
            <span v-else-if="referenciaPagamentoPendente" class="mt-3 block font-medium text-foreground">
              Referência para pagamento: {{ formatarReferenciaPagamento(referenciaPagamentoPendente) }}
            </span>
            <span v-else-if="proximoVencimentoAssinatura" class="mt-3 block">
              Nenhum pagamento pendente. Próximo vencimento:
              <span class="font-medium text-foreground">
                {{ formatFinancialDate(proximoVencimentoAssinatura) }}
              </span>
            </span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel :disabled="processandoAssinatura">Cancelar</AlertDialogCancel>
          <AlertDialogAction :disabled="processandoAssinatura || carregandoSituacaoAssinatura" @click="executarAcaoAssinatura">
            <ReceiptText v-if="assinaturaSelecionada?.gerarFinanceiro" class="mr-2 h-4 w-4" />
            <CircleCheckBig v-else class="mr-2 h-4 w-4" />
            {{ carregandoSituacaoAssinatura ? 'Consultando...' : processandoAssinatura ? 'Preparando...' : acaoAssinaturaTitulo }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <FormularioEfertivar @success="carregarDashboard" />
  </div>
</template>
