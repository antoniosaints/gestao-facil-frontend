<template>
  <div v-table-text-tooltips class="operations-workspace">
    <div class="mt-2 flex operation-mobile  flex-col gap-2 md:pb-0">
      <RefreshFeedback :reserve-space="false" :loading="loading" :error="loadError" :has-data="hasLoaded" @retry="renderListaVendas(requestedPage)" />
    <ListLoadingState v-if="loading && !hasLoaded" />
      <div v-else class="flex flex-col gap-2" :aria-busy="loading">
        <div
          v-if="!loadError && !loading && dataMobile.length === 0"
          class="flex h-[calc(100vh-12rem)] items-center justify-center rounded-md bg-card dark:bg-card-dark"
        >
          <div class="text-center">
            <i class="fa-solid fa-box-open mb-4 text-4xl text-gray-500 dark:text-gray-300"></i>
            <p class="text-gray-500 dark:text-gray-300">Nenhum item encontrado.</p>
          </div>
        </div>
        <article
          v-for="row in dataMobile"
          :key="row.id"
          class="operation-card rounded-2xl border bg-card p-4 dark:border-border-dark dark:bg-card-dark"
        >
          <div class="flex flex-wrap items-start gap-x-2 gap-y-1">
            <div class="min-w-0 flex-[1_1_8rem]">
              <div class="flex min-w-0 items-center gap-2">
                <div class="min-w-0 flex-1 truncate text-sm font-semibold dark:text-white"><EntityLink kind="lancamento" :record-id="row.id" :label="row.descricao" /></div>
                <CartaoVinculadoIndicador :parcelas="row.parcelas" />
                <span v-if="row.ignorado || row.parcelas?.some((parcela) => parcela.ignorado)" class="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">Ignorado</span>
              </div>
              <ClienteNome :cliente="row.cliente" />
              <div v-if="row.origemSistema === 'ASSINATURA_PAGAR' && row.assinaturaPagar" class="mt-1 flex flex-wrap items-center gap-2 text-xs">
                <span class="rounded-md border border-violet-300 px-2 py-0.5 text-violet-700 dark:border-violet-800 dark:text-violet-300">Assinatura</span>
                <span class="truncate text-muted-foreground">{{ row.assinaturaPagar.nomeServico }}</span>
              </div>
            </div>
            <div
              :class="[
                'ml-auto flex max-w-full flex-wrap items-center justify-end gap-x-0.5 text-sm',
                row.tipo === 'RECEITA' ? 'text-green-500 dark:text-green-400' : 'text-red-500 dark:text-red-400',
              ]"
            >
              <ArrowDown v-if="row.tipo === 'DESPESA'" class="h-4 w-4 shrink-0" />
              <ArrowUp v-else class="h-4 w-4 shrink-0" />
              <template v-for="(valor, index) in getValorLabel(row).split(' de ')" :key="index">
                <span v-if="index"> de </span>
                <span class="whitespace-nowrap">{{ valor }}</span>
              </template>
            </div>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex min-w-0 max-w-full flex-wrap items-center gap-1.5">
              <ParcelaBadge kind="tipo" :tipo="row.tipo" :status="row.status" :modalidade="getModalidadeLancamento(row)" />
              <ParcelaBadge kind="status" :tipo="row.tipo" :status="getLancamentoStatusBadge(row).status" :detail="getLancamentoStatusBadge(row).detail" />
            </div>
            <div class="ml-auto shrink-0 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
              {{ formatFinancialDate(row.dataLancamento) }}
            </div>
          </div>
          <div class="mt-2 flex justify-between gap-2">
            <div class="flex min-w-0 flex-wrap gap-2">
              <VinculoCartaoLancamento :lancamento="row" @updated="renderListaVendas(requestedPage)" />
              <button
                class="rounded-md bg-slate-200 px-2 py-1 text-sm text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                @click="store.openUpdate(row.id!)"
               aria-label="Editar registro">
                <Pencil class="h-5 w-5" />
              </button>
              <RouterLink :to="`/financeiro/detalhes?id=${row.id}`" class="inline-flex items-center rounded-md bg-blue-200 px-2 py-1 text-sm text-blue-900 dark:bg-blue-800 dark:text-blue-100" aria-label="Ver detalhes">
                  <Eye class="h-5 w-5" />
              </RouterLink>
            </div>
            <button
              class="rounded-md bg-red-200 px-2 py-1 text-sm text-red-900 dark:bg-red-800 dark:text-red-100"
              @click="deletar(row.id!)"
             aria-label="Excluir registro">
              <Trash class="h-5 w-5" />
            </button>
          </div>
        </article>
      </div>
    </div>

    <ModalView size="sm" mobile-variant="dialog" content-class="operations-dialog" v-model:open="showModalBuscar" title="Buscar registro" description="Pesquise na listagem.">
      <form class="space-y-4 p-4" @submit.prevent="renderListaVendas(1)">
        <Input v-model="searchQuery" aria-label="Buscar registro" placeholder="Digite sua busca" />
        <div class="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" @click="showModalBuscar = false">Fechar</Button>
          <Button type="submit" :disabled="loading">Buscar</Button>
        </div>
      </form>
    </ModalView>

    <Drawer v-model:open="showDrawer">
      <DrawerContent class="operations-dialog operation-mobile">
        <DrawerHeader class="text-left">
          <DrawerTitle>Lançamentos</DrawerTitle>
        </DrawerHeader>
        <div class="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
          <button type="button"
            class="cursor-pointer rounded-lg border border-border/80 bg-gray-50 p-3 sm:p-4 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
            @click="openSave('RECEITA')"
          >
            <div class="mx-auto mb-2 flex h-[30px] w-[30px] items-center justify-center rounded-full p-1">
              <TrendingUp class="h-10 w-10 text-green-500 dark:text-green-400" />
            </div>
            <div class="text-center font-medium text-gray-500 dark:text-gray-400">Receita</div>
          </button>
          <button type="button"
            class="cursor-pointer rounded-lg border border-border/80 bg-gray-50 p-3 sm:p-4 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
            @click="openSave('DESPESA')"
          >
            <div class="mx-auto mb-2 flex h-[30px] w-[30px] items-center justify-center rounded-full p-1">
              <TrendingDown class="h-10 w-10 text-red-500 dark:text-red-400" />
            </div>
            <div class="text-center font-medium text-gray-500 dark:text-gray-400">Despesa</div>
          </button>
          <button type="button"
            class="cursor-pointer rounded-lg border border-border/80 bg-gray-50 p-3 sm:p-4 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
            @click="store.openModalDre = true"
          >
            <div class="mx-auto mb-2 flex h-[30px] w-[30px] items-center justify-center rounded-full p-1">
              <FileChartLine class="h-10 w-10 text-gray-500 dark:text-gray-400" />
            </div>
            <div class="text-center font-medium text-gray-500 dark:text-gray-400">DRE</div>
          </button>
          <button type="button"
            class="cursor-pointer rounded-lg border border-border/80 bg-gray-50 p-3 sm:p-4 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
            @click="goToCategorias"
          >
            <div class="mx-auto mb-2 flex h-[30px] w-[30px] items-center justify-center rounded-full p-1">
              <Tags class="h-10 w-10 text-gray-500 dark:text-gray-400" />
            </div>
            <div class="text-center font-medium text-gray-500 dark:text-gray-400">Categorias</div>
          </button>
          <button type="button"
            class="cursor-pointer rounded-lg border border-border/80 bg-gray-50 p-3 sm:p-4 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
            @click="goToContas"
          >
            <div class="mx-auto mb-2 flex h-[30px] w-[30px] items-center justify-center rounded-full p-1">
              <Wallet class="h-10 w-10 text-gray-500 dark:text-gray-400" />
            </div>
            <div class="text-center font-medium text-gray-500 dark:text-gray-400">Contas</div>
          </button>
          <button type="button"
            class="cursor-pointer rounded-lg border border-border/80 bg-gray-50 p-3 sm:p-4 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
            @click="openLote"
          >
            <div class="mx-auto mb-2 flex h-[30px] w-[30px] items-center justify-center rounded-full p-1">
              <Upload class="h-10 w-10 text-gray-500 dark:text-gray-400" />
            </div>
            <div class="text-center font-medium text-gray-500 dark:text-gray-400">Importar CSV</div>
          </button>
        </div>
        <DrawerFooter class="pt-2">
          <DrawerClose as-child>
            <Button variant="outline">
              Fechar
            </Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>

    <MobileBottomBar
    >
      <button
        type="button"
        @click="previousPage"
        :disabled="loading || currentPage <= 1"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary disabled:text-gray-300 dark:text-gray-300 dark:disabled:text-gray-600"
      >
        <ArrowLeft class="h-5 w-5" aria-hidden="true" />
        <span class="text-xs">Anterior</span>
      </button>
      <button
        type="button"
        @click="showModalBuscar = true"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
      >
        <Search class="h-5 w-5" aria-hidden="true" />
        <span class="text-xs">Busca</span>
      </button>
      <button
        type="button"
        @click="showDrawer = !showDrawer"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
      >
        <Menu class="h-5 w-5" aria-hidden="true" />
        <span class="text-xs">Mais</span>
      </button>
      <button
        type="button"
        @click="nextPage"
        :disabled="loading || currentPage >= totalPages"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary disabled:text-gray-300 dark:text-gray-300 dark:disabled:text-gray-600"
      >
        <ArrowRight class="h-5 w-5" aria-hidden="true" />
        <span class="text-xs">Próximo</span>
      </button>
    </MobileBottomBar>
  </div>
</template>

<script setup lang="ts">
import { vTableTextTooltips } from '@/directives/tableTextTooltips'
import { useMobileFilterFeedback } from '@/composables/useFilterFeedback'
import { useListingContext } from '@/composables/useListingContext'
import VinculoCartaoLancamento from '@/components/financeiro/VinculoCartaoLancamento.vue'
import MobileBottomBar from '@/components/mobile/MobileBottomBar.vue'
import { ArrowLeft, ArrowRight, Search, Menu } from 'lucide-vue-next'
import ModalView from '@/components/formulario/ModalView.vue'
import { Input } from '@/components/ui/input'
import { shallowRef } from 'vue'
import { useViewRequest } from '@/composables/useViewRequest'
import RefreshFeedback from '@/components/feedback/RefreshFeedback.vue'
import ListLoadingState from '@/components/feedback/ListLoadingState.vue'

import { formatFinancialDate } from '@/utils/financialDate'
import EntityLink from '@/components/navigation/EntityLink.vue'
import { ref, onMounted, watch } from 'vue'
import http from '@/utils/axios'
import { Drawer, DrawerClose, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { ArrowDown, ArrowUp, Eye, FileChartLine, Pencil, Tags, Trash, TrendingDown, TrendingUp, Upload, Wallet } from 'lucide-vue-next'
import type { LancamentoFinanceiro } from '@/types/schemas'
import { formatCurrencyBR } from '@/utils/formatters'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { useConfirm } from '@/composables/useConfirm'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { useToast } from 'vue-toastification'
import router from '@/router'
import { getResumoValorLancamento } from './valorExibido'
import ParcelaBadge from '../parcelas/ParcelaBadge.vue'
import { getLancamentoStatusBadge } from './statusBadge'
import ClienteNome from '../components/ClienteNome.vue'
import CartaoVinculadoIndicador from '../components/CartaoVinculadoIndicador.vue'
import { getModalidadeLancamento } from './modalidade'

const store = useLancamentosStore()
const listing = useListingContext(store)
const { filters } = listing
const toast = useToast()
const dataMobile = shallowRef<LancamentoFinanceiro[]>([])
const currentPage = ref(1)
const totalPages = ref(1)
const { loading, error: loadError, hasLoaded, run } = useViewRequest()
const emit = defineEmits<{ 'loading-change': [loading: boolean] }>()
watch(loading, (value) => emit('loading-change', value), { immediate: true })

const requestedPage = ref(1)
const searchQuery = ref(listing.tableSearch.value || '')
const showModalBuscar = ref(false)
const showDrawer = ref(false)

function getValorLabel(row: LancamentoFinanceiro) {
  const { temParcelasEmAberto, valorPendente, valorTotal } = getResumoValorLancamento(row.parcelas)
  if (store.exibirValorParcelasAtuais && temParcelasEmAberto) {
    return `${formatCurrencyBR(valorPendente)} de ${formatCurrencyBR(valorTotal)}`
  }
  return formatCurrencyBR(valorTotal)
}

function openSave(tipo: 'RECEITA' | 'DESPESA') {
  store.form.tipo = tipo
  store.openSave()
  if (listing.clienteId) store.form.clienteId = listing.clienteId
}

async function renderListaVendas(page = 1) {
  listing.setTableSearch(searchQuery.value)
  requestedPage.value = page
  const success = await run(
    async (signal) => {
      const params = {
        search: searchQuery.value,
        limit: 10,
        page,
        tipo: filters.tipo,
        status: filters.status,
        modalidade: filters.modalidade,
        origem: filters.origem,
        ignorado: filters.ignorado,
        contaFinanceiraId: filters.contaFinanceiraId,
        categoriaId: filters.categoriaId,
        clienteId: filters.clienteId,
        inicio: filters.inicio,
        fim: filters.fim,
        valorMinimo: filters.valorMinimo,
        valorMaximo: filters.valorMaximo,
      }
      let response = await http.get('/lancamentos/mobile/data', { signal, params })
      const lastPage = Math.max(1, response.data.pagination.totalPages)
      if (page > lastPage) {
        response = await http.get('/lancamentos/mobile/data', { signal, params: { ...params, page: lastPage } })
      }
      return response
    },
    (response) => {
      dataMobile.value = response.data.data
      currentPage.value = response.data.pagination.page
      requestedPage.value = currentPage.value
      totalPages.value = Math.max(1, response.data.pagination.totalPages)
    },
  )
  if (success) showModalBuscar.value = false
}

watch(() => listing.clearSearchToken.value, () => { searchQuery.value = '' })

function previousPage() {
  if (currentPage.value > 1) renderListaVendas(currentPage.value - 1)
}

function nextPage() {
  if (currentPage.value < totalPages.value) renderListaVendas(currentPage.value + 1)
}

function goToCategorias() {
  showDrawer.value = false
  router.push('/financeiro/categorias')
}

function goToContas() {
  showDrawer.value = false
  router.push('/financeiro/contas')
}

function openLote() {
  showDrawer.value = false
  store.openModalLote = true
}

watch(
  () => filters.update,
  () => {
    renderListaVendas()
  },
)

async function deletar(id: number) {
  if (!id) return toast.error('ID não informado!')
  const confirm = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Excluir lançamento',
    message: 'Tem certeza que deseja excluir este lançamento?',
    confirmText: 'Sim, excluir!',
  })
  if (!confirm) return
  try {
    await LancamentosRepository.remove(id)
    store.updateTable()
    toast.success('Lançamento deletado com sucesso')
  } catch (error) {
    console.log(error)
    toast.error('Erro ao deletar o lançamento')
  }
}

onMounted(() => renderListaVendas())

useMobileFilterFeedback(searchQuery)
</script>
