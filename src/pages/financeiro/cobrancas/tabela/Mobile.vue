<template>
  <div v-table-text-tooltips class="operations-workspace">
    <div class="flex flex-col gap-2 mt-2 overflow-auto max-h-[calc(100vh-13rem)] md:max-h-full">
      <!-- Lista de Vendas -->
      <div v-if="loading" class="flex items-center justify-center h-[calc(100vh-13rem)]">
        <div
          class="animate-spin rounded-full h-16 w-16 border-b-2 border-primary dark:border-primary-dark"
        ></div>
      </div>
      <div v-else class="flex flex-col gap-2">
        <div
          v-if="dataMobile.length === 0"
          class="flex items-center rounded-md bg-card dark:bg-card-dark justify-center h-[calc(100vh-13rem)]"
        >
          <div class="text-center">
            <i class="fa-solid fa-box-open text-4xl text-gray-500 dark:text-gray-300 mb-4"></i>
            <p class="text-gray-500 dark:text-gray-300">Nenhum ítem encontrado.</p>
          </div>
        </div>
        <div
          v-for="row in dataMobile"
          :key="row.id"
          class="operation-card rounded-2xl cursor-pointer border dark:border-border-dark bg-card dark:bg-card-dark p-4"
        >
          <div class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
            <div class="min-w-0 truncate text-sm font-semibold dark:text-white">{{ row.Uid }}</div>
            <div
              :class="['shrink-0 whitespace-nowrap text-sm', 'text-green-500 dark:text-green-400']"
            >
              {{ privateCurrency(row.valor as number) }}
            </div>
          </div>
          <div class="flex justify-between">
            <div :class="`text-xs`">
              <span :class="[getColorStatus(row.status)]">{{
                formatToCapitalize(row.status)
              }}</span>
              - {{ formatToCapitalize(row.gateway) }}
            </div>
          </div>
          <div class="text-xs text-gray-500 dark:text-gray-400">{{ row.observacao || '-' }}</div>
          <OrigensCobranca class="mt-2" :cobranca="row" />
          <div class="mt-2 flex justify-between gap-2">
            <div class="flex gap-2">
              <button
                v-if="row.externalLink"
                @click="accessLink(row.externalLink)"
                class="bg-gray-200 text-gray-900 dark:text-gray-100 dark:bg-gray-800 px-2 py-1 rounded-md text-sm"
              >
                <Eye class="w-5 h-5" />
              </button>
              <button
                v-if="row.status === 'EFETIVADO'"
                @click="estornar(row.id!)"
                class="bg-blue-200 text-blue-900 dark:text-blue-100 dark:bg-blue-800 px-2 py-1 rounded-md text-sm"
              >
                <Undo2 class="w-5 h-5" />
              </button>
              <button
                v-if="row.status === 'PENDENTE' && !isCheckoutLinkCharge(row)"
                @click="cancelar(row.id!)"
                class="bg-orange-200 text-orange-900 dark:text-orange-100 dark:bg-orange-800 px-2 py-1 rounded-md text-sm"
              >
                <Ban class="w-5 h-5" />
              </button>
            </div>
            <button
              :disabled="deleting || !canDeleteCharge(row, isRootUser())"
              @click="deletar(row)"
              :aria-label="
                isCheckoutLinkCharge(row) ? 'Excluir link de cobrança' : 'Excluir cobrança'
              "
              class="bg-red-200 text-red-900 dark:text-red-100 dark:bg-red-800 disabled:opacity-50 px-2 py-1 rounded-md text-sm"
            >
              <Trash class="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Buscar Vendas -->
    <div
      v-if="showModalBuscar"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
    >
      <div
        class="bg-card dark:bg-card-dark border-t border-border dark:border-border-dark p-6 rounded shadow-xl max-w-[95%] transform transition-all duration-300 scale-95 opacity-0 animate-fade-in"
      >
        <h2 class="text-xl font-bold mb-4">Buscar registro</h2>
        <p class="mb-4">Digite o nome do ítem que deseja buscar.</p>
        <input
          type="text"
          v-model="searchQuery"
          class="border bg-card dark:bg-card-dark border-border dark:border-border-dark rounded px-4 py-2 w-full mb-4 focus-visible:outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
          placeholder="Digite o nome do ítem"
        />
        <div class="w-full flex justify-between items-center mb-4">
          <button
            class="bg-secondary text-sm dark:bg-secondary-dark hover:opacity-90 text-white px-3 py-1.5 rounded-md"
            @click="showModalBuscar = false"
          >
            <i class="fa-regular fa-circle-xmark"></i> Fechar
          </button>
          <button
            type="button"
            class="bg-primary text-sm dark:bg-primary-dark hover:opacity-90 text-white px-3 py-1.5 rounded-md"
            @click="renderMobile(1)"
          >
            <i class="fa-solid fa-magnifying-glass"></i> Buscar
          </button>
        </div>
      </div>
    </div>

    <Drawer v-model:open="showDrawer">
      <DrawerContent>
        <DrawerHeader class="text-left">
          <DrawerTitle>Cobranças</DrawerTitle>
        </DrawerHeader>
        <div class="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
          <div
            v-if="uiStore.canCreateCharge"
            @click="openSave"
            class="p-3 sm:p-4 rounded-lg cursor-pointer border-2 bg-gray-50 hover:bg-gray-200 dark:hover:bg-gray-600 dark:bg-gray-700"
          >
            <div
              class="flex justify-center items-center p-2 mx-auto mb-2 rounded-full w-[30px] h-[30px] max-w-[30px] max-h-[30px]"
            >
              <i class="fa-solid fa-circle-plus text-2xl text-gray-500 dark:text-gray-400"></i>
            </div>
            <div class="font-medium text-center text-gray-500 dark:text-gray-400">Cadastrar</div>
          </div>
          <!-- Outros itens iguais -->
        </div>
        <DrawerFooter class="pt-2">
          <DrawerClose as-child>
            <Button variant="outline"> Fechar </Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>

    <!-- Navegação Mobile -->
    <MobileBottomBar>
      <button
        type="button"
        @click="previousPage"
        :disabled="currentPage <= 1"
        class="flex flex-col items-center disabled:text-gray-300 disabled:dark:text-gray-600 text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary transition"
      >
        <i class="fa-solid fa-arrow-left text-lg"></i>
        <span class="text-xs">Anterior</span>
      </button>
      <button
        type="button"
        @click="showModalBuscar = true"
        class="flex flex-col items-center disabled:text-gray-300 disabled:dark:text-gray-600 text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary transition"
      >
        <i class="fa-solid fa-search text-lg"></i>
        <span class="text-xs">Busca</span>
      </button>
      <button
        type="button"
        @click="showDrawer = !showDrawer"
        class="flex flex-col items-center disabled:text-gray-300 disabled:dark:text-gray-600 text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary transition"
      >
        <i class="fa-solid fa-bars text-lg"></i>
        <span class="text-xs">Mais</span>
      </button>
      <button
        type="button"
        @click="nextPage"
        :disabled="currentPage >= totalPages"
        class="flex flex-col items-center disabled:text-gray-300 disabled:dark:text-gray-600 text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary transition"
      >
        <i class="fa-solid fa-arrow-right text-lg"></i>
        <span class="text-xs">Próximo</span>
      </button>
    </MobileBottomBar>
  </div>
</template>

<script setup lang="ts">
import { vTableTextTooltips } from '@/directives/tableTextTooltips'
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { useMobileFilterFeedback } from '@/composables/useFilterFeedback'
import OrigensCobranca from './OrigensCobranca.vue'
import { useListingContext } from '@/composables/useListingContext'
import MobileBottomBar from '@/components/mobile/MobileBottomBar.vue'
import { ref, onMounted } from 'vue'
import http from '@/utils/axios'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import type { CobrancaFinanceira } from '@/types/schemas'
import {
  canDeleteCharge,
  chargeDeleteConfirmation,
  isCheckoutLinkCharge,
} from '../chargeDeletionPolicy'
import { Ban, Eye, Trash, Undo2 } from 'lucide-vue-next'
import { useConfirm } from '@/composables/useConfirm'
import { useToast } from 'vue-toastification'
import { watch } from 'vue'
import { formatToCapitalize } from '@/utils/formatters'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { useCobrancasFinanceirasStore } from '@/stores/lancamentos/useCobrancas'
import { useUiStore } from '@/stores/ui/uiStore'

const store = useCobrancasFinanceirasStore()
const listing = useListingContext(store)
const { filters } = listing
const uiStore = useUiStore()
const toast = useToast()
const dataMobile = ref<CobrancaFinanceira[]>([])
const currentPage = ref(1)
const totalPages = ref(1)
const loading = ref(false)
const searchQuery = ref('')
const showModalBuscar = ref(false)
const showDrawer = ref(false)
const deleting = ref(false)

function renderMobile(page: number = 1) {
  loading.value = true
  http
    .get(`/lancamentos/cobrancas/lista/mobile`, {
      params: {
        ...filters,
        search: searchQuery.value,
        limit: 10,
        page,
      },
    })
    .then((response) => {
      dataMobile.value = response.data.data
      currentPage.value = response.data.pagination.page
      totalPages.value = response.data.pagination.totalPages
      loading.value = false
      showModalBuscar.value = false
    })
    .catch((err) => {
      console.error('mobile_cobrancas:', err)
      dataMobile.value = []
      loading.value = false
    })
}

function previousPage() {
  if (currentPage.value > 1) renderMobile(currentPage.value - 1)
}

function nextPage() {
  if (currentPage.value < totalPages.value) renderMobile(currentPage.value + 1)
}

function openSave() {
  // showDrawer.value = false;
  store.openSave(undefined, listing.clienteId ?? null)
}

watch(
  () => filters.update,
  () => {
    renderMobile()
  },
)

const getColorStatus = (status: string) => {
  if (status === 'EFETIVADO') return 'text-green-500'
  if (status === 'PENDENTE') return 'text-yellow-500'
  if (status === 'ESTORNADO') return 'text-blue-500'
  return 'text-red-500'
}

function isRootUser() {
  return uiStore.usuarioLogged?.permissao === 'root'
}

async function cancelar(id: number) {
  if (!id) return toast.error('ID não informado!')
  const confirm = await useConfirm().confirm({
    title: 'Cancelar cobrança',
    message: 'Tem certeza que deseja cancelar esta cobrança?',
    confirmText: 'Sim, cancelar!',
  })
  if (!confirm) return
  try {
    await LancamentosRepository.cancelarCobranca(id)
    store.updateTable()
    toast.success('Cobrança cancelada com sucesso')
  } catch (error: any) {
    console.log(error)
    toast.error(error.message || 'Erro ao cancelar a cobrança')
  }
}
async function deletar(row: CobrancaFinanceira) {
  if (deleting.value || !canDeleteCharge(row, isRootUser())) return
  const id = row.id
  if (!id) return toast.error('ID não informado!')
  const confirm = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Excluir cobrança',
    message: chargeDeleteConfirmation(row),
    confirmText: 'Sim, excluir!',
  })
  if (!confirm) return
  deleting.value = true
  try {
    await LancamentosRepository.deletarCobranca(id)
    store.updateTable()
    toast.success('Cobrança deletada com sucesso')
  } catch (error: any) {
    console.log(error)
    toast.error(error.response?.data?.message || error.message || 'Erro ao deletar a cobrança')
  } finally {
    deleting.value = false
  }
}

async function estornar(id: number) {
  if (!id) return toast.error('ID não informado!')
  const confirm = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Estornar cobrança',
    message: 'Tem certeza que deseja estornar esta cobrança?',
    confirmText: 'Sim, prosseguir!',
  })
  if (!confirm) return
  try {
    await LancamentosRepository.estornarCobranca(id)
    store.updateTable()
    toast.success('Cobrança estornada com sucesso')
  } catch (error: any) {
    console.log(error)
    toast.error(error.message || 'Erro ao estornar a cobrança')
  }
}

function accessLink(link: string) {
  window.open(link, '_blank')
}

onMounted(() => renderMobile())

useMobileFilterFeedback(searchQuery)
</script>
