<script setup lang="ts">
import { AppTooltip } from '@/components/ui/tooltip'
import ListingOverviewCards from '@/components/dashboard/ListingOverviewCards.vue'
import ListingHeader from '@/components/tabela/ListingHeader.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'

import { provideListingContext } from '@/composables/useListingContext'
const props = defineProps<{ clienteId?: number; actionsTarget?: HTMLElement | null }>()
import { ref as loadingRef } from 'vue'
const tableLoading = loadingRef(true)

import { financialDateInput } from '@/utils/financialDate'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
  type ComponentPublicInstance,
} from 'vue'
import Tabela from './tabela/Tabela.vue'
import FiltrosTabela from './tabela/FiltrosTabela.vue'
import Mobile from './tabela/Mobile.vue'
import TabelaParcelas from './parcelas/Tabela.vue'
import MobileParcelas from './parcelas/Mobile.vue'
import FormularioEfertivar from './modais/FormularioEfertivar.vue'
import ModalParcela from './modais/ModalParcela.vue'
import GerarCobranca from './modais/GerarCobranca.vue'
import { useCobrancasFinanceirasStore } from '@/stores/lancamentos/useCobrancas'
import { provideParcelasLote } from './parcelas/useParcelasLote'
import EfetivarLoteModal from './modais/EfetivarLoteModal.vue'
import { Switch } from '@/components/ui/switch'
import { useId } from 'vue'
import { loadServerTableState, saveServerTableState } from '@/composables/serverTableState'
import { useUiStore } from '@/stores/ui/uiStore'
import LancamentoModal from './formulario/LancamentoModal.vue'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import {
  ArrowDownUp,
  BadgePlus,
  Ban,
  BookOpenText,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  ClockAlert,
  CircleChevronDown,
  DollarSign,
  FileText,
  Filter,
  FilterX,
  GitBranch,
  Repeat2,
  RotateCw,
  Tags,
  TrendingDown,
  TrendingUp,
  Upload,
  Users,
  Wallet,
} from 'lucide-vue-next'
import GerarDRE from './modais/GerarDRE.vue'
import ModalLoteLancamentos from './modais/ModalLoteLancamentos.vue'
import ClientesModal from '@/pages/clientes/modais/ClientesModal.vue'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { useToast } from 'vue-toastification'
import router from '@/router'
import ModalView from '@/components/formulario/ModalView.vue'
import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import { Input } from '@/components/ui/input'
import { moneyMaskOptions } from '@/lib/imaska'
import { vMaska } from '@/lib/maska'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'
import type { ContasFinanceiro } from '@/types/schemas'
import { useSocketEvent } from '@/composables/useSocketEvent'

const store = useLancamentosStore()
const cobrancasStore = useCobrancasFinanceirasStore()
watch(
  () => cobrancasStore.filters.update,
  () => store.updateTable(),
)
const visualizacaoStorageKey = 'gestaofacil:lancamentos:por-parcelas'
const porParcelas = ref(visualizacaoPorParcelasSalva())

function visualizacaoPorParcelasSalva() {
  try {
    return localStorage.getItem(visualizacaoStorageKey) === 'true'
  } catch {
    return false
  }
}
const visaoAlternada = ref(false)
const parcelasToggleId = useId()
const parcelasToggle = ref<HTMLElement | null>(null)
const listing = provideListingContext(store, {
  name: 'lancamentos',
  clienteId: props.clienteId,
  defaults: {
    update: false,
    tipo: 'TODOS',
    status: 'TODOS',
    modalidade: 'TODOS',
    origem: 'TODOS',
    ignorado: 'TODOS',
    contaFinanceiraId: null,
    categoriaId: null,
    clienteId: null,
    inicio: null,
    fim: null,
    valorMinimo: null,
    valorMaximo: null,
  },
})
const { filters } = listing
const loteParcelas = provideParcelasLote()
watch(
  () =>
    JSON.stringify({
      filters: Object.fromEntries(Object.entries(filters).filter(([key]) => key !== 'update')),
      search: listing.tableSearch.value,
    }),
  () => loteParcelas.limpar(),
)

const uiStore = useUiStore()
const toast = useToast()

const contas = reactive<{ data: ContasFinanceiro[] }>({ data: [] })
const openFiltersModal = ref(false)
const quickFiltersContainer = ref<HTMLElement | null>(null)
const quickFiltersLabel = ref<HTMLElement | null>(null)
const quickFiltersMenuButton = ref<ComponentPublicInstance | null>(null)
const visibleQuickFiltersCount = ref(0)
let quickFiltersResizeObserver: ResizeObserver | null = null

type TipoFiltro = 'TODOS' | 'RECEITA' | 'DESPESA'
type StatusFiltro = 'TODOS' | 'PAGO' | 'PENDENTE' | 'ATRASADO' | 'PARCIAL'
type ModalidadeFiltro = 'TODOS' | 'PARCELADOS' | 'RECORRENTES'
type FiltroRapidoId =
  | 'MES_ATUAL'
  | 'MES_PASSADO'
  | 'RECEITAS'
  | 'DESPESAS'
  | 'PENDENTES'
  | 'ATRASADAS'
  | 'PARCELADOS'
  | 'RECORRENTES'

const quickFilters: Array<{
  id: FiltroRapidoId
  label: string
  icon: typeof CalendarRange
  tipo: TipoFiltro
  status: StatusFiltro
  modalidade: ModalidadeFiltro
  periodo: 'MES_ATUAL' | 'MES_PASSADO' | null
  grupo: 'PERIODO' | 'TIPO' | 'STATUS' | 'MODALIDADE'
  larguraEstimada: number
}> = [
  {
    id: 'MES_ATUAL',
    label: 'Este mês',
    icon: CalendarRange,
    tipo: 'TODOS',
    status: 'TODOS',
    modalidade: 'TODOS',
    periodo: 'MES_ATUAL',
    grupo: 'PERIODO',
    larguraEstimada: 104,
  },
  {
    id: 'MES_PASSADO',
    label: 'Mês passado',
    icon: CalendarRange,
    tipo: 'TODOS',
    status: 'TODOS',
    modalidade: 'TODOS',
    periodo: 'MES_PASSADO',
    grupo: 'PERIODO',
    larguraEstimada: 114,
  },
  {
    id: 'RECEITAS',
    label: 'Receitas',
    icon: TrendingUp,
    tipo: 'RECEITA',
    status: 'TODOS',
    modalidade: 'TODOS',
    periodo: null,
    grupo: 'TIPO',
    larguraEstimada: 98,
  },
  {
    id: 'DESPESAS',
    label: 'Despesas',
    icon: TrendingDown,
    tipo: 'DESPESA',
    status: 'TODOS',
    modalidade: 'TODOS',
    periodo: null,
    grupo: 'TIPO',
    larguraEstimada: 100,
  },
  {
    id: 'PENDENTES',
    label: 'Pendentes',
    icon: CheckCircle2,
    tipo: 'TODOS',
    status: 'PENDENTE',
    modalidade: 'TODOS',
    periodo: null,
    grupo: 'STATUS',
    larguraEstimada: 108,
  },
  {
    id: 'ATRASADAS',
    label: 'Atrasadas',
    icon: ClockAlert,
    tipo: 'TODOS',
    status: 'ATRASADO',
    modalidade: 'TODOS',
    periodo: null,
    grupo: 'STATUS',
    larguraEstimada: 102,
  },
  {
    id: 'PARCELADOS',
    label: 'Parcelados',
    icon: GitBranch,
    tipo: 'TODOS',
    status: 'TODOS',
    modalidade: 'PARCELADOS',
    periodo: null,
    grupo: 'MODALIDADE',
    larguraEstimada: 112,
  },
  {
    id: 'RECORRENTES',
    label: 'Recorrentes',
    icon: Repeat2,
    tipo: 'TODOS',
    status: 'TODOS',
    modalidade: 'RECORRENTES',
    periodo: null,
    grupo: 'MODALIDADE',
    larguraEstimada: 116,
  },
]

const quickFiltersVisiveis = computed(() => quickFilters.slice(0, visibleQuickFiltersCount.value))
const quickFiltersNoMenu = computed(() => quickFilters.slice(visibleQuickFiltersCount.value))

const filtros = reactive({
  tipo: (filters.tipo as TipoFiltro) || 'TODOS',
  status: (filters.status as StatusFiltro) || 'TODOS',
  modalidade: (filters.modalidade as ModalidadeFiltro) || 'TODOS',
  origem: (filters.origem as 'TODOS' | 'ASSINATURA_PAGAR') || 'TODOS',
  ignorado:
    (filters.ignorado as 'TODOS' | 'COM_PARCELA_IGNORADA' | 'SEM_PARCELA_IGNORADA') || 'TODOS',
  contaFinanceiraId: filters.contaFinanceiraId ? String(filters.contaFinanceiraId) : 'all',
  categoriaId: filters.categoriaId ? String(filters.categoriaId) : 'all',
  clienteId: filters.clienteId || null,
  inicio: filters.inicio || '',
  fim: filters.fim || '',
  valorMinimo: filters.valorMinimo || '',
  valorMaximo: filters.valorMaximo || '',
})

const openByTipo = (tipo: 'RECEITA' | 'DESPESA') => {
  if (props.clienteId) store.reset()
  store.form.tipo = tipo
  store.openSave()
  if (props.clienteId) store.form.clienteId = props.clienteId
}
defineExpose({ openSave: () => openByTipo('RECEITA') })

async function loadFilterOptions() {
  try {
    const responseContas = await LancamentosRepository.listarContas()

    contas.data = responseContas.data ?? []
  } catch (error) {
    console.error(error)
    toast.warning('Não foi possível carregar as contas dos filtros.')
  }
}

function formatFilterDate(value: unknown): string | null {
  if (!value) return null

  if (typeof value === 'string') return value

  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return null

  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatFilterAmount(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null

  const normalized = String(value).trim()
  return normalized || null
}

function applyFilters() {
  const inicio = formatFilterDate(filtros.inicio)
  const fim = formatFilterDate(filtros.fim)
  if (inicio && fim && inicio > fim) {
    toast.warning('A data inicial deve ser anterior ou igual à data final.')
    return
  }
  const amount = (value: string) =>
    Number(value.includes(',') ? value.replace(/\./g, '').replace(',', '.') : value)
  if (
    filtros.valorMinimo &&
    filtros.valorMaximo &&
    amount(filtros.valorMinimo) > amount(filtros.valorMaximo)
  ) {
    toast.warning('O valor mínimo deve ser menor ou igual ao valor máximo.')
    return
  }
  filters.tipo = filtros.tipo
  filters.status = filtros.status
  filters.modalidade = filtros.modalidade
  filters.origem = filtros.origem
  filters.ignorado = filtros.ignorado
  filters.contaFinanceiraId =
    filtros.contaFinanceiraId !== 'all' ? Number(filtros.contaFinanceiraId) : null
  filters.categoriaId = filtros.categoriaId !== 'all' ? Number(filtros.categoriaId) : null
  filters.clienteId = filtros.clienteId || null
  filters.inicio = formatFilterDate(filtros.inicio)
  filters.fim = formatFilterDate(filtros.fim)
  filters.valorMinimo = formatFilterAmount(filtros.valorMinimo)
  filters.valorMaximo = formatFilterAmount(filtros.valorMaximo)
  openFiltersModal.value = false
  store.updateTable()
}

function clearFilters() {
  filtros.tipo = 'TODOS'
  filtros.status = 'TODOS'
  filtros.modalidade = 'TODOS'
  filtros.origem = 'TODOS'
  filtros.ignorado = 'TODOS'
  filtros.contaFinanceiraId = 'all'
  filtros.categoriaId = 'all'
  filtros.clienteId = null
  filtros.inicio = ''
  filtros.fim = ''
  filtros.valorMinimo = ''
  filtros.valorMaximo = ''
}

function formatDateForFilter(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getMonthRange(periodo: 'MES_ATUAL' | 'MES_PASSADO') {
  const today = financialDateInput()
  const monthOffset = periodo === 'MES_PASSADO' ? -1 : 0
  const firstDay = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1)
  const lastDay = new Date(today.getFullYear(), today.getMonth() + monthOffset + 1, 0)

  return {
    inicio: formatDateForFilter(firstDay),
    fim: formatDateForFilter(lastDay),
  }
}

function isQuickFilterActive(quickFilter: (typeof quickFilters)[number]) {
  if (quickFilter.grupo === 'PERIODO') {
    const periodo = getMonthRange(quickFilter.periodo!)
    return (
      formatFilterDate(filters.inicio) === periodo.inicio &&
      formatFilterDate(filters.fim) === periodo.fim
    )
  }
  if (quickFilter.grupo === 'TIPO') return filters.tipo === quickFilter.tipo
  if (quickFilter.grupo === 'STATUS') return filters.status === quickFilter.status
  return filters.modalidade === quickFilter.modalidade
}

const hasActiveFilters = computed(
  () =>
    Boolean(listing.tableSearch.value.trim()) ||
    Object.entries(filters).some(
      ([key, value]) =>
        key !== 'update' &&
        !(props.clienteId && key === 'clienteId') &&
        value != null &&
        value !== '' &&
        value !== 'TODOS',
    ),
)

function recalcularFiltrosRapidosVisiveis() {
  const container = quickFiltersContainer.value
  if (!container) return
  const containerStyle = getComputedStyle(container)
  const larguraDisponivel =
    container.clientWidth -
    parseFloat(containerStyle.paddingLeft) -
    parseFloat(containerStyle.paddingRight)
  if (!larguraDisponivel) return

  const espacamento = 8
  const larguraRotulo =
    (quickFiltersLabel.value?.getBoundingClientRect().width ?? 110) + espacamento
  const menuButton = quickFiltersMenuButton.value?.$el as HTMLElement | undefined
  const larguraMaisFiltros = (menuButton?.getBoundingClientRect().width || 126) + espacamento
  const escalaFonte = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1
  let larguraUsada =
    larguraRotulo + (parcelasToggle.value?.getBoundingClientRect().width || 106) + espacamento
  let quantidade = 0

  for (const [indice, quickFilter] of quickFilters.entries()) {
    const aindaTemFiltros = indice < quickFilters.length - 1
    const reservaMenu = aindaTemFiltros ? larguraMaisFiltros : 0
    const larguraFiltro = quickFilter.larguraEstimada * escalaFonte
    if (larguraUsada + larguraFiltro + reservaMenu > larguraDisponivel) break
    larguraUsada += larguraFiltro + espacamento
    quantidade += 1
  }

  visibleQuickFiltersCount.value = quantidade
}

function alternarVisaoParcelas(value: boolean) {
  if (porParcelas.value === value || loteParcelas.processando.value) return
  // A preferência de colunas é independente; busca e filtros acompanham a troca.
  const key = `${listing.stateKey || 'financeiro-lancamentos'}${value ? ':parcelas' : ''}`
  const saved = loadServerTableState(key)
  if (saved)
    saveServerTableState(key, {
      ...saved,
      pageIndex: 0,
      search: listing.tableSearch.value,
      filters: { ...filters },
    })
  store.resetSelectedIds()
  loteParcelas.limpar()
  loteParcelas.resultado.value = null
  visaoAlternada.value = true
  porParcelas.value = value
  try {
    localStorage.setItem(visualizacaoStorageKey, String(value))
  } catch {
    // A alternância continua disponível quando o navegador bloqueia o storage.
  }
}

function syncLocalFiltersFromStore() {
  filtros.tipo = (filters.tipo as TipoFiltro) || 'TODOS'
  filtros.status = (filters.status as StatusFiltro) || 'TODOS'
  filtros.modalidade = (filters.modalidade as ModalidadeFiltro) || 'TODOS'
  filtros.origem = (filters.origem as 'TODOS' | 'ASSINATURA_PAGAR') || 'TODOS'
  filtros.ignorado =
    (filters.ignorado as 'TODOS' | 'COM_PARCELA_IGNORADA' | 'SEM_PARCELA_IGNORADA') || 'TODOS'
  filtros.contaFinanceiraId = filters.contaFinanceiraId ? String(filters.contaFinanceiraId) : 'all'
  filtros.categoriaId = filters.categoriaId ? String(filters.categoriaId) : 'all'
  filtros.clienteId = filters.clienteId || null
  filtros.inicio = filters.inicio || ''
  filtros.fim = filters.fim || ''
  filtros.valorMinimo = filters.valorMinimo || ''
  filtros.valorMaximo = filters.valorMaximo || ''
}

function applyQuickFilter(quickFilter: (typeof quickFilters)[number]) {
  syncLocalFiltersFromStore()
  if (quickFilter.grupo === 'PERIODO') {
    const periodo = getMonthRange(quickFilter.periodo!)
    const estaAtivo = isQuickFilterActive(quickFilter)
    filtros.inicio = estaAtivo ? '' : periodo.inicio
    filtros.fim = estaAtivo ? '' : periodo.fim
  } else if (quickFilter.grupo === 'TIPO') {
    filtros.tipo = isQuickFilterActive(quickFilter) ? 'TODOS' : quickFilter.tipo
  } else if (quickFilter.grupo === 'STATUS') {
    filtros.status = isQuickFilterActive(quickFilter) ? 'TODOS' : quickFilter.status
  } else {
    filtros.modalidade = isQuickFilterActive(quickFilter) ? 'TODOS' : quickFilter.modalidade
  }
  applyFilters()
}

function clearAndApplyFilters() {
  clearFilters()
  listing.clearTableSearch()
  applyFilters()
}

const periodoTabela = computed(() => {
  if (!filters.inicio && !filters.fim) return 'TODOS' as const
  for (const value of ['MES_ATUAL', 'MES_PASSADO'] as const) {
    const range = getMonthRange(value)
    if (
      formatFilterDate(filters.inicio) === range.inicio &&
      formatFilterDate(filters.fim) === range.fim
    )
      return value
  }
  return 'PERSONALIZADO' as const
})
function filtrarPeriodoTabela(value: string) {
  syncLocalFiltersFromStore()
  if (value === 'MES_ATUAL' || value === 'MES_PASSADO') {
    const range = getMonthRange(value)
    filtros.inicio = range.inicio
    filtros.fim = range.fim
  } else {
    filtros.inicio = ''
    filtros.fim = ''
  }
  applyFilters()
}
function filtrarCategoriaTabela(value: string | number | null) {
  syncLocalFiltersFromStore()
  filtros.categoriaId = value == null || value === '' ? 'all' : String(value)
  applyFilters()
}
function filtrarStatusTabela(value: string) {
  syncLocalFiltersFromStore()
  filtros.status = value as StatusFiltro
  applyFilters()
}

function goToCategorias() {
  router.push('/financeiro/categorias')
}

function goToContas() {
  router.push('/financeiro/contas')
}

watch(openFiltersModal, (open) => {
  if (open) syncLocalFiltersFromStore()
})

onMounted(() => {
  loadFilterOptions()
  // O DataTable restaura os filtros salvos durante a montagem do filho. Reflete-os
  // também na tela pai para que o atalho correspondente permaneça destacado.
  syncLocalFiltersFromStore()
  nextTick(() => {
    recalcularFiltrosRapidosVisiveis()
    if (quickFiltersContainer.value) {
      quickFiltersResizeObserver = new ResizeObserver(recalcularFiltrosRapidosVisiveis)
      quickFiltersResizeObserver.observe(quickFiltersContainer.value)
      if (quickFiltersLabel.value) quickFiltersResizeObserver.observe(quickFiltersLabel.value)
    }
  })
})

onBeforeUnmount(() => quickFiltersResizeObserver?.disconnect())

useSocketEvent('financeiro:updated', () => {
  store.updateTable()
  loadFilterOptions()
})

const filterFeedback = provideFilterFeedback({
  filters: () => filters,
  clear: () => {
    clearAndApplyFilters()
  },
  open: () => {
    openFiltersModal.value = true
  },
})
</script>

<template>
  <div class="operations-workspace">
    <ListingHeader
      :embedded="Boolean(clienteId)"
      :actions-target="actionsTarget"
      actions-label="Ações dos lançamentos"
      class="mb-2"
    >
      <h2 class="flex items-center gap-2 text-2xl font-bold text-foreground">
        <Wallet class="h-6 w-6 text-primary dark:text-white" :stroke-width="2.5" />
        Lançamentos
      </h2>
      <p class="text-sm text-muted-foreground">Lançamentos financeiros do sistema</p>
      <template #actions>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="outline">
              <CircleChevronDown />
              Ações
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuGroup>
              <DropdownMenuItem class="cursor-pointer" @click="goToCategorias">
                <Tags />
                <span>Categorias</span>
              </DropdownMenuItem>
              <DropdownMenuItem class="cursor-pointer" @click="goToContas">
                <BookOpenText />
                <span>Contas financeiras</span>
              </DropdownMenuItem>
              <DropdownMenuItem class="cursor-pointer" @click="openFiltersModal = true">
                <Filter />
                <span>Filtros avançados</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                v-if="!porParcelas"
                class="cursor-pointer"
                @click="store.toggleExibicaoValorParcelas"
              >
                <DollarSign />
                <span>{{
                  store.exibirValorParcelasAtuais ? 'Mostrar total' : 'Mostrar parcelas'
                }}</span>
              </DropdownMenuItem>
              <DropdownMenuItem class="cursor-pointer" @click="store.openModalLote = true">
                <Upload />
                <span>Importar CSV</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <button
          class="flex items-center gap-2 rounded-md bg-warning px-3 py-1.5 text-sm text-white"
          @click="store.openModalDre = true"
        >
          <FileText class="h-5 w-5" /> <span class="hidden md:inline">DRE</span>
        </button>
        <button
          class="flex items-center gap-2 rounded-md bg-success px-3 py-1.5 text-sm text-white"
          @click="openByTipo('RECEITA')"
        >
          <BadgePlus class="inline-flex h-5 w-5" /> <span class="hidden md:inline">Receita</span>
        </button>
        <button
          class="flex items-center gap-2 rounded-md bg-danger px-3 py-1.5 text-sm text-white"
          @click="openByTipo('DESPESA')"
        >
          <BadgePlus class="inline-flex h-5 w-5" /> <span class="hidden md:inline">Despesa</span>
        </button>
        <Button
          variant="outline"
          size="icon"
          aria-label="Atualizar listagem"
          :disabled="tableLoading"
          @click="store.updateTable"
        >
          <RotateCw class="h-4 w-4" :class="{ 'motion-safe:animate-spin': tableLoading }" />
        </Button>
      </template>
    </ListingHeader>

    <ListingOverviewCards
      domain="lancamentos"
      :filters="filters"
      :cliente-id="clienteId"
      @filter-change="store.updateTable"
    />

    <section
      ref="quickFiltersContainer"
      class="rounded-lg border border-border bg-card px-3 py-1"
      aria-label="Filtros rápidos de lançamentos"
    >
      <div class="flex min-w-0 flex-nowrap items-center gap-2">
        <span
          ref="quickFiltersLabel"
          class="hidden shrink-0 whitespace-nowrap text-xs font-medium text-muted-foreground sm:inline sm:text-sm"
          >Filtros rápidos:</span
        >
        <Button
          v-for="quickFilter in quickFiltersVisiveis"
          :key="quickFilter.id"
          type="button"
          size="sm"
          :variant="isQuickFilterActive(quickFilter) ? 'default' : 'outline'"
          :aria-pressed="isQuickFilterActive(quickFilter)"
          @click="applyQuickFilter(quickFilter)"
        >
          <component :is="quickFilter.icon" class="h-3.5 w-3.5" aria-hidden="true" />
          {{ quickFilter.label }}
        </Button>
        <DropdownMenu v-if="quickFiltersNoMenu.length || uiStore.isMobile">
          <DropdownMenuTrigger as-child>
            <Button
              ref="quickFiltersMenuButton"
              type="button"
              variant="outline"
              size="sm"
              class="shrink-0"
            >
              Mais filtros
              <ChevronDown class="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              v-for="quickFilter in quickFiltersNoMenu"
              :key="quickFilter.id"
              :class="{ 'bg-accent': isQuickFilterActive(quickFilter) }"
              @click="applyQuickFilter(quickFilter)"
            >
              <component :is="quickFilter.icon" class="mr-2 h-4 w-4" aria-hidden="true" />
              {{ quickFilter.label }}
            </DropdownMenuItem>
            <DropdownMenuItem class="md:hidden" @click="openFiltersModal = true">
              <Filter class="mr-2 h-4 w-4" /> Filtros avançados
            </DropdownMenuItem>
            <DropdownMenuItem
              v-if="hasActiveFilters"
              class="md:hidden"
              @click="clearAndApplyFilters"
            >
              <FilterX class="mr-2 h-4 w-4" /> Limpar filtros
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <div
          ref="parcelasToggle"
          class="ml-auto flex shrink-0 items-center gap-2 pl-2"
        >
          <label :for="parcelasToggleId" class="cursor-pointer text-xs font-medium sm:text-sm"
            >Parcelas</label
          >
          <AppTooltip text="Exibir uma linha por parcela">
          <Switch
            :id="parcelasToggleId"
            :model-value="porParcelas"
            :disabled="loteParcelas.processando.value"
            aria-label="Visualizar por parcelas"
            @update:model-value="alternarVisaoParcelas"
          />
          </AppTooltip>
        </div>
      </div>
    </section>

    <div v-if="!uiStore.isMobile" class="overflow-x-auto rounded-lg">
      <component
        :is="porParcelas ? TabelaParcelas : Tabela"
        :initial-search="visaoAlternada ? listing.tableSearch.value : undefined"
        @loading-change="tableLoading = $event"
      >
        <template #filters
          ><FiltrosTabela
            :periodo="periodoTabela"
            :categoria-id="filters.categoriaId"
            :status="filters.status"
            :has-active-filters="hasActiveFilters"
            @periodo="filtrarPeriodoTabela"
            @categoria="filtrarCategoriaTabela"
            @status="filtrarStatusTabela"
            @advanced="openFiltersModal = true"
            @clear="clearAndApplyFilters"
        /></template>
      </component>
    </div>
    <div v-else class="overflow-x-auto rounded-lg">
      <component
        :is="porParcelas ? MobileParcelas : Mobile"
        @loading-change="tableLoading = $event"
      />
    </div>

    <ModalView
      content-class="operations-dialog"
      v-model:open="openFiltersModal"
      title="Filtros avançados"
      description="Combine período, valores e dados do lançamento."
      size="2xl"
      mobile-variant="dialog"
    >
      <div class="grid content-start gap-x-4 gap-y-3 px-4 sm:grid-cols-2">
        <div class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-sm font-medium"
            ><CalendarDays
              class="h-3.5 w-3.5 text-muted-foreground"
              aria-hidden="true"
            />Vencimento: início</label
          >
          <Calendarpicker
            v-model="filtros.inicio"
            placeholder="Selecione a data inicial"
            :teleport="true"
          />
        </div>
        <div class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-sm font-medium"
            ><CalendarDays
              class="h-3.5 w-3.5 text-muted-foreground"
              aria-hidden="true"
            />Vencimento: fim</label
          >
          <Calendarpicker
            v-model="filtros.fim"
            placeholder="Selecione a data final"
            :teleport="true"
          />
        </div>

        <div class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-sm font-medium"
            ><DollarSign class="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />Valor
            mínimo</label
          >
          <Input
            v-model="filtros.valorMinimo"
            v-maska="moneyMaskOptions"
            type="text"
            inputmode="decimal"
            placeholder="0,00"
          />
        </div>
        <div class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-sm font-medium"
            ><DollarSign class="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />Valor
            máximo</label
          >
          <Input
            v-model="filtros.valorMaximo"
            v-maska="moneyMaskOptions"
            type="text"
            inputmode="decimal"
            placeholder="0,00"
          />
        </div>

        <div class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-sm font-medium"
            ><ArrowDownUp class="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />Tipo</label
          >
          <Select v-model="filtros.tipo">
            <SelectTrigger>
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos</SelectItem>
              <SelectItem value="RECEITA">Receita</SelectItem>
              <SelectItem value="DESPESA">Despesa</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-sm font-medium"
            ><CheckCircle2
              class="h-3.5 w-3.5 text-muted-foreground"
              aria-hidden="true"
            />Status</label
          >
          <Select v-model="filtros.status">
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos</SelectItem>
              <SelectItem value="PAGO">Pago</SelectItem>
              <SelectItem value="PENDENTE">Pendente (qualquer parcela em aberto)</SelectItem>
              <SelectItem value="ATRASADO">Atrasado</SelectItem>
              <SelectItem value="PARCIAL">Parcial</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-sm font-medium"
            ><GitBranch
              class="h-3.5 w-3.5 text-muted-foreground"
              aria-hidden="true"
            />Modalidade</label
          >
          <Select v-model="filtros.modalidade">
            <SelectTrigger>
              <SelectValue placeholder="Modalidade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todas</SelectItem>
              <SelectItem value="PARCELADOS">Parcelados</SelectItem>
              <SelectItem value="RECORRENTES">Recorrentes</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-sm font-medium"
            ><GitBranch class="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />Origem</label
          >
          <Select v-model="filtros.origem">
            <SelectTrigger>
              <SelectValue placeholder="Origem" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todas</SelectItem>
              <SelectItem value="ASSINATURA_PAGAR">Assinatura</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-sm font-medium"
            ><Ban class="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />Parcelas
            ignoradas</label
          >
          <Select v-model="filtros.ignorado">
            <SelectTrigger>
              <SelectValue placeholder="Parcelas ignoradas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos</SelectItem>
              <SelectItem value="COM_PARCELA_IGNORADA">Com parcela ignorada</SelectItem>
              <SelectItem value="SEM_PARCELA_IGNORADA">Sem parcelas ignoradas</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-sm font-medium"
            ><Wallet class="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />Conta
            financeira</label
          >
          <Select v-model="filtros.contaFinanceiraId">
            <SelectTrigger>
              <SelectValue placeholder="Conta financeira" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem v-for="conta in contas.data" :key="conta.id" :value="String(conta.id)">
                {{ conta.nome }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-sm font-medium"
            ><Tags class="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />Categoria</label
          >
          <Select2Ajax
            :model-value="filtros.categoriaId === 'all' ? null : filtros.categoriaId"
            url="/lancamentos/categorias/select2"
            placeholder="Todas as categorias"
            aria-label="Categoria dos filtros avançados"
            allow-clear
            @update:model-value="filtros.categoriaId = $event == null ? 'all' : String($event)"
          />
        </div>

        <div v-if="!clienteId" class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-sm font-medium"
            ><Users class="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />Cliente /
            fornecedor</label
          >
          <Select2Ajax v-model="filtros.clienteId" url="/clientes/select2" allowClear />
        </div>
      </div>
      <template #footer>
        <div class="flex justify-end gap-2">
          <Button variant="outline" @click="openFiltersModal = false">Cancelar</Button>
          <Button @click="applyFilters"><Filter class="h-4 w-4" />Aplicar filtros</Button>
        </div>
      </template>
    </ModalView>

    <LancamentoModal />
    <FormularioEfertivar />
    <EfetivarLoteModal
      :open="loteParcelas.efetivarOpen.value"
      :parcelas-ids="loteParcelas.idsEfetivar.value"
      :conta-financeira-padrao="loteParcelas.contaPadrao.value"
      @update:open="loteParcelas.efetivarOpen.value = $event"
      @saved="loteParcelas.efetivadas"
    />
    <ModalParcela />
    <GerarCobranca />
    <ModalLoteLancamentos />
    <ClientesModal v-if="!clienteId" />
    <GerarDRE />
  </div>
</template>
