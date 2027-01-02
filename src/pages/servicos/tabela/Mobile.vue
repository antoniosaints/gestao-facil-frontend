<template>
    <div v-table-text-tooltips class="operations-workspace">
        <div class="flex flex-col gap-2 mt-2 operation-mobile md:pb-0">
            <!-- Lista de Vendas -->
            <RefreshFeedback :reserve-space="false" :loading="loading" :error="loadError" :has-data="hasLoaded" @retry="renderMobile(requestedPage)" />
    <ListLoadingState v-if="loading && !hasLoaded" />
            <div v-else class="flex flex-col gap-2" :aria-busy="loading">
                <div v-if="!loadError && !loading && dataMobile.length === 0"
                    class="flex items-center rounded-md bg-card dark:bg-card-dark justify-center h-[calc(100vh-13rem)]">
                    <div class="text-center">
                        <i class="fa-solid fa-box-open text-4xl text-gray-500 dark:text-gray-300 mb-4"></i>
                        <p class="text-gray-500 dark:text-gray-300">Nenhum ítem encontrado.</p>
                    </div>
                </div>
                <div v-for="row in dataMobile" :key="row.id"
                    class="operation-card rounded-2xl border dark:border-border-dark bg-card dark:bg-card-dark p-4">
                    <div class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                        <div class="min-w-0 truncate text-sm font-semibold dark:text-white" :title="row.nome">{{ row.nome }}</div>
                        <div
                            :class="['text-sm', row.status ? 'text-green-500 dark:text-green-400' : 'text-red-500 dark:text-red-400']">
                            {{ row.status ? 'Ativo' : 'Inativo' }}
                        </div>
                    </div>
                    <div class="flex justify-between">
                        <div :class="`text-xs`">
                            {{ privateCurrency(row.preco as number) }}</div>
                    </div>
                    <div class="text-xs text-gray-500 dark:text-gray-400">{{ row.descricao || '-' }}</div>
                    <div class="mt-2 flex justify-between gap-2">
                        <div class="flex gap-2">
                            <button @click="store.openUpdate(row.id!)"
                                class="bg-gray-200 text-gray-900 dark:text-gray-100 dark:bg-gray-800 px-2 py-1 rounded-md text-sm" aria-label="Editar registro">
                                <PenLine class="w-5 h-5" />
                            </button>
                        </div>
                        <button @click="deletar(row.id!)"
                            class="bg-red-200 text-red-900 dark:text-red-100 dark:bg-red-800 px-2 py-1 rounded-md text-sm" aria-label="Excluir registro">
                            <Trash class="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Modal Buscar Vendas -->
        <ModalView size="sm" mobile-variant="dialog" content-class="operations-dialog" v-model:open="showModalBuscar" title="Buscar registro" description="Pesquise na listagem.">
      <form class="space-y-4 p-4" @submit.prevent="renderMobile(1)">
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
                    <DrawerTitle>Serviços</DrawerTitle>
                </DrawerHeader>
                <div class="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
                    <button type="button" @click="openSave"
                        class="p-3 sm:p-4 rounded-lg cursor-pointer border border-border/80 bg-gray-50 hover:bg-gray-200 dark:hover:bg-gray-600 dark:bg-gray-700">
                        <div
                            class="flex justify-center items-center p-2 mx-auto mb-2 rounded-full w-[30px] h-[30px] max-w-[30px] max-h-[30px]">
                            <i class="fa-solid fa-circle-plus text-2xl text-gray-500 dark:text-gray-400"></i>
                        </div>
                        <div class="font-medium text-center text-gray-500 dark:text-gray-400">Cadastrar</div>
                    </button>
                    <!-- Outros itens iguais -->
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

        <!-- Navegação Mobile -->
        <MobileBottomBar>
            <button type="button" @click="previousPage" :disabled="loading || currentPage <= 1"
                class="flex flex-col items-center disabled:text-gray-300 disabled:dark:text-gray-600 text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary transition">
                <ArrowLeft class="h-5 w-5" aria-hidden="true" />
                <span class="text-xs">Anterior</span>
            </button>
            <button type="button" @click="showModalBuscar = true"
                class="flex flex-col items-center disabled:text-gray-300 disabled:dark:text-gray-600 text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary transition">
                <Search class="h-5 w-5" aria-hidden="true" />
                <span class="text-xs">Busca</span>
            </button>
            <button type="button" @click="showDrawer = !showDrawer"
                class="flex flex-col items-center disabled:text-gray-300 disabled:dark:text-gray-600 text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary transition">
                <Menu class="h-5 w-5" aria-hidden="true" />
                <span class="text-xs">Mais</span>
            </button>
            <button type="button" @click="nextPage" :disabled="loading || currentPage >= totalPages"
                class="flex flex-col items-center disabled:text-gray-300 disabled:dark:text-gray-600 text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary transition">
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
import MobileBottomBar from '@/components/mobile/MobileBottomBar.vue'
import { ArrowLeft, ArrowRight, Search, Menu } from 'lucide-vue-next'
import ModalView from '@/components/formulario/ModalView.vue'
import { Input } from '@/components/ui/input'
import { shallowRef } from 'vue'
import { useViewRequest } from '@/composables/useViewRequest'
import RefreshFeedback from '@/components/feedback/RefreshFeedback.vue'
import ListLoadingState from '@/components/feedback/ListLoadingState.vue'

import { ref, onMounted } from "vue";
import http from "@/utils/axios";
import { Drawer, DrawerClose, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import type { Servicos } from "@/types/schemas";
import { PenLine, Trash } from "lucide-vue-next";
import { useConfirm } from "@/composables/useConfirm";
import { useToast } from "vue-toastification";
import { watch } from "vue";
import { useServicoStore } from "@/stores/servicos/useServicos";

import { ServicoRepository } from "@/repositories/servico-repository";

const store = useServicoStore();
const toast = useToast();
const dataMobile = shallowRef<Servicos[]>([]);
const currentPage = ref(1);
const totalPages = ref(1);
const { loading, error: loadError, hasLoaded, run } = useViewRequest()
const emit = defineEmits<{ 'loading-change': [loading: boolean] }>()
watch(loading, (value) => emit('loading-change', value), { immediate: true })

const requestedPage = ref(1)
const searchQuery = ref("");
const showModalBuscar = ref(false);
const showDrawer = ref(false);

async function renderMobile(page = 1) {
  requestedPage.value = page
  const success = await run(
    (signal) => http.get('/servicos/lista/mobile', { signal, params: {
            search: searchQuery.value,
            limit: 10,
            status: store.filters.status || undefined,
            page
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
    if (currentPage.value > 1) renderMobile(currentPage.value - 1);
}

function nextPage() {
    if (currentPage.value < totalPages.value) renderMobile(currentPage.value + 1);
}

function openSave() {
    // showDrawer.value = false;
    store.openSave();
}


watch(() => store.filters.update, () => {
    renderMobile();
})

async function deletar(id: number) {
    if (!id) return toast.error('ID não informado!')
    const confirm = await useConfirm().confirm({
        variant: 'alert-dialog',
        title: 'Excluir serviço',
        message: 'Tem certeza que deseja excluir este serviço?',
        confirmText: 'Sim, excluir!',
    })
    if (!confirm) return
    try {
        await ServicoRepository.remove(id)
        store.updateTable()
        toast.success('Serviço deletado com sucesso')
    } catch (error) {
        console.log(error)
        toast.error('Erro ao deletar o serviço')
    }
}

onMounted(() => renderMobile());

useMobileFilterFeedback(searchQuery)
</script>
