<script setup lang="ts">
import { AppTooltip } from '@/components/ui/tooltip'
import FilterCount from '@/components/formulario/FilterCount.vue'

import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'

import Tabela from '@/pages/produtos/partials/Tabela.vue'
import ProductsOverviewCards from './partials/ProductsOverviewCards.vue'
import Mobile from '@/pages/produtos/partials/Mobile.vue'
import { useProdutoStore } from '@/stores/produtos/useProduto'
import ModalProdutos from './formulario/ModalProdutos.vue'
import ModalCriarLote from './others/ModalCriarLote.vue'
import { BadgePlus, ChevronDown, FileChartLine, FileUp, FilterX, FolderTree, Funnel, Layers3, Menu, Package, RotateCw, Store } from 'lucide-vue-next'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import ModalReposicao from './formulario/ModalReposicao.vue'
import ModalDescarte from './formulario/ModalDescarte.vue'
import ModalRelatorio from './formulario/ModalRelatorio.vue'
import ModalVariante from './formulario/ModalVariante.vue'
import GerarEtiquetas from './others/GerarEtiquetas.vue'
import ModalTipoCadastroProduto from './others/ModalTipoCadastroProduto.vue'
import ModalFiltroProdutos from './formulario/ModalFiltroProdutos.vue'
import ModalCatalogoLink from './others/ModalCatalogoLink.vue'
import router from '@/router'
import { computed, provide, ref, watch } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { Button } from '@/components/ui/button'
import './products.css'

const store = useProdutoStore()
const openFilter = ref(false)
const openCatalogo = ref(false)
const isDesktop = useMediaQuery('(min-width: 768px)')
const listingBusy = ref(false)
const desktopSearch = ref<string>()
watch(isDesktop, desktop => { if (desktop) desktopSearch.value = store.tableSearch })
watch(() => store.filters.listingMode, () => { desktopSearch.value = undefined })

const hasActiveFilters = computed(
    () =>
        Boolean(store.tableSearch.trim()) ||
        Boolean(store.filters.status) ||
        Boolean(store.filters.categoriaId) ||
        store.filters.estoqueBaixo !== 'TODOS' ||
        store.filters.maisVendas !== 'TODOS',
)

provide('openModalFiltroProdutos', openFilter)

const relatorioGeral = async () => {
    store.openReportModal({ reportType: 'catalogo' })
}

const filterFeedback = provideFilterFeedback({
  filters: () => (store.filters),
  clear: () => { store.clearAllFilters() },
  open: () => { openFilter.value = true },
})
</script>

<template>
    <div class="products-workspace">
        <div class="mb-4 flex flex-col justify-between gap-3 xl:flex-row">
            <div>
                <h2 class="flex items-center gap-2 text-2xl font-bold text-foreground">
                    <Package class="h-6 w-6 text-primary dark:text-white" :stroke-width="2.5" aria-hidden="true" />
                    Produtos
                </h2>
                <p class="text-sm text-muted-foreground">Listagem de produtos cadastrados</p>
            </div>
            <div class="hidden flex-wrap items-center justify-start gap-2 md:flex xl:justify-end">
                <div class="flex shrink-0 items-center rounded-lg border border-border bg-card p-1" role="group" aria-label="Visualização de produtos">
                    <button
                        type="button"
                        @click="store.updateListingMode('base')"
                        :aria-pressed="store.filters.listingMode === 'base'"
                        :class="[
                            'inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 text-sm transition',
                            store.filters.listingMode === 'base' ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-muted'
                        ]"
                    >
                        <Package class="h-4 w-4" />
                        Produtos base
                    </button>
                    <button
                        type="button"
                        @click="store.updateListingMode('variante')"
                        :aria-pressed="store.filters.listingMode === 'variante'"
                        :class="[
                            'inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 text-sm transition',
                            store.filters.listingMode === 'variante' ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-muted'
                        ]"
                    >
                        <Layers3 class="h-4 w-4" />
                        Variantes
                    </button>
                </div>
                <AppTooltip text="Filtrar produtos">
                  <Button
                    variant="outline"
                    size="sm"
                    @click="openFilter = true"

                    class="h-9 gap-1.5 relative overflow-visible"
                    :class="hasActiveFilters ? 'border-primary/40 bg-primary/10' : ''"
                  >
                    <Funnel class="w-5 h-5" />
                    <span>Filtro</span>
                    <FilterCount :count="filterFeedback.count.value" />
                  </Button>
                </AppTooltip>

<ActiveFilterStatus :count="filterFeedback.count.value" @clear="filterFeedback.clear" />

                <DropdownMenu>
                    <DropdownMenuTrigger as-child>
                      <AppTooltip text="Mais ações">
                        <Button variant="outline" size="sm"  class="h-9 gap-1.5">
                              <Menu class="w-4 h-4" /> Ações
                              <ChevronDown class="w-4 h-4 text-muted-foreground" />
                          </Button>
                      </AppTooltip>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" class="w-56">
                        <DropdownMenuLabel>Cadastros</DropdownMenuLabel>
                        <DropdownMenuItem @click="store.openSaveVariante()">
                            <Layers3 class="mr-2 h-4 w-4" /> Nova variante
                        </DropdownMenuItem>
                        <DropdownMenuItem @click="router.push('/produtos/categorias')">
                            <FolderTree class="mr-2 h-4 w-4" /> Categorias
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuLabel>Dados</DropdownMenuLabel>
                        <DropdownMenuItem @click="store.openModalLote = true">
                            <FileUp class="mr-2 h-4 w-4" /> Importar CSV
                        </DropdownMenuItem>
                        <DropdownMenuItem @click="relatorioGeral()">
                            <FileChartLine class="mr-2 h-4 w-4" /> Relatório de produtos
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem @click="openCatalogo = true">
                            <Store class="mr-2 h-4 w-4" /> Catálogo online
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
                <Button size="sm" data-tour="novo-produto" @click="store.openSaveProduto()" class="h-9 gap-1.5">
                    <BadgePlus class="h-5 w-5 inline-flex" /> <span class="hidden md:inline">Novo Produto</span>
                </Button>
                <AppTooltip text="Atualizar listagem">
                  <Button variant="outline" size="icon" @click="store.updateTable"  aria-label="Atualizar listagem" :disabled="listingBusy" class="h-9 w-9">
                      <RotateCw class="w-4 h-4 motion-reduce:animate-none" :class="{ 'animate-spin': listingBusy }" aria-hidden="true" />
                  </Button>
                </AppTooltip>
            </div>
        </div>
        <ProductsOverviewCards />
        <div v-if="isDesktop" class="min-w-0 rounded-lg">
            <Tabela :initial-search="desktopSearch" @loading-change="value => listingBusy = value" />
        </div>
        <div v-else class="min-w-0 rounded-lg">
            <Mobile @loading-change="listingBusy = $event" />
        </div>
        <ModalProdutos />
        <ModalCriarLote />
        <ModalReposicao />
        <ModalDescarte />
        <ModalRelatorio />
        <ModalVariante />
        <ModalFiltroProdutos />
        <GerarEtiquetas />
        <ModalTipoCadastroProduto />
        <ModalCatalogoLink v-model:open="openCatalogo" />
    </div>
</template>
