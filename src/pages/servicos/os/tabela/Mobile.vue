<template>
  <div v-table-text-tooltips class="operations-workspace mt-2 flex operation-mobile  flex-col gap-2 md:pb-0">
    <RefreshFeedback :reserve-space="false" :loading="loading" :error="loadError" :has-data="hasLoaded" @retry="renderMobile(requestedPage)" />
    <ListLoadingState v-if="loading && !hasLoaded" />

    <div v-else class="flex flex-col gap-2" :aria-busy="loading">
      <div
        v-if="!loadError && !loading && dataMobile.length === 0"
        class="flex h-[calc(100vh-13rem)] items-center justify-center rounded-md bg-card dark:bg-card-dark"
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
        <div class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
          <div class="min-w-0">
            <div class="truncate text-sm font-semibold dark:text-white">{{ row.descricao || 'Sem descrição' }}</div>
            <div class="truncate text-xs text-gray-500 dark:text-gray-400">{{ row.Uid }}</div>
          </div>
          <div
            :class="[
              'text-xs',
              row.status === 'FATURADA'
                ? 'text-green-500 dark:text-green-400'
                : row.status === 'CANCELADA'
                  ? 'text-red-500 dark:text-red-400'
                  : 'text-blue-500 dark:text-blue-400',
            ]"
          >
            {{ row.status }}
          </div>
        </div>

        <div class="mt-1 text-xs text-gray-500 dark:text-gray-400">Cliente: <EntityLink kind="cliente" client-tab="ordens" :record-id="row.clienteId ?? row.Cliente?.id" :label="row.Cliente?.nome || '-'" /></div>
        <div class="text-sm font-medium text-gray-700 dark:text-gray-100">
          {{ privateCurrency(getTotal(row)) }}
        </div>

        <div class="mt-3 flex justify-between gap-2">
          <div class="flex flex-wrap gap-1">
            <button
              class="rounded-md bg-cyan-200 px-2 py-1 text-sm text-cyan-900 dark:bg-cyan-800 dark:text-cyan-100"
              @click="store.openDetalhes(row.id!)"
             aria-label="Ver detalhes">
              <Eye class="h-5 w-5" />
            </button>
            <button
              v-if="row.status !== 'FATURADA'"
              class="rounded-md bg-slate-200 px-2 py-1 text-sm text-slate-900 dark:bg-slate-800 dark:text-slate-100"
              @click="store.openUpdate(row.id!)"
             aria-label="Editar registro">
              <PenLine class="h-5 w-5" />
            </button>
            <button
              v-if="row.status !== 'FATURADA'"
              class="rounded-md bg-emerald-200 px-2 py-1 text-sm text-emerald-900 dark:bg-emerald-800 dark:text-emerald-100"
              @click="abrirFaturamento(row.id!)"
             aria-label="Faturar ordem">
              <Wallet class="h-5 w-5" />
            </button>
            <button
              v-else
              class="rounded-md bg-orange-200 px-2 py-1 text-sm text-orange-900 dark:bg-orange-800 dark:text-orange-100"
              @click="estornar(row.id!)"
             aria-label="Estornar ordem">
              <RotateCcw class="h-5 w-5" />
            </button>
            <button
              v-if="uiStore.canCreateCharge"
              class="rounded-md bg-blue-200 px-2 py-1 text-sm text-blue-900 dark:bg-blue-800 dark:text-blue-100"
              @click="abrirCobranca(row)"
             aria-label="Gerar cobrança">
              <CircleDollarSign class="h-5 w-5" />
            </button>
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

    <ModalView size="sm" mobile-variant="dialog" content-class="operations-dialog" v-model:open="showModalBuscar" title="Buscar registro" description="Pesquise na listagem.">
      <form class="space-y-4 p-4" @submit.prevent="renderMobile(1)">
        <Input v-model="searchQuery" aria-label="Buscar registro" placeholder="Digite sua busca" />
        <div class="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" @click="showModalBuscar = false">Fechar</Button>
          <Button type="submit" :disabled="loading">Buscar</Button>
        </div>
      </form>
    </ModalView>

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
        @click="openSave"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
      >
        <i class="fa-solid fa-plus text-lg"></i>
        <span class="text-xs">Nova</span>
      </button>
      <button
        type="button"
        @click="renderMobile(currentPage)"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
       aria-label="Estornar ordem">
        <RotateCcw class="h-5 w-5" />
        <span class="text-xs">Atualizar</span>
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
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { useMobileFilterFeedback } from '@/composables/useFilterFeedback'
import { useListingContext } from '@/composables/useListingContext'
import MobileBottomBar from '@/components/mobile/MobileBottomBar.vue'
import { Button } from '@/components/ui/button'
import { ArrowLeft, ArrowRight, Search, Menu } from 'lucide-vue-next'
import ModalView from '@/components/formulario/ModalView.vue'
import { Input } from '@/components/ui/input'
import { shallowRef } from 'vue'
import { useViewRequest } from '@/composables/useViewRequest'
import RefreshFeedback from '@/components/feedback/RefreshFeedback.vue'
import ListLoadingState from '@/components/feedback/ListLoadingState.vue'

import EntityLink from '@/components/navigation/EntityLink.vue'
import { onMounted, ref, watch } from 'vue'
import http from '@/utils/axios'
import type { ItensOrdensServico, OrdensServico } from '@/types/schemas'
import { CircleDollarSign, Eye, PenLine, RotateCcw, Trash, Wallet } from 'lucide-vue-next'
import { useConfirm } from '@/composables/useConfirm'
import { useToast } from 'vue-toastification'

import { useOrdemServicoStore } from '@/stores/servicos/useOrdensServicos'
import { OrdensServicoRepository } from '@/repositories/os-repository'
import { useCobrancasFinanceirasStore } from '@/stores/lancamentos/useCobrancas'
import { useUiStore } from '@/stores/ui/uiStore'

const store = useOrdemServicoStore()
const listing = useListingContext(store)
const { filters } = listing
const storeCobranca = useCobrancasFinanceirasStore()
const uiStore = useUiStore()
const toast = useToast()
const dataMobile = shallowRef<Array<OrdensServico & { ItensOrdensServico: ItensOrdensServico[] }>>([])
const currentPage = ref(1)
const totalPages = ref(1)
const { loading, error: loadError, hasLoaded, run } = useViewRequest()
const emit = defineEmits<{ 'loading-change': [loading: boolean] }>()
watch(loading, (value) => emit('loading-change', value), { immediate: true })

const requestedPage = ref(1)
const searchQuery = ref('')
const showModalBuscar = ref(false)

function openSave() {
  store.openSave()
  if (listing.clienteId) store.form.clienteId = listing.clienteId
}

function getTotal(row: OrdensServico & { ItensOrdensServico: ItensOrdensServico[] }) {
  return (
    row.ItensOrdensServico.reduce(
      (acc, item) => acc + Number(item.valor || 0) * Number(item.quantidade || 0),
      0,
    ) - Number(row.desconto || 0)
  )
}

async function renderMobile(page = 1) {
  requestedPage.value = page
  const success = await run(
    (signal) => http.get('/servicos/lista/ordens/mobile', { signal, params: {
        ...filters,
        search: searchQuery.value,
        limit: 10,
        page,
    } }),
    (response) => {
      dataMobile.value = response.data.data
      currentPage.value = response.data.pagination.page
      totalPages.value = response.data.pagination.totalPages
    },
  )
  if (success) showModalBuscar.value = false
}

function previousPage() {
  if (currentPage.value > 1) renderMobile(currentPage.value - 1)
}

function nextPage() {
  if (currentPage.value < totalPages.value) renderMobile(currentPage.value + 1)
}

function abrirFaturamento(id: number) {
  store.idMutation = id
  store.openModalFaturar = true
}

function abrirCobranca(row: OrdensServico & { ItensOrdensServico: ItensOrdensServico[] }) {
  storeCobranca.openSave({
    id: row.id!,
    tipo: 'os',
    valor: getTotal(row),
  })
}

async function deletar(id: number) {
  if (!id) return toast.error('ID não informado!')
  const confirm = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Excluir OS',
    message: 'Tem certeza que deseja excluir esta OS?',
    confirmText: 'Sim, excluir!',
  })
  if (!confirm) return
  try {
    await OrdensServicoRepository.remove(id)
    store.updateTable()
    toast.success('OS deletada com sucesso')
  } catch (error: any) {
    console.log(error)
    toast.error(error.response?.data?.message || 'Erro ao deletar a OS')
  }
}

async function estornar(id: number) {
  const confirm = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Estornar faturamento',
    message: 'Tem certeza que deseja estornar o faturamento desta OS?',
    confirmText: 'Sim, estornar',
  })
  if (!confirm) return

  try {
    await OrdensServicoRepository.estornar(id)
    store.updateTable()
    toast.success('OS estornada com sucesso')
  } catch (error: any) {
    console.log(error)
    toast.error(error.response?.data?.message || 'Erro ao estornar a OS')
  }
}

watch(
  () => filters.update,
  () => {
    renderMobile()
  },
)

onMounted(() => renderMobile())

useMobileFilterFeedback(searchQuery)
</script>
