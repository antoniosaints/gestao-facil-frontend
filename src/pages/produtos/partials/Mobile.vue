<script setup lang="ts">
import { vTableTextTooltips } from '@/directives/tableTextTooltips'
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { AppTooltip } from '@/components/ui/tooltip'
import { useMobileFilterFeedback } from '@/composables/useFilterFeedback'
import MobileBottomBar from '@/components/mobile/MobileBottomBar.vue'
import { onMounted, onScopeDispose, ref, shallowRef, watch, inject } from 'vue'
import http from '@/utils/axios'
import { useToast } from 'vue-toastification'
import { useConfirm } from '@/composables/useConfirm'
import { ProdutoRepository, ProdutoVarianteRepository } from '@/repositories/produto-repository'
import { useProdutoStore } from '@/stores/produtos/useProduto'
import type { ProdutoBase, ProdutoVariante } from '@/types/schemas'

import ModalView from '@/components/formulario/ModalView.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  ArchiveRestore,
  ArrowLeft,
  ArrowRight,
  BadgePlus,
  BarChart3,
  Boxes,
  Eye,
  FileChartLine,
  FolderTree,
  Layers3,
  Menu,
  Package2,
  PackageX,
  PenLine,
  Plus,
  Search,
  Trash,
  RefreshCw,
} from 'lucide-vue-next'
import router from '@/router'

const store = useProdutoStore()
const openFilter = inject('openModalFiltroProdutos', ref(false))
const toast = useToast()

const dataMobile = shallowRef<Array<ProdutoBase | ProdutoVariante>>([])
const currentPage = ref(1)
const totalPages = ref(1)
const loading = ref(true)
const emit = defineEmits<{ 'loading-change': [loading: boolean] }>()
watch(loading, (value) => emit('loading-change', value), { immediate: true })

const error = ref('')
const searchQuery = ref(store.tableSearch)
const requestedPage = ref(1)
let latestRequest = 0
let controller: AbortController | undefined
let displayedMode = store.filters.listingMode
const showModalBuscarProdutos = ref(false)
const showDrawerProdutos = ref(false)

function getStatusColor(status?: string) {
  switch (status) {
    case 'ATIVO':
      return 'text-green-700 dark:text-green-400'
    case 'INATIVO':
      return 'text-gray-500 dark:text-gray-400'
    case 'BLOQUEADO':
      return 'text-red-500 dark:text-red-400'
    default:
      return 'text-gray-500 dark:text-gray-400'
  }
}

function getBaseSecondaryText(row: ProdutoBase) {
  return `${row.totalVariantes || 0} variante(s) • ${row.estoqueTotal || 0} ${row.unidade || 'un'} em estoque`
}

function getVariantSecondaryText(row: ProdutoVariante) {
  return `${row.produtoBaseNome || row.nome} • ${row.estoque || 0} ${row.unidade || 'un'} em estoque`
}

async function renderMobile(page = 1) {
  const requestId = ++latestRequest
  controller?.abort()
  const requestController = new AbortController()
  controller = requestController
  requestedPage.value = page
  if (displayedMode !== store.filters.listingMode) {
    dataMobile.value = []
    displayedMode = store.filters.listingMode
  }
  loading.value = true
  error.value = ''
  store.setTableSearch(searchQuery.value)
  try {
    const response = await http.get('/produtos', {
      signal: requestController.signal,
      params: {
        search: searchQuery.value,
        pageSize: 10,
        sortBy: 'id',
        order: 'asc',
        page,
        listingMode: store.filters.listingMode,
        status: store.filters.status || undefined,
        categoriaId: store.filters.categoriaId || undefined,
        estoqueBaixo: store.filters.estoqueBaixo !== 'TODOS' ? store.filters.estoqueBaixo : undefined,
        maisVendas: store.filters.maisVendas !== 'TODOS' ? store.filters.maisVendas : undefined,
      },
    })
    if (requestId !== latestRequest) return
    // Usa o mesmo endpoint e contrato do desktop. A troca de viewport não
    // depende mais da rota legada /mobile/data nem de response.pagination.
    const payload = response.data
    if (!Array.isArray(payload?.data)) throw new Error('Resposta inválida da listagem de produtos.')
    const pages = Math.max(1, Number(payload.totalPages) || Math.ceil(Number(payload.total || 0) / 10) || 1)
    if (page > pages && Number(payload.total) > 0) {
      await renderMobile(pages)
      return
    }
    dataMobile.value = payload.data
    currentPage.value = Math.min(Math.max(1, Number(payload.page) || page), pages)
    totalPages.value = pages
    showModalBuscarProdutos.value = false
  } catch (cause: any) {
    if (requestId === latestRequest && !requestController.signal.aborted) {
      console.error('Erro ao carregar a listagem de produtos:', cause)
      error.value = cause?.response?.data?.message || 'Não foi possível carregar os produtos. Tente novamente.'
    }
  } finally {
    if (requestId === latestRequest) loading.value = false
  }
}
onScopeDispose(() => { latestRequest++; controller?.abort() })

function previousPage() {
  if (currentPage.value > 1) renderMobile(currentPage.value - 1)
}

function nextPage() {
  if (currentPage.value < totalPages.value) renderMobile(currentPage.value + 1)
}

function openSaveProduto() {
  showDrawerProdutos.value = false
  store.openSave()
}

function openSaveVariante() {
  showDrawerProdutos.value = false
  store.openSaveVariante()
}

function openDashboard() {
  showDrawerProdutos.value = false
  router.push('/produtos/dashboard')
}

function openCategorias() {
  showDrawerProdutos.value = false
  router.push('/produtos/categorias')
}

function openCatalogoReport() {
  showDrawerProdutos.value = false
  store.openReportModal({ reportType: 'catalogo' })
}

function switchListingMode(mode: 'base' | 'variante') {
  showDrawerProdutos.value = false
  store.updateListingMode(mode)
}

function openModalReposicao(varianteId?: number | null) {
  if (!varianteId) return toast.error('Variante padrão não encontrada')
  store.idMutation = varianteId
  store.openModalReposicao = true
}

function openModalDescarte(varianteId?: number | null) {
  if (!varianteId) return toast.error('Variante nao encontrada')
  store.idMutation = varianteId
  store.openModalDescarte = true
}

function gerarRelatorioVariante(varianteId?: number | null) {
  if (!varianteId) return toast.error('Variante não encontrada')
  store.openReportModal({
    reportType: 'movimentacoes',
    scope: 'variante',
    targetId: varianteId,
  })
}

function openCentralRelatoriosProduto(produtoId?: number | null) {
  if (!produtoId) return toast.error('Produto base não encontrado')
  store.openReportModal({
    reportType: 'vendas',
    scope: 'produto-base',
    targetId: produtoId,
  })
}

async function deletar(id: number) {
  if (!id) return toast.error('ID não informado')
  const confirm = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Excluir produto',
    message: 'Tem certeza que deseja excluir este produto base e suas variantes?',
    confirmText: 'Sim, excluir!',
  })
  if (!confirm) return
  try {
    await ProdutoRepository.remove(id)
    store.updateTable()
    toast.success('Produto deletado com sucesso')
  } catch (error) {
    console.log(error)
    toast.error('Erro ao deletar o produto')
  }
}

async function deletarVariante(id: number) {
  if (!id) return toast.error('ID não informado')
  const confirm = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Excluir variante',
    message: 'Tem certeza que deseja excluir esta variante?',
    confirmText: 'Sim, excluir!',
  })
  if (!confirm) return
  try {
    await ProdutoVarianteRepository.remove(id)
    store.updateTable()
    toast.success('Variante deletada com sucesso')
  } catch (error) {
    console.log(error)
    toast.error('Erro ao deletar a variante')
  }
}

watch(
  () => [store.filters.update, store.clearSearchToken],
  () => {
    if (!store.tableSearch) searchQuery.value = ''
    renderMobile()
  },
)

onMounted(() => renderMobile())

useMobileFilterFeedback(searchQuery)
</script>

<template>
  <div v-table-text-tooltips class="mt-2 flex flex-col gap-2">
    <div class="flex min-h-7 items-center gap-2 text-xs text-muted-foreground" role="status" aria-live="polite" aria-atomic="true">
      <template v-if="loading"><RefreshCw class="size-3.5 motion-safe:animate-spin" aria-hidden="true" />{{ dataMobile.length ? 'Atualizando produtos…' : 'Carregando produtos…' }}</template>
      <span v-else-if="!error">Página {{ currentPage }} de {{ Math.max(1, totalPages) }}</span>
    </div>
    <div v-if="error" role="alert" class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
      <p>{{ error }}</p><Button variant="outline" size="sm" @click="renderMobile(requestedPage)">Tentar novamente</Button>
    </div>
    <div v-if="loading && !dataMobile.length" class="space-y-3" aria-busy="true" aria-label="Carregando produtos">
      <div v-for="index in 3" :key="index" class="space-y-4 rounded-2xl border border-border/80 bg-card p-4" aria-hidden="true">
        <div class="flex justify-between gap-4"><div class="h-3 w-20 rounded bg-muted/70" /><div class="h-4 w-16 rounded bg-muted/70" /></div>
        <div class="h-3 w-1/3 rounded bg-muted/70" /><div class="h-4 w-3/4 rounded bg-muted/70" /><div class="h-3 w-1/2 rounded bg-muted/70" /><div class="h-11 rounded-md bg-muted/50" />
      </div>
    </div>

    <div v-else class="flex flex-col gap-3" :aria-busy="loading">
      <div
        v-if="dataMobile.length === 0 && !error"
        class="flex min-h-64 items-center justify-center rounded-lg border border-dashed border-border bg-card p-6"
      >
        <div class="text-center">
          <Package2 class="mx-auto mb-4 size-10 text-muted-foreground" aria-hidden="true" />
          <p class="text-gray-500 dark:text-gray-300">
            Nenhum {{ store.filters.listingMode === 'base' ? 'produto' : 'item' }} encontrado.
          </p>
        </div>
      </div>

      <article
        v-for="row in dataMobile"
        :key="row.id"
        class="product-card rounded-2xl border bg-card p-4"
      >
        <template v-if="store.filters.listingMode === 'base'">
          <div class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
            <div class="min-w-0 truncate text-sm font-semibold dark:text-white">{{ row.Uid || `#${row.id}` }}</div>
            <div class="shrink-0 whitespace-nowrap text-sm text-green-700 dark:text-green-400">
              {{ privateCurrency(Number((row as ProdutoBase).preco || 0)) }}
            </div>
          </div>

          <div class="flex justify-between gap-3">
            <div :class="`text-xs ${getStatusColor(row.status)}`">{{ row.status }}</div>
            <div class="text-xs text-gray-500 dark:text-gray-400">
              {{ row.categoria || 'Sem categoria' }}
            </div>
          </div>

          <div class="text-sm font-medium text-gray-700 dark:text-gray-100">{{ row.nome }}</div>
          <div class="text-xs text-gray-500 dark:text-gray-400">{{ getBaseSecondaryText(row as ProdutoBase) }}</div>
          <div class="text-xs text-gray-500 dark:text-gray-400">{{ (row as ProdutoBase).codigo || 'Sem código padrão' }}</div>

          <div class="mt-3 flex flex-wrap justify-between gap-2 border-t border-border/60 pt-3">
            <div class="flex flex-wrap gap-1">
              <AppTooltip text="Ver detalhes">
                <button type="button" aria-label="Ver detalhes"
                  @click="router.push(`/produtos/detalhes?id=${row.id}`)"
                  class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-blue-200 px-2 py-1 text-sm text-blue-900 dark:bg-blue-800 dark:text-blue-100"
                >
                  <Eye class="h-5 w-5" />
                </button>
              </AppTooltip>
              <AppTooltip text="Relatórios do produto">
                <button type="button" aria-label="Relatórios do produto"
                  @click="openCentralRelatoriosProduto(row.id)"
                  class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-orange-200 px-2 py-1 text-sm text-orange-900 dark:bg-orange-800 dark:text-orange-100"
                >
                  <FileChartLine class="h-5 w-5" />
                </button>
              </AppTooltip>
              <AppTooltip text="Repor estoque">
                <button type="button" aria-label="Repor estoque"
                  @click="openModalReposicao((row as ProdutoBase).variantePadraoId)"
                  class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-emerald-200 px-2 py-1 text-sm text-emerald-900 dark:bg-emerald-800 dark:text-emerald-100"
                >
                  <ArchiveRestore class="h-5 w-5" />
                </button>
              </AppTooltip>
              <AppTooltip text="Descartar estoque">
                <button type="button" aria-label="Descartar estoque"
                  @click="openModalDescarte((row as ProdutoBase).variantePadraoId)"
                  class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-amber-200 px-2 py-1 text-sm text-amber-900 dark:bg-amber-800 dark:text-amber-100"
                >
                  <PackageX class="h-5 w-5" />
                </button>
              </AppTooltip>
              <AppTooltip text="Editar produto">
                <button type="button" aria-label="Editar produto"
                  @click="store.openUpdate(row.id!)"
                  class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-slate-200 px-2 py-1 text-sm text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                >
                  <PenLine class="h-5 w-5" />
                </button>
              </AppTooltip>
            </div>
            <AppTooltip text="Excluir produto">
              <button type="button" aria-label="Excluir produto"
                @click="deletar(row.id!)"
                class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-red-200 px-2 py-1 text-sm text-red-900 dark:bg-red-800 dark:text-red-100"
              >
                <Trash class="h-5 w-5" />
              </button>
            </AppTooltip>
          </div>
        </template>

        <template v-else>
          <div class="flex justify-between gap-3">
            <div class="text-sm font-semibold dark:text-white">{{ row.Uid || `#${row.id}` }}</div>
            <div class="text-sm text-green-700 dark:text-green-400">
              {{ privateCurrency(Number((row as ProdutoVariante).preco || 0)) }}
            </div>
          </div>

          <div class="flex justify-between gap-3">
            <div :class="`text-xs ${getStatusColor(row.status)}`">{{ row.status }}</div>
            <div class="text-xs text-gray-500 dark:text-gray-400">
              {{ (row as ProdutoVariante).categoria || 'Sem categoria' }}
            </div>
          </div>

          <div class="text-sm font-medium text-gray-700 dark:text-gray-100">
            {{ (row as ProdutoVariante).nomeVariante || 'Padrão' }}
          </div>
          <div class="text-xs text-gray-500 dark:text-gray-400">{{ getVariantSecondaryText(row as ProdutoVariante) }}</div>
          <div class="text-xs text-gray-500 dark:text-gray-400">{{ (row as ProdutoVariante).codigo || 'Sem código' }}</div>

          <div class="mt-3 flex flex-wrap justify-between gap-2 border-t border-border/60 pt-3">
            <div class="flex flex-wrap gap-1">
              <AppTooltip text="Ver detalhes">
                <button type="button" aria-label="Ver detalhes"
                  @click="router.push(`/produtos/detalhes?id=${(row as ProdutoVariante).produtoBaseId}&varianteId=${row.id}`)"
                  class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-blue-200 px-2 py-1 text-sm text-blue-900 dark:bg-blue-800 dark:text-blue-100"
                >
                  <Eye class="h-5 w-5" />
                </button>
              </AppTooltip>
              <AppTooltip text="Relatórios da variante">
                <button type="button" aria-label="Relatórios da variante"
                  @click="gerarRelatorioVariante(row.id)"
                  class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-orange-200 px-2 py-1 text-sm text-orange-900 dark:bg-orange-800 dark:text-orange-100"
                >
                  <FileChartLine class="h-5 w-5" />
                </button>
              </AppTooltip>
              <AppTooltip text="Repor estoque">
                <button type="button" aria-label="Repor estoque"
                  @click="openModalReposicao(row.id)"
                  class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-emerald-200 px-2 py-1 text-sm text-emerald-900 dark:bg-emerald-800 dark:text-emerald-100"
                >
                  <ArchiveRestore class="h-5 w-5" />
                </button>
              </AppTooltip>
              <AppTooltip text="Descartar estoque">
                <button type="button" aria-label="Descartar estoque"
                  @click="openModalDescarte(row.id)"
                  class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-amber-200 px-2 py-1 text-sm text-amber-900 dark:bg-amber-800 dark:text-amber-100"
                >
                  <PackageX class="h-5 w-5" />
                </button>
              </AppTooltip>
              <AppTooltip text="Editar variante">
                <button type="button" aria-label="Editar variante"
                  @click="store.openUpdateVariante(row.id!)"
                  class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-slate-200 px-2 py-1 text-sm text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                >
                  <PenLine class="h-5 w-5" />
                </button>
              </AppTooltip>
            </div>
            <AppTooltip text="Excluir variante">
              <button type="button" aria-label="Excluir variante"
                @click="deletarVariante(row.id!)"
                :disabled="(row as ProdutoVariante).ehPadrao === true"
                class="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md bg-red-200 px-2 py-1 text-sm text-red-900 disabled:opacity-50 dark:bg-red-800 dark:text-red-100"
              >
                <Trash class="h-5 w-5" />
              </button>
            </AppTooltip>
          </div>
        </template>
      </article>
    </div>

    <ModalView v-model:open="showModalBuscarProdutos" title="Buscar no catálogo" description="Digite o nome, código ou variante que deseja buscar." size="sm" content-class="products-dialog">
      <form class="space-y-4 px-4" @submit.prevent="renderMobile(1)">
        <label for="products-mobile-search" class="text-sm font-medium">Nome ou código</label>
        <Input id="products-mobile-search" v-model="searchQuery" type="search" class="min-h-11" placeholder="Buscar no catálogo…" />
        <div class="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" @click="showModalBuscarProdutos = false">Fechar</Button><Button type="submit" :disabled="loading">{{ loading ? 'Buscando…' : 'Buscar' }}</Button></div>
        <p v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</p>
      </form>
    </ModalView>

    <ModalView v-model:open="showDrawerProdutos" title="Produtos" description="Ações do catálogo no mobile" content-class="products-dialog">
      <div class="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
        <button type="button"
          @click="switchListingMode('base')"
          class="rounded-lg border border-border bg-card p-3 sm:p-4 cursor-pointer hover:bg-muted"
        >
          <div class="mx-auto mb-2 flex h-[30px] w-[30px] items-center justify-center rounded-full p-1">
            <Package2 class="h-10 w-10 text-gray-500 dark:text-gray-400" />
          </div>
          <div class="text-center font-medium text-gray-500 dark:text-gray-400">Produtos</div>
        </button>

        <button type="button"
          @click="switchListingMode('variante')"
          class="rounded-lg border border-border bg-card p-3 sm:p-4 cursor-pointer hover:bg-muted"
        >
          <div class="mx-auto mb-2 flex h-[30px] w-[30px] items-center justify-center rounded-full p-1">
            <Layers3 class="h-10 w-10 text-gray-500 dark:text-gray-400" />
          </div>
          <div class="text-center font-medium text-gray-500 dark:text-gray-400">Variantes</div>
        </button>

        <button type="button"
          @click="openSaveProduto"
          class="rounded-lg border border-border bg-card p-3 sm:p-4 cursor-pointer hover:bg-muted"
        >
          <div class="mx-auto mb-2 flex h-[30px] w-[30px] items-center justify-center rounded-full p-1">
            <BadgePlus class="h-10 w-10 text-gray-500 dark:text-gray-400" />
          </div>
          <div class="text-center font-medium text-gray-500 dark:text-gray-400">Cadastrar</div>
        </button>

        <button type="button"
          @click="openSaveVariante"
          class="rounded-lg border border-border bg-card p-3 sm:p-4 cursor-pointer hover:bg-muted"
        >
          <div class="mx-auto mb-2 flex h-[30px] w-[30px] items-center justify-center rounded-full p-1">
            <Plus class="h-10 w-10 text-gray-500 dark:text-gray-400" />
          </div>
          <div class="text-center font-medium text-gray-500 dark:text-gray-400">Variante</div>
        </button>

        <button type="button"
          @click="showDrawerProdutos = false; openFilter = true"
          class="rounded-lg border border-border bg-card p-3 sm:p-4 cursor-pointer hover:bg-muted"
        >
          <div class="mx-auto mb-2 flex h-[30px] w-[30px] items-center justify-center rounded-full p-1">
            <Search class="h-10 w-10 text-gray-500 dark:text-gray-400" />
          </div>
          <div class="text-center font-medium text-gray-500 dark:text-gray-400">Filtros</div>
        </button>

        <button type="button"
          @click="openDashboard"
          class="rounded-lg border border-border bg-card p-3 sm:p-4 cursor-pointer hover:bg-muted"
        >
          <div class="mx-auto mb-2 flex h-[30px] w-[30px] items-center justify-center rounded-full p-1">
            <BarChart3 class="h-10 w-10 text-gray-500 dark:text-gray-400" />
          </div>
          <div class="text-center font-medium text-gray-500 dark:text-gray-400">Dashboard</div>
        </button>

        <button type="button"
          @click="openCategorias"
          class="rounded-lg border border-border bg-card p-3 sm:p-4 cursor-pointer hover:bg-muted"
        >
          <div class="mx-auto mb-2 flex h-[30px] w-[30px] items-center justify-center rounded-full p-1">
            <FolderTree class="h-10 w-10 text-gray-500 dark:text-gray-400" />
          </div>
          <div class="text-center font-medium text-gray-500 dark:text-gray-400">Categorias</div>
        </button>

        <button type="button"
          @click="openCatalogoReport"
          class="rounded-lg border border-border bg-card p-3 sm:p-4 cursor-pointer hover:bg-muted"
        >
          <div class="mx-auto mb-2 flex h-[30px] w-[30px] items-center justify-center rounded-full p-1">
            <FileChartLine class="h-10 w-10 text-gray-500 dark:text-gray-400" />
          </div>
          <div class="text-center font-medium text-gray-500 dark:text-gray-400">Relatório</div>
        </button>
      </div>
      <div class="flex w-full px-4">
        <Button @click="showDrawerProdutos = false" variant="outline" class="w-full">
          Fechar
        </Button>
      </div>
    </ModalView>

    <MobileBottomBar
      aria-label="Navegação dos produtos"
    >
      <button
        type="button"
        @click="previousPage"
        :disabled="loading || currentPage <= 1"
        class="min-h-11 min-w-11 flex flex-col items-center text-gray-700 transition hover:text-primary disabled:text-gray-300 dark:text-gray-300 dark:disabled:text-gray-600"
      >
        <ArrowLeft class="size-5" aria-hidden="true" />
        <span class="text-xs">Anterior</span>
      </button>
      <button
        type="button"
        @click="showModalBuscarProdutos = true"
        class="min-h-11 min-w-11 flex flex-col items-center text-gray-700 transition hover:text-primary disabled:text-gray-300 dark:text-gray-300 dark:disabled:text-gray-600"
      >
        <Search class="h-5 w-5" />
        <span class="text-xs">Busca</span>
      </button>
      <button
        type="button"
        @click="showDrawerProdutos = !showDrawerProdutos"
        class="min-h-11 min-w-11 flex flex-col items-center text-gray-700 transition hover:text-primary disabled:text-gray-300 dark:text-gray-300 dark:disabled:text-gray-600"
      >
        <Menu class="size-5" aria-hidden="true" />
        <span class="text-xs">Mais</span>
      </button>
      <button
        type="button"
        @click="nextPage"
        :disabled="loading || currentPage >= totalPages"
        class="min-h-11 min-w-11 flex flex-col items-center text-gray-700 transition hover:text-primary disabled:text-gray-300 dark:text-gray-300 dark:disabled:text-gray-600"
      >
        <ArrowRight class="size-5" aria-hidden="true" />
        <span class="text-xs">Próximo</span>
      </button>
    </MobileBottomBar>
  </div>
</template>
