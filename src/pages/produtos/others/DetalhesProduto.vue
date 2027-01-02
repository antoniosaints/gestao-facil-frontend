<script setup lang="ts">
import { maskMonetaryText, formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { AppTooltip } from '@/components/ui/tooltip'
import MobileBottomBar from '@/components/mobile/MobileBottomBar.vue'
import {
  computed,
  onMounted,
  onScopeDispose,
  ref,
  shallowRef,
  useId,
  watch,
  type Component,
} from 'vue'
import ProductLoadingState from '../partials/ProductLoadingState.vue'
import '../products.css'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { useConfirm } from '@/composables/useConfirm'
import { goBack } from '@/hooks/links'
import { ProdutoRepository, ProdutoVarianteRepository } from '@/repositories/produto-repository'
import { useProdutoStore } from '@/stores/produtos/useProduto'
import { useUiStore } from '@/stores/ui/uiStore'
import type { ProdutoBase, ProdutoVariante } from '@/types/schemas'
import { formatCurrencyBR } from '@/utils/formatters'
import { resolveFileUrl } from '@/utils/fileUrl'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import ModalProdutos from '../formulario/ModalProdutos.vue'
import ModalVariante from '../formulario/ModalVariante.vue'
import ModalReposicao from '../formulario/ModalReposicao.vue'
import ModalDescarte from '../formulario/ModalDescarte.vue'
import ModalRelatorio from '../formulario/ModalRelatorio.vue'
import GerarEtiquetas from './GerarEtiquetas.vue'
import ProdutoAnalytics from './ProdutoAnalytics.vue'
import {
  ArchiveRestore,
  ArrowLeft,
  ArrowRightLeft,
  ChevronDown,
  Hash,
  Ruler,
  TrendingUp,
  Warehouse,
  X,
  BadgeCheck,
  Box,
  Boxes,
  CircleAlert,
  CircleDollarSign,
  CircleOff,
  Edit,
  FileBarChart,
  BarChart3,
  Package,
  PackagePlus,
  PackageX,
  PencilLine,
  RefreshCw,
  ShieldCheck,
  Tag,
  Trash2,
  Undo2,
} from 'lucide-vue-next'

interface ResumoEstoque {
  totalEntradas: number
  totalSaidas: number
  estoqueAtual: number
  valorEstoque: number
  totalReposicoes: number
}

interface ResumoVariante extends ResumoEstoque {
  valorReposicoes: number
  faturamentoTotal: number
  lucroLiquidoTotal: number
  markup: number
  vendas: number
  valorVendas: number
}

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
type ActiveTab = 'variante' | 'variantes' | 'analytics'

type RuleConfig = {
  label: string
  color: BadgeColor
  icon?: Component
}

const heroGradientId = `product-hero-${useId()}`
const route = useRoute()
const router = useRouter()
const store = useProdutoStore()
const uiStore = useUiStore()
const toast = useToast()

const produto = shallowRef<ProdutoBase | null>(null)
const resumoVariante = ref<ResumoVariante | null>(null)
const loading = ref(true)
const loadingResumoVariante = ref(false)
const loadError = ref('')
const summaryError = ref('')
let productRequest = 0
let summaryRequest = 0
let summaryVariant = ''
let productController: AbortController | undefined
let summaryController: AbortController | undefined
onScopeDispose(() => {
  productRequest++
  summaryRequest++
  productController?.abort()
  summaryController?.abort()
})
const activeTab = ref<ActiveTab>('variante')
const selectedVariantId = ref<string>('')

// Lightbox: ao clicar na imagem de uma variante, abre em tamanho maior.
const imagemPreview = ref<string>('')
function abrirImagem(imagem?: string | null) {
  if (imagem) imagemPreview.value = resolveFileUrl(imagem)
}

const variants = computed(() => produto.value?.variantes ?? [])
const selectedVariant = computed<ProdutoVariante | null>(() => {
  const id = Number(selectedVariantId.value)
  return variants.value.find((item) => Number(item.id) === id) ?? null
})

const margemLucroVariante = computed(() => {
  const resumo = resumoVariante.value
  if (!resumo?.faturamentoTotal) return 0
  return (Number(resumo.lucroLiquidoTotal || 0) / Number(resumo.faturamentoTotal)) * 100
})

const formatPercent = (value: number) =>
  `${Number(value || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`

const pageTitle = computed(() => {
  if (!produto.value) return 'Produto'
  if (!selectedVariant.value) return produto.value.nome
  return `${produto.value.nome} • ${selectedVariant.value.nomeVariante || 'Padrão'}`
})

const pageSubtitle = computed(() => {
  if (!produto.value) return 'Detalhes do produto'
  return `${produto.value.categoria || 'Sem categoria'} • ${produto.value.totalVariantes ?? variants.value.length} variante(s) cadastrada(s)`
})

const number = (value: number | string | null | undefined) =>
  Number(value ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 3 })
const quantity = (value: number | string | null | undefined) =>
  `${number(value)} ${selectedVariant.value?.unidade || 'un'}`
const summaryCards = computed(() => [
  {
    label: 'Valor em estoque',
    value: formatCurrencyBR(Number(resumoVariante.value?.valorEstoque || 0)),
    description: 'Estoque da variante selecionada',
    icon: Warehouse,
    tone: 'primary',
    iconClass: 'bg-primary/10 text-primary',
  },
  {
    label: 'Estoque atual',
    value: quantity(resumoVariante.value?.estoqueAtual),
    description: 'Saldo das movimentações concluídas',
    icon: Boxes,
    tone: 'primary',
    iconClass: 'bg-primary/10 text-primary',
  },
  {
    label: 'Faturamento total',
    value: formatCurrencyBR(Number(resumoVariante.value?.faturamentoTotal || 0)),
    description: 'Resultado acumulado da variante',
    icon: CircleDollarSign,
    tone: 'income',
    iconClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  {
    label: 'Lucro líquido total',
    value: formatCurrencyBR(Number(resumoVariante.value?.lucroLiquidoTotal || 0)),
    description: `Margem: ${formatPercent(margemLucroVariante.value)}`,
    icon: TrendingUp,
    tone: resumoVariante.value && resumoVariante.value.lucroLiquidoTotal < 0 ? 'expense' : 'income',
    iconClass:
      resumoVariante.value && resumoVariante.value.lucroLiquidoTotal < 0
        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
])
const movementFields = computed(() => [
  { label: 'Entradas concluídas', value: quantity(resumoVariante.value?.totalEntradas) },
  { label: 'Saídas concluídas', value: quantity(resumoVariante.value?.totalSaidas) },
  {
    label: 'Reposições concluídas',
    value: `${number(resumoVariante.value?.totalReposicoes)} reposição(ões)`,
  },
  {
    label: 'Valor das reposições',
    value: formatCurrencyBR(Number(resumoVariante.value?.valorReposicoes || 0)),
  },
  {
    label: 'Valor das vendas',
    value: formatCurrencyBR(Number(resumoVariante.value?.valorVendas || 0)),
  },
])
const priceFields = computed(() => [
  { label: 'Preço de venda', value: formatCurrencyBR(Number(selectedVariant.value?.preco || 0)) },
  {
    label: 'Preço de compra',
    value: formatCurrencyBR(Number(selectedVariant.value?.precoCompra || 0)),
  },
  { label: 'Markup', value: formatPercent(resumoVariante.value?.markup || 0) },
  { label: 'Margem de lucro', value: formatPercent(margemLucroVariante.value) },
])
const variantFields = computed(() => [
  { label: 'Código', value: selectedVariant.value?.codigo || 'Sem código', icon: Hash },
  { label: 'Unidade', value: selectedVariant.value?.unidade || 'un', icon: Ruler },
  {
    label: 'Preço de venda',
    value: formatCurrencyBR(Number(selectedVariant.value?.preco || 0)),
    icon: Tag,
  },
  {
    label: 'Preço de compra',
    value: formatCurrencyBR(Number(selectedVariant.value?.precoCompra || 0)),
    icon: CircleDollarSign,
  },
  { label: 'Estoque atual', value: quantity(selectedVariant.value?.estoque), icon: Boxes },
  { label: 'Estoque mínimo', value: quantity(selectedVariant.value?.minimo), icon: Warehouse },
])
const productFields = computed(() => [
  { label: 'Produto base', value: produto.value?.nome || 'Sem nome', icon: Package },
  { label: 'Categoria', value: produto.value?.categoria || 'Sem categoria', icon: Tag },
  {
    label: 'Variantes cadastradas',
    value: number(produto.value?.totalVariantes ?? variants.value.length),
    icon: Boxes,
  },
  {
    label: 'Estoque total monitorado',
    value: `${number(produto.value?.estoqueTotal)} ${produto.value?.unidade || 'un'}`,
    icon: Warehouse,
  },
])

const productStatusBadge = computed(() => getStatusBadge(produto.value?.status))
const variantStatusBadge = computed(() => getStatusBadge(selectedVariant.value?.status))
const variantStockBadge = computed(() =>
  getStockBadge(
    selectedVariant.value?.estoque,
    selectedVariant.value?.minimo,
    selectedVariant.value?.controlaEstoque,
  ),
)
const variantRules = computed(() => getRuleBadges(selectedVariant.value))

function getStatusBadge(status?: string) {
  switch (status) {
    case 'ATIVO':
      return { label: 'Ativo', color: 'green' as BadgeColor, icon: BadgeCheck }
    case 'INATIVO':
      return { label: 'Inativo', color: 'gray' as BadgeColor, icon: CircleOff }
    case 'BLOQUEADO':
      return { label: 'Bloqueado', color: 'red' as BadgeColor, icon: CircleAlert }
    default:
      return { label: status || 'Sem status', color: 'gray' as BadgeColor, icon: CircleOff }
  }
}

function getStockBadge(
  estoque?: number | string | null,
  minimo?: number | string | null,
  controlaEstoque?: boolean | null,
) {
  if (controlaEstoque === false) {
    return { label: 'Sem controle', color: 'gray' as BadgeColor, icon: Boxes }
  }

  const current = Number(estoque ?? 0)
  const minimum = Number(minimo ?? 0)

  if (current <= 0) {
    return { label: 'Sem estoque', color: 'red' as BadgeColor, icon: CircleAlert }
  }

  if (current <= minimum) {
    return { label: 'Baixo', color: 'orange' as BadgeColor, icon: CircleAlert }
  }

  return { label: 'Ok', color: 'emerald' as BadgeColor, icon: BadgeCheck }
}

function getRuleBadges(
  item?: Pick<
    ProdutoBase,
    'entradas' | 'saidas' | 'controlaEstoque' | 'producaoLocal' | 'mostrarNoPdv' | 'materiaPrima'
  > | null,
): RuleConfig[] {
  if (!item) return []

  const rules: RuleConfig[] = []

  if (item.entradas !== false) {
    rules.push({ label: 'Entradas', color: 'emerald', icon: ArchiveRestore })
  }

  if (item.saidas !== false) {
    rules.push({ label: 'Saídas', color: 'green', icon: BadgeCheck })
  }

  if (item.controlaEstoque !== false) {
    rules.push({ label: 'Controla estoque', color: 'yellow', icon: Boxes })
  }

  if (item.mostrarNoPdv !== false) {
    rules.push({ label: 'Visível no PDV', color: 'blue', icon: CircleDollarSign })
  }

  if (item.producaoLocal) {
    rules.push({ label: 'Produção local', color: 'purple', icon: Package })
  }

  if (item.materiaPrima) {
    rules.push({ label: 'Matéria-prima', color: 'violet', icon: Tag })
  }

  return rules
}

async function loadProduto() {
  const requestId = ++productRequest
  productController?.abort()
  const controller = new AbortController()
  productController = controller
  const id = Number(route.query.id)
  if (!id || Number.isNaN(id)) {
    loadError.value = 'ID de produto inválido. Volte à listagem e selecione um produto.'
    loading.value = false
    return
  }

  try {
    loading.value = true
    loadError.value = ''
    const response = await ProdutoRepository.get(id, controller.signal)
    if (requestId !== productRequest) return
    produto.value = response.data

    const variantFromQuery = Number(route.query.varianteId)
    const hasVariantFromQuery =
      !Number.isNaN(variantFromQuery) &&
      response.data?.variantes?.some(
        (item: ProdutoVariante) => Number(item.id) === variantFromQuery,
      )

    const nextVariantId = hasVariantFromQuery
      ? String(variantFromQuery)
      : selectedVariantId.value &&
          response.data?.variantes?.some(
            (item: ProdutoVariante) => Number(item.id) === Number(selectedVariantId.value),
          )
        ? selectedVariantId.value
        : String(response.data?.variantePadraoId || response.data?.variantes?.[0]?.id || '')

    selectedVariantId.value = nextVariantId
  } catch (error) {
    if (requestId === productRequest && !controller.signal.aborted)
      loadError.value = 'Não foi possível carregar o produto. Tente novamente.'
  } finally {
    if (requestId === productRequest) loading.value = false
  }
}

async function loadResumoVariante() {
  const requestId = ++summaryRequest
  summaryController?.abort()
  const controller = new AbortController()
  summaryController = controller
  const variantId = selectedVariantId.value
  if (summaryVariant !== variantId) resumoVariante.value = null
  summaryVariant = variantId
  summaryError.value = ''
  if (!selectedVariantId.value) {
    resumoVariante.value = null
    loadingResumoVariante.value = false
    return
  }

  try {
    loadingResumoVariante.value = true
    const result = await ProdutoVarianteRepository.resumo(Number(variantId), controller.signal)
    if (requestId === summaryRequest && selectedVariantId.value === variantId)
      resumoVariante.value = result
  } catch (error) {
    if (requestId === summaryRequest && !controller.signal.aborted)
      summaryError.value = 'Não foi possível atualizar o resumo desta variante.'
  } finally {
    if (requestId === summaryRequest) loadingResumoVariante.value = false
  }
}

async function reloadDetalhes() {
  const previousVariant = selectedVariantId.value
  await loadProduto()
  // A seleção nova já dispara o watcher; não consultar o mesmo resumo duas vezes.
  if (previousVariant === selectedVariantId.value) await loadResumoVariante()
}

function syncVariantQueryParam() {
  const currentVariantId = selectedVariantId.value || undefined
  router.replace({
    query: {
      ...route.query,
      varianteId: currentVariantId,
    },
  })
}

function openReposicao() {
  if (!selectedVariant.value?.id) return toast.error('Selecione uma variante')
  store.idMutation = selectedVariant.value.id
  store.openModalReposicao = true
}

function focusVariant(varianteId?: number) {
  if (!varianteId) return
  selectedVariantId.value = String(varianteId)
  activeTab.value = 'variante'
}

function openReposicaoVariante(varianteId?: number) {
  if (!varianteId) return toast.error('Selecione uma variante')
  store.idMutation = varianteId
  store.openModalReposicao = true
}

function openDescarte() {
  if (!selectedVariant.value?.id) return toast.error('Selecione uma variante')
  store.idMutation = selectedVariant.value.id
  store.openModalDescarte = true
}

function openDescarteVariante(varianteId?: number) {
  if (!varianteId) return toast.error('Selecione uma variante')
  store.idMutation = varianteId
  store.openModalDescarte = true
}

function openRelatorio(defaultType: 'movimentacoes' | 'vendas' | 'lucro' = 'movimentacoes') {
  if (!selectedVariant.value?.id) return toast.error('Selecione uma variante')

  store.openReportModal({
    reportType: defaultType,
    scope: 'variante',
    targetId: selectedVariant.value.id,
    targetLabel: `${produto.value?.nome || selectedVariant.value.produtoBaseNome || 'Produto'} / ${selectedVariant.value.nomeVariante || 'Padrão'}`,
  })
}

function openEtiquetas() {
  if (!selectedVariant.value?.id) return toast.error('Selecione uma variante')
  store.idMutation = selectedVariant.value.id
  store.openModalEtiquetas = true
}

async function deletarProdutoBase() {
  if (!produto.value?.id) return
  const confirm = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Excluir produto',
    message: 'Tem certeza que deseja excluir este produto base e todas as variantes?',
    confirmText: 'Sim, excluir!',
  })
  if (!confirm) return

  try {
    await ProdutoRepository.remove(produto.value.id)
    store.updateTable()
    toast.success('Produto deletado com sucesso')
    router.push('/produtos')
  } catch (error) {
    console.log(error)
    toast.error('Erro ao deletar o produto')
  }
}

async function deletarVariante(varianteId?: number) {
  if (!varianteId) return
  const confirm = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Excluir variante',
    message: 'Tem certeza que deseja excluir esta variante?',
    confirmText: 'Sim, excluir!',
  })
  if (!confirm) return

  try {
    await ProdutoVarianteRepository.remove(varianteId)
    toast.success('Variante excluída com sucesso')
    await reloadDetalhes()
    store.updateTable()
  } catch (error: any) {
    console.log(error)
    toast.error(error?.response?.data?.message || 'Erro ao excluir a variante')
  }
}

watch(selectedVariantId, () => {
  syncVariantQueryParam()
  loadResumoVariante()
})

watch(
  () => [
    store.openModal,
    store.openModalVariante,
    store.openModalReposicao,
    store.openModalDescarte,
    store.openModalRelatorio,
  ],
  (
    [produtoModal, varianteModal, reposicaoModal, descarteModal, relatorioModal],
    [prevProduto, prevVariante, prevReposicao, prevDescarte, prevRelatorio],
  ) => {
    const closedAny =
      (prevProduto && !produtoModal) ||
      (prevVariante && !varianteModal) ||
      (prevReposicao && !reposicaoModal) ||
      (prevDescarte && !descarteModal) ||
      (prevRelatorio && !relatorioModal)

    if (closedAny) {
      reloadDetalhes()
    }
  },
)

onMounted(loadProduto)
</script>

<template>
  <div class="product-profile products-workspace operations-workspace min-w-0 space-y-4 pb-8">
    <div
      v-if="loadError"
      role="alert"
      class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 p-4 text-sm"
    >
      <p>{{ loadError }}</p>
      <Button variant="outline" size="sm" @click="loadProduto">Tentar novamente</Button>
    </div>
    <ProductLoadingState v-if="loading && !produto" />
    <template v-else-if="produto">
      <div class="sr-only" role="status" aria-live="polite">
        <span v-if="loading">Atualizando detalhes…</span>
      </div>
      <Tabs v-model="activeTab" class="min-w-0 space-y-4">
        <Card
          class="product-profile-hero relative isolate overflow-hidden rounded-2xl"
          :aria-busy="loading"
        >
          <svg
            viewBox="0 0 1000 180"
            preserveAspectRatio="none"
            class="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden h-full w-3/4 opacity-80 md:block"
            aria-hidden="true"
          >
            <defs>
              <linearGradient :id="heroGradientId" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stop-color="currentColor" stop-opacity="0" />
                <stop offset="0.5" stop-color="currentColor" stop-opacity="0.35" />
                <stop offset="1" stop-color="currentColor" stop-opacity="0.03" />
              </linearGradient>
            </defs>
            <path
              d="M280 180 C360 176 368 62 468 54 C550 45 597 149 697 136 C797 123 798 8 885 0 H1000 V180 Z"
              :fill="`url(#${heroGradientId})`"
            />
            <path
              d="M280 180 C360 176 368 62 468 54 C550 45 597 149 697 136 C797 123 798 8 885 0 M470 180 C543 130 563 20 674 0"
              fill="none"
              stroke="currentColor"
              stroke-opacity="0.5"
              stroke-width="1"
            />
          </svg>
          <CardHeader
            class="flex flex-col gap-4 space-y-0 p-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:p-5"
          >
            <div class="flex min-w-0 items-center gap-4 sm:flex-1 sm:gap-5">
              <button
                v-if="selectedVariant?.imagem || produto.imagem"
                type="button"
                class="size-16 shrink-0 overflow-hidden rounded-2xl border border-border bg-primary/10 sm:size-[4.75rem]"
                aria-label="Ampliar imagem do produto"
                @click="abrirImagem(selectedVariant?.imagem || produto.imagem)"
              >
                <img
                  :src="resolveFileUrl(selectedVariant?.imagem || produto.imagem)"
                  alt="Imagem do produto"
                  class="size-full object-cover"
                />
              </button>
              <div
                v-else
                class="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground sm:size-[4.75rem]"
              >
                <Package class="size-8" aria-hidden="true" />
              </div>
              <div class="min-w-0">
                <h1
                  class="break-words text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-[1.75rem]"
                >
                  {{ pageTitle }}
                </h1>
                <div class="mt-2 flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">Produto</Badge>
                  <BadgeCell
                    :label="productStatusBadge.label"
                    :color="productStatusBadge.color"
                    :icon="productStatusBadge.icon"
                    :capitalize="false"
                    size="sm"
                    aria-label="Situação do produto"
                  />
                </div>
                <p class="mt-1 text-xs text-muted-foreground">
                  {{ produto.Uid || `Produto #${produto.id}` }}
                </p>
                <p class="mt-2 break-words text-sm text-muted-foreground">{{ pageSubtitle }}</p>
              </div>
            </div>
            <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
              <Button variant="outline" class="bg-background/70" @click="goBack"
                ><ArrowLeft class="size-4" />Voltar</Button
              >
              <AppTooltip text="Atualizar produto e resumo da variante">
                <Button
                  variant="outline"
                  size="icon"
                  class="bg-background/70"
                  :disabled="loading || loadingResumoVariante"
                  aria-label="Atualizar produto"

                  @click="reloadDetalhes"
                  ><RefreshCw
                    class="size-4"
                    :class="{ 'motion-safe:animate-spin': loading || loadingResumoVariante }"
                  /><span class="sr-only">Atualizar</span></Button
                >
              </AppTooltip>
              <Button
                variant="outline"
                class="bg-background/70"
                @click="store.openUpdate(produto.id!)"
                ><Edit class="size-4" />Editar produto</Button
              >
              <Button @click="store.openSaveVariante(produto.id!)"
                ><PackagePlus class="size-4" />Nova variante</Button
              >
            </div>
          </CardHeader>
          <div
            class="flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-border/60 px-4 py-3 sm:px-5"
          >
            <div class="w-full max-w-full overflow-x-auto overflow-y-hidden pb-1 sm:w-auto">
              <TabsList
                aria-label="Detalhes do produto"
                class="flex h-auto w-full min-w-0 flex-row gap-1 overflow-visible rounded-md border p-1 sm:w-max"
              >
                <TabsTrigger value="variante" class="min-w-0 flex-1 px-2 text-xs [&>span]:gap-1 sm:px-3 sm:text-sm sm:[&>span]:gap-2"
                  ><Tag class="size-4" />Detalhes</TabsTrigger
                >
                <TabsTrigger value="variantes" class="min-w-0 flex-1 px-2 text-xs [&>span]:gap-1 sm:px-3 sm:text-sm sm:[&>span]:gap-2"
                  ><Boxes class="size-4" />Variantes</TabsTrigger
                >
                <TabsTrigger value="analytics" class="min-w-0 flex-1 px-2 text-xs [&>span]:gap-1 sm:px-3 sm:text-sm sm:[&>span]:gap-2"
                  ><BarChart3 class="size-4" />Analytics</TabsTrigger
                >
              </TabsList>
            </div>
            <div
              class="product-variant-actions flex min-w-0 max-w-full flex-wrap items-center gap-2"
              aria-label="Selecionar variante e ações"
            >
              <div class="w-full min-w-0 sm:w-60">
                <Select v-model="selectedVariantId" :disabled="!variants.length">
                  <SelectTrigger aria-label="Variante selecionada"
                    ><SelectValue placeholder="Selecione uma variante"
                  /></SelectTrigger>
                  <SelectContent
                    ><SelectItem v-for="item in variants" :key="item.id" :value="String(item.id)"
                      >{{ item.nomeVariante || 'Padrão' }} •
                      {{ item.codigo || 'Sem código' }}</SelectItem
                    ></SelectContent
                  >
                </Select>
              </div>
              <Button variant="outline" :disabled="!selectedVariant" @click="openReposicao"
                ><ArchiveRestore class="size-4" />Reposição</Button
              >
              <Button variant="outline" :disabled="!selectedVariant" @click="openDescarte"
                ><PackageX class="size-4" />Descarte</Button
              >
              <Button variant="outline" :disabled="!selectedVariant" @click="openEtiquetas"
                ><Tag class="size-4" />Etiquetas</Button
              >
              <DropdownMenu>
                <DropdownMenuTrigger as-child
                  ><Button variant="outline" :disabled="!selectedVariant"
                    ><FileBarChart class="size-4" />Relatórios<ChevronDown
                      class="size-3.5" /></Button
                ></DropdownMenuTrigger>
                <DropdownMenuContent align="end"
                  ><DropdownMenuItem @select="openRelatorio('movimentacoes')"
                    >Movimentações da variante</DropdownMenuItem
                  ><DropdownMenuItem @select="openRelatorio('vendas')"
                    >Vendas do item selecionado</DropdownMenuItem
                  ><DropdownMenuItem @select="openRelatorio('lucro')"
                    >Lucro da variante</DropdownMenuItem
                  ></DropdownMenuContent
                >
              </DropdownMenu>
              <AppTooltip text="Editar variante selecionada">
                <Button
                  variant="outline"
                  size="icon"
                  :disabled="!selectedVariant"
                  aria-label="Editar variante selecionada"

                  @click="store.openUpdateVariante(selectedVariant!.id!)"
                  ><PencilLine class="size-4"
                /></Button>
              </AppTooltip>
            </div>
          </div>
        </Card>

        <div class="grid min-w-0 grid-cols-1 items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_300px]">
          <div class="min-w-0">
            <TabsContent value="variante" class="mt-0 space-y-4">
              <section
                aria-label="Resumo da variante"
                class="min-w-0 space-y-4"
                :aria-busy="loadingResumoVariante"
              >
                <div>
                  <h2 class="flex items-center gap-2 text-base font-semibold">
                    <ShieldCheck class="size-4" />Resumo da variante
                  </h2>
                  <p class="mt-0.5 text-xs text-muted-foreground">
                    Estoque e resultado acumulado da variante selecionada, considerando as
                    movimentações concluídas.
                  </p>
                </div>
                <div class="sr-only" role="status" aria-live="polite">
                  <span v-if="loadingResumoVariante">Atualizando resumo da variante…</span>
                </div>
                <div
                  v-if="summaryError"
                  role="alert"
                  class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/30 p-4 text-sm"
                >
                  <p>{{ summaryError }}</p>
                  <Button variant="outline" size="sm" @click="loadResumoVariante"
                    >Tentar novamente</Button
                  >
                </div>
                <ProductLoadingState
                  v-if="loadingResumoVariante && !resumoVariante"
                  compact
                  label="Carregando resumo da variante…"
                />
                <template v-else-if="resumoVariante">
                  <div class="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <Card
                      v-for="item in summaryCards"
                      :key="item.label"
                      class="product-stat min-w-0"
                      :class="`product-stat--${item.tone}`"
                    >
                      <CardContent class="flex items-start gap-3 p-3.5"
                        ><span class="shrink-0 rounded-xl p-2.5" :class="item.iconClass"
                          ><component :is="item.icon" class="size-5" aria-hidden="true"
                        /></span>
                        <div class="min-w-0">
                          <p class="text-xs font-medium text-muted-foreground">{{ item.label }}</p>
                          <p
                            class="mt-0.5 break-words text-xl font-bold tracking-tight tabular-nums"
                          >
                            {{ maskMonetaryText(item.value) }}
                          </p>
                          <p class="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                            {{ maskMonetaryText(item.description) }}
                          </p>
                        </div></CardContent
                      >
                    </Card>
                  </div>
                  <div class="grid min-w-0 gap-4 lg:grid-cols-2">
                    <Card class="product-detail-card min-w-0"
                      ><CardHeader class="p-4 pb-2"
                        ><CardTitle class="flex items-center gap-2 text-sm"
                          ><ArrowRightLeft class="size-4" />Movimentações concluídas</CardTitle
                        ><CardDescription
                          >Entradas, saídas e reposições desta variante.</CardDescription
                        ></CardHeader
                      ><CardContent class="p-4 pt-0"
                        ><dl class="divide-y">
                          <div
                            v-for="item in movementFields"
                            :key="item.label"
                            class="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                          >
                            <dt class="text-muted-foreground">{{ item.label }}</dt>
                            <dd class="font-semibold tabular-nums">{{ maskMonetaryText(item.value) }}</dd>
                          </div>
                        </dl></CardContent
                      ></Card
                    >
                    <Card class="product-detail-card min-w-0"
                      ><CardHeader class="p-4 pb-2"
                        ><CardTitle class="flex items-center gap-2 text-sm"
                          ><CircleDollarSign class="size-4" />Preços e resultado</CardTitle
                        ><CardDescription
                          >Valores de cadastro e resultado acumulado da variante.</CardDescription
                        ></CardHeader
                      ><CardContent class="p-4 pt-0"
                        ><dl class="divide-y">
                          <div
                            v-for="item in priceFields"
                            :key="item.label"
                            class="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                          >
                            <dt class="text-muted-foreground">{{ item.label }}</dt>
                            <dd class="font-semibold tabular-nums">{{ maskMonetaryText(item.value) }}</dd>
                          </div>
                        </dl></CardContent
                      ></Card
                    >
                  </div>
                </template>
                <Card v-else class="product-detail-card"
                  ><CardContent class="p-4 text-sm text-muted-foreground"
                    >Resumo da variante indisponível.</CardContent
                  ></Card
                >
              </section>
            </TabsContent>
            <TabsContent value="variantes" class="mt-0 min-w-0">
              <Card class="product-detail-card min-w-0">
                <CardHeader class="flex flex-col gap-2 p-4 pb-3">
                  <div>
                    <CardTitle class="flex items-center gap-2">
                      <Boxes class="h-5 w-5" />
                      Variantes do produto
                    </CardTitle>
                    <CardDescription>
                      Selecione a variante que deseja analisar ou editar. O botão de foco abre a
                      primeira aba já com ela destacada.
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent class="min-w-0 p-4 pt-0">
                  <div :aria-busy="loading">
                    <div v-if="!variants.length" class="py-6">
                      <Empty>
                        <EmptyHeader>
                          <EmptyMedia variant="icon">
                            <Boxes class="h-5 w-5" />
                          </EmptyMedia>
                          <EmptyTitle>Nenhuma variante cadastrada</EmptyTitle>
                          <EmptyDescription
                            >Cadastre uma nova variante para começar a segmentar estoque e
                            preço.</EmptyDescription
                          >
                        </EmptyHeader>
                      </Empty>
                    </div>
                    <div
                      v-else
                      class="relative overflow-x-auto rounded-lg border border-border bg-background"
                    >
                      <Table class="min-w-full">
                        <TableHeader>
                          <TableRow
                            class="text-xs uppercase tracking-wide text-muted-foreground/80"
                          >
                            <TableHead>Variante</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Preço</TableHead>
                            <TableHead>Estoque</TableHead>
                            <TableHead class="hidden xl:table-cell">Regras</TableHead>
                            <TableHead class="text-right">Ações</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          <TableRow v-for="item in variants" :key="item.id">
                            <TableCell class="align-middle">
                              <div class="flex items-center gap-2.5">
                                <img
                                  v-if="item.imagem"
                                  :src="resolveFileUrl(item.imagem)"
                                  alt="Imagem da variante"
                                  class="h-9 w-9 shrink-0 cursor-zoom-in rounded-md border object-cover"
                                  @click="abrirImagem(item.imagem)"
                                />
                                <div class="flex flex-col gap-0">
                                  <div class="flex flex-wrap items-center gap-2">
                                    <span class="text-sm font-semibold text-foreground">
                                      {{ item.nomeVariante || 'Padrão' }}
                                    </span>
                                    <BadgeCell
                                      size="sm"
                                      :label="item.ehPadrao ? 'Padrão' : 'Variante'"
                                      :color="item.ehPadrao ? 'purple' : 'gray'"
                                      :icon="item.ehPadrao ? BadgeCheck : Boxes"
                                      :capitalize="true"
                                    />
                                  </div>
                                  <p class="text-[11px] text-muted-foreground">
                                    {{ item.codigo || 'Sem código' }} • {{ item.unidade || 'un' }}
                                  </p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell class="align-middle">
                              <BadgeCell
                                size="sm"
                                :label="getStatusBadge(item.status).label"
                                :color="getStatusBadge(item.status).color"
                                :icon="getStatusBadge(item.status).icon"
                                :capitalize="false"
                              />
                            </TableCell>
                            <TableCell class="align-middle text-sm font-medium">
                              {{ privateCurrency(Number(item.preco || 0)) }}
                            </TableCell>
                            <TableCell class="align-middle">
                              <div class="flex gap-2 items-center">
                                <span class="text-sm text-foreground"
                                  >{{ item.estoque }} {{ item.unidade || 'un' }}
                                </span>
                                <BadgeCell
                                  size="sm"
                                  :label="
                                    getStockBadge(item.estoque, item.minimo, item.controlaEstoque)
                                      .label
                                  "
                                  :color="
                                    getStockBadge(item.estoque, item.minimo, item.controlaEstoque)
                                      .color
                                  "
                                  :icon="
                                    getStockBadge(item.estoque, item.minimo, item.controlaEstoque)
                                      .icon
                                  "
                                  :capitalize="false"
                                />
                              </div>
                            </TableCell>
                            <TableCell class="hidden align-middle xl:table-cell">
                              <div class="flex flex-wrap gap-1.5">
                                <BadgeCell
                                  v-for="rule in getRuleBadges(item)"
                                  :key="`${item.id}-${rule.label}`"
                                  :label="rule.label"
                                  :color="rule.color"
                                  :icon="rule.icon"
                                  :capitalize="false"
                                  size="sm"
                                />
                              </div>
                            </TableCell>
                            <TableCell class="align-middle text-right">
                              <div class="inline-flex items-center justify-end gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  class="h-8 w-8"
                                  v-tooltip="'Focar esta variante'"
                                  :aria-label="`Focar variante ${item.nomeVariante || 'Padrão'}`"
                                  @click="focusVariant(item.id)"
                                >
                                  <Box class="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  class="h-8 w-8"
                                  v-tooltip="'Editar variante'"
                                  :aria-label="`Editar variante ${item.nomeVariante || 'Padrão'}`"
                                  @click="store.openUpdateVariante(item.id!)"
                                >
                                  <PencilLine class="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  class="h-8 w-8"
                                  v-tooltip="'Reposição de estoque'"
                                  :aria-label="`Repor estoque da variante ${item.nomeVariante || 'Padrão'}`"
                                  @click="openReposicaoVariante(item.id)"
                                >
                                  <ArchiveRestore class="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  class="h-8 w-8"
                                  v-tooltip="'Descarte de estoque'"
                                  :aria-label="`Descartar estoque da variante ${item.nomeVariante || 'Padrão'}`"
                                  @click="openDescarteVariante(item.id)"
                                >
                                  <PackageX class="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  class="h-8 w-8 text-red-600 hover:text-red-700"
                                  v-tooltip="
                                    item.ehPadrao
                                      ? 'Variante padrão não pode ser excluída'
                                      : 'Excluir variante'
                                  "
                                  :disabled="item.ehPadrao"
                                  :aria-label="`Excluir variante ${item.nomeVariante || 'Padrão'}`"
                                  @click="deletarVariante(item.id)"
                                >
                                  <Trash2 class="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="analytics" class="mt-0 min-w-0 space-y-4"
              ><ProdutoAnalytics
                v-if="activeTab === 'analytics' && produto.id"
                :produto-id="produto.id"
                :variantes="variants"
            /></TabsContent>
          </div>

          <aside
            class="grid min-w-0 content-start gap-4 md:grid-cols-2 2xl:grid-cols-1"
            aria-label="Dados do produto e da variante"
          >
            <Card class="product-detail-card min-w-0">
              <CardHeader
                class="flex flex-row items-center justify-between gap-2 space-y-0 p-4 pb-2"
                ><CardTitle class="text-base">Dados da variante</CardTitle
                ><Button
                  v-if="selectedVariant"
                  variant="ghost"
                  size="icon"
                  class="size-8 shrink-0"
                  aria-label="Editar dados da variante"
                  @click="store.openUpdateVariante(selectedVariant.id!)"
                  ><PencilLine class="size-4" /></Button
              ></CardHeader>
              <CardContent v-if="selectedVariant" class="space-y-4 p-4 pt-0">
                <div>
                  <p class="break-words text-sm font-semibold">
                    {{ selectedVariant.nomeVariante || 'Padrão' }}
                  </p>
                  <div class="mt-2 flex flex-wrap items-center gap-2">
                    <BadgeCell
                      :label="variantStatusBadge.label"
                      :color="variantStatusBadge.color"
                      :icon="variantStatusBadge.icon"
                      :capitalize="false"
                      size="sm"
                    /><BadgeCell
                      :label="variantStockBadge.label"
                      :color="variantStockBadge.color"
                      :icon="variantStockBadge.icon"
                      :capitalize="false"
                      size="sm"
                    /><Badge variant="outline">{{
                      selectedVariant.ehPadrao ? 'Variante padrão' : 'Variante auxiliar'
                    }}</Badge>
                  </div>
                </div>
                <dl class="space-y-3.5">
                  <div
                    v-for="field in variantFields"
                    :key="field.label"
                    class="flex items-start gap-3"
                  >
                    <component
                      :is="field.icon"
                      class="mt-0.5 size-[1.125rem] shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <div class="min-w-0">
                      <dt class="text-xs text-muted-foreground">{{ field.label }}</dt>
                      <dd class="mt-0.5 break-words text-sm font-medium [overflow-wrap:anywhere]">
                        {{ field.value }}
                      </dd>
                    </div>
                  </div>
                </dl>
                <div class="space-y-2 border-t pt-3">
                  <p class="text-xs font-medium text-muted-foreground">Descrição da variante</p>
                  <p
                    class="whitespace-pre-wrap break-words text-sm leading-relaxed [overflow-wrap:anywhere]"
                  >
                    {{ selectedVariant.descricao || 'Sem descrição adicional para esta variante.' }}
                  </p>
                </div>
                <div class="space-y-2 border-t pt-3">
                  <p class="text-xs font-medium text-muted-foreground">Regras da variante</p>
                  <div class="flex flex-wrap gap-2">
                    <BadgeCell
                      v-for="rule in variantRules"
                      :key="rule.label"
                      :label="rule.label"
                      :color="rule.color"
                      :icon="rule.icon"
                      :capitalize="false"
                      size="sm"
                    />
                  </div>
                </div>
              </CardContent>
              <CardContent v-else class="p-4 pt-0 text-sm text-muted-foreground"
                >Nenhuma variante selecionada.</CardContent
              >
            </Card>
            <Card class="product-detail-card min-w-0">
              <CardHeader
                class="flex flex-row items-center justify-between gap-2 space-y-0 p-4 pb-2"
                ><CardTitle class="text-base">Dados do produto</CardTitle
                ><Button
                  variant="ghost"
                  size="icon"
                  class="size-8 shrink-0"
                  aria-label="Editar dados do produto"
                  @click="store.openUpdate(produto.id!)"
                  ><Edit class="size-4" /></Button
              ></CardHeader>
              <CardContent class="space-y-4 p-4 pt-0"
                ><dl class="space-y-3.5">
                  <div
                    v-for="field in productFields"
                    :key="field.label"
                    class="flex items-start gap-3"
                  >
                    <component
                      :is="field.icon"
                      class="mt-0.5 size-[1.125rem] shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <div class="min-w-0">
                      <dt class="text-xs text-muted-foreground">{{ field.label }}</dt>
                      <dd class="mt-0.5 break-words text-sm font-medium [overflow-wrap:anywhere]">
                        {{ field.value }}
                      </dd>
                    </div>
                  </div>
                </dl>
                <p
                  v-if="produto.descricao"
                  class="whitespace-pre-wrap break-words border-t pt-3 text-sm leading-relaxed [overflow-wrap:anywhere]"
                >
                  {{ produto.descricao }}
                </p>
                <div class="border-t pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    class="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    @click="deletarProdutoBase"
                    ><Trash2 class="size-4" />Excluir produto</Button
                  >
                </div></CardContent
              >
            </Card>
          </aside>
        </div>
      </Tabs>
      <MobileBottomBar v-if="uiStore.isMobile">
        <button
          type="button"
          @click="store.openUpdate(produto?.id!)"
          class="flex flex-col items-center text-foreground transition hover:text-primary"
        >
          <PencilLine />
          <span class="text-xs">Editar</span>
        </button>
        <button
          type="button"
          @click="store.openSaveVariante(produto?.id!)"
          class="flex flex-col items-center text-foreground transition hover:text-primary"
        >
          <PackagePlus />
          <span class="text-xs">Variante</span>
        </button>
        <button
          type="button"
          @click="openRelatorio('vendas')"
          class="flex flex-col items-center text-foreground transition hover:text-primary"
        >
          <FileBarChart />
          <span class="text-xs">Relatórios</span>
        </button>
        <button
          type="button"
          @click="goBack"
          class="flex flex-col items-center text-foreground transition hover:text-primary"
        >
          <Undo2 />
          <span class="text-xs">Voltar</span>
        </button>
      </MobileBottomBar>

      <ModalProdutos />
      <ModalVariante />
      <ModalReposicao />
      <ModalDescarte />
      <ModalRelatorio />
      <GerarEtiquetas />

      <!-- Lightbox da imagem da variante (teleportado para o body para ocupar a viewport inteira,
         sem sofrer recorte por containers/transform da página). -->
      <Teleport to="body">
        <div
          v-if="imagemPreview"
          class="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
          @click="imagemPreview = ''"
        >
          <img
            :src="imagemPreview"
            alt="Imagem da variante"
            class="max-h-[95vh] max-w-[95vw] rounded-lg object-contain shadow-2xl"
            @click.stop
          />
          <button
            type="button"
            class="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label="Fechar imagem ampliada"
            @click="imagemPreview = ''"
          >
            <X class="h-5 w-5" />
          </button>
        </div>
      </Teleport>
    </template>
  </div>
</template>

<style scoped>
.product-profile .product-profile-hero {
  border-color: hsl(var(--primary) / 0.35);
  background:
    radial-gradient(ellipse at 70% 115%, hsl(var(--primary) / 0.18), transparent 62%),
    linear-gradient(120deg, hsl(var(--card)), hsl(var(--background)));
  box-shadow: none;
}
.product-profile-hero > svg {
  color: hsl(var(--primary));
}
.product-profile :deep(.operation-surface) {
  min-width: 0;
  border-color: hsl(var(--border) / 0.85);
  background: linear-gradient(145deg, hsl(var(--card)), hsl(var(--primary) / 0.035));
  box-shadow: none;
}
.product-profile .product-stat {
  --stat-accent: var(--primary);
  background: linear-gradient(135deg, hsl(var(--stat-accent) / 0.1), hsl(var(--card)) 80%);
  border-color: hsl(var(--stat-accent) / 0.18);
}
.product-profile .product-stat--income {
  --stat-accent: 160 84% 39%;
}
.product-profile .product-stat--expense {
  --stat-accent: 38 92% 50%;
}
html[data-low-color='true'] .product-profile .product-stat {
  --stat-accent: var(--muted-foreground);
}
@media (max-width: 767px) {
  .product-variant-actions :deep(button) {
    min-height: 44px;
  }
}
</style>
