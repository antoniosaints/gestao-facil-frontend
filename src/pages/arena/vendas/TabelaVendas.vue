<template>
    <div
        class="flex flex-col gap-1 p-1 overflow-auto max-h-[calc(100vh-13rem)] md:max-h-full min-h-[calc(100vh-13rem)]">
        <div class="grid grid-cols-12 gap-2 mb-2">
            <div class="col-span-12 md:col-span-6 flex min-w-0 items-center gap-2" aria-label="Busca e limpeza de filtros">
            <input type="text" v-model="searchQuery"
                class="border bg-card dark:bg-card-dark min-w-0 flex-1 border-border dark:border-border-dark rounded-lg px-4 py-1.5 w-full focus-visible:outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
                placeholder="Digite a busca ..." @keyup.enter="renderListaVendas(1)" />
              <ActiveFilterStatus inline class="shrink-0" :count="filterFeedback.count.value" @clear="filterFeedback.clear" />
            </div>
            <Calendarpicker class="col-span-6 md:col-span-3" v-model="filtroPeriodo" :range="true" />
            <Select v-model="statusFilter">
                <SelectTrigger class="col-span-6 md:col-span-3 relative overflow-visible">
                  <SelectValue placeholder="Selecione o status" />
                  <FilterCount :count="filterFeedback.count.value" />
                </SelectTrigger>
                <SelectContent>
                    <SelectGroup>
                        <SelectItem value="PENDENTE">
                            Pendentes
                        </SelectItem>
                        <SelectItem value="FATURADO">
                            Efetivadas
                        </SelectItem>
                        <SelectItem value="null">
                            Todas
                        </SelectItem>
                    </SelectGroup>
                </SelectContent>
            </Select>

        </div>
        <!-- Lista de Vendas -->
        <div v-if="loading" class="flex items-center justify-center h-[calc(100vh-17rem)]">
            <div class="animate-spin rounded-full h-16 w-16 border-b-2 border-primary dark:border-primary-dark"></div>
        </div>
        <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            <div v-if="vendas.length === 0"
                class="flex items-center border-2 border-dashed col-span-full rounded-md justify-center h-[calc(100vh-17rem)]">
                <div class="text-center">
                    <Tags class="h-10 w-10 inline-flex text-gray-500 dark:text-gray-300" :stroke-width="2.5" />
                    <p class="text-gray-500 dark:text-gray-300">Nenhuma venda encontrada.</p>
                </div>
            </div>
            <div v-for="venda in vendas" :key="venda.id"
                class="operation-card rounded-2xl cursor-pointer border dark:border-border-dark bg-card dark:bg-card-dark p-4">
                <div class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                    <div class="min-w-0 truncate text-sm font-semibold dark:text-white flex items-center gap-1">
                        <Tag class="w-4" />
                        <EntityLink kind="cliente" :record-id="venda.clienteId ?? venda.cliente?.id" :label="venda.cliente?.nome || 'SEM CLIENTE VINCULADO'" />
                    </div>
                    <div class="shrink-0 whitespace-nowrap text-sm text-green-500 dark:text-green-400">
                        R$ {{ Number(venda.valor).toFixed(2).replace('.', ',') }}
                    </div>
                </div>
                <div class="flex justify-between">
                    <div class="text-xs" :class="{
                        'text-yellow-700 dark:text-yellow-500': venda.status === 'PENDENTE',
                        'text-green-700 dark:text-green-500': venda.status === 'FATURADO',
                        'text-red-700 dark:text-red-500': venda.status === 'CANCELADO',
                        'text-blue-700 dark:text-blue-500': venda.status === 'FINALIZADO',
                    }">
                        {{ venda.status }}</div>
                    <div class="text-xs text-gray-500 dark:text-gray-400">
                        {{ new Date(venda.data).toLocaleDateString('pt-BR') }}
                    </div>
                </div>
                <div class="text-xs text-gray-500 dark:text-gray-400">{{ venda.observacoes || '-' }}</div>
                <div class="mt-2 flex flex-wrap justify-between gap-2">
                    <div class="flex flex-wrap gap-1">
                        <button @click="store.openDetalhes(venda.id!)"
                            class="bg-blue-200 text-blue-900 dark:text-blue-100 dark:bg-blue-800 px-2 py-1 rounded-md text-sm">
                            <Eye class="w-5 h-5" />
                        </button>
                        <button v-if="!venda.faturado" @click="openModalFaturarVenda(venda.id!)"
                            class="bg-emerald-200 text-emerald-900 dark:text-emerald-100 dark:bg-emerald-800 px-2 py-1 rounded-md text-sm">
                            <BadgeCheck class="w-5 h-5" />
                        </button>
                        <button v-else @click="estornarVenda(venda.id!)"
                            class="bg-yellow-200 text-yellow-900 dark:text-yellow-100 dark:bg-yellow-800 px-2 py-1 rounded-md text-sm">
                            <Undo2 class="w-5 h-5" />
                        </button>
                        <button v-if="!venda.faturado" @click="store.openUpdate(venda.id!)"
                            class="bg-slate-200 text-slate-900 dark:text-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md text-sm">
                            <PenLine class="w-5 h-5" />
                        </button>
                        <Separator orientation="vertical" />
                        <button @click="gerarCupomVenda(venda.id!)"
                            class="bg-orange-200 text-orange-900 dark:text-orange-100 dark:bg-orange-800 px-2 py-1 rounded-md text-sm">
                            <FileChartLine class="w-5 h-5" />
                        </button>
                        <button @click="printCupom(venda.id!)"
                            class="bg-gray-200 text-gray-900 dark:text-gray-100 dark:bg-gray-800 px-2 py-1 rounded-md text-sm">
                            <Printer class="w-5 h-5" />
                        </button>
                    </div>
                    <button @click="deletarVenda(venda.id!)"
                        class="bg-red-200 text-red-900 dark:text-red-100 dark:bg-red-800 px-2 py-1 rounded-md text-sm">
                        <Trash class="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
    </div>

    <ModalView v-model:open="showDrawerVendas" title="Vendas" description="Ações das vendas">
        <div class="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
            <router-link to="/vendas/pdv">
                <div
                    class="p-3 sm:p-4 rounded-lg cursor-pointer border-2 bg-gray-50 hover:bg-gray-200 dark:hover:bg-gray-600 dark:bg-gray-700">
                    <div
                        class="flex justify-center items-center p-1 mx-auto mb-2 rounded-full w-[30px] h-[30px] max-w-[30px] max-h-[30px]">
                        <ShoppingBasket class="w-10 h-10 text-gray-500 dark:text-gray-400" />
                    </div>
                    <div class="font-medium text-center text-gray-500 dark:text-gray-400">PDV</div>
                </div>
            </router-link>
            <div @click="openSaveVenda"
                class="p-3 sm:p-4 rounded-lg cursor-pointer border-2 bg-gray-50 hover:bg-gray-200 dark:hover:bg-gray-600 dark:bg-gray-700">
                <div
                    class="flex justify-center items-center p-1 mx-auto mb-2 rounded-full w-[30px] h-[30px] max-w-[30px] max-h-[30px]">
                    <BadgePlus class="w-10 h-10 text-gray-500 dark:text-gray-400" />
                </div>
                <div class="font-medium text-center text-gray-500 dark:text-gray-400">Cadastrar</div>
            </div>
        </div>
        <div class="flex px-4 w-full">
            <Button @click="showDrawerVendas = false" variant="outline" class="w-full">
                Fechar
            </Button>
        </div>
    </ModalView>

    <!-- Navegação Mobile -->
    <MobileBottomBar>
        <button type="button" @click="previousPage" :disabled="currentPage <= 1"
            class="flex flex-col items-center disabled:text-gray-300 disabled:dark:text-gray-600 text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary transition">
            <i class="fa-solid fa-arrow-left text-lg"></i>
            <span class="text-xs">Anterior</span>
        </button>
        <button type="button" @click="showDrawerVendas = !showDrawerVendas"
            class="flex flex-col items-center disabled:text-gray-300 disabled:dark:text-gray-600 text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary transition">
            <i class="fa-solid fa-bars text-lg"></i>
            <span class="text-xs">Mais</span>
        </button>
        <button type="button" @click="nextPage" :disabled="currentPage >= totalPages"
            class="flex flex-col items-center disabled:text-gray-300 disabled:dark:text-gray-600 text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary transition">
            <i class="fa-solid fa-arrow-right text-lg"></i>
            <span class="text-xs">Próximo</span>
        </button>
    </MobileBottomBar>
</template>

<script setup lang="ts">
import FilterCount from '@/components/formulario/FilterCount.vue'

import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'

import { startOfDay, endOfDay } from 'date-fns'
import MobileBottomBar from '@/components/mobile/MobileBottomBar.vue'
import EntityLink from '@/components/navigation/EntityLink.vue'
import { ref, onMounted, watch } from "vue";
import http from "@/utils/axios";
import type { Vendas } from "@/types/schemas";
import { deletarVenda, estornarVenda, gerarCupomVenda, openModalFaturarVenda } from "../../vendas/ActionsVendas";
import { useVendasStore } from "@/stores/vendas/useVenda";
import ModalView from "@/components/formulario/ModalView.vue";
import { Button } from "@/components/ui/button";
import { BadgeCheck, BadgePlus, Eye, FileChartLine, PenLine, Printer, ShoppingBasket, Tag, Tags, Trash, Undo2 } from "lucide-vue-next";
import Calendarpicker from "@/components/formulario/calendarpicker.vue";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VendaRepository } from "@/repositories/venda-repository";
import { useConfirm } from "@/composables/useConfirm";
import { POSITION, TYPE, useToast } from "vue-toastification";
import { Separator } from "@/components/ui/separator";
const store = useVendasStore();
const vendas = ref<Vendas[]>([]);
const currentPage = ref(1);
const totalPages = ref(1);
const loading = ref(false);
const searchQuery = ref("");
const filtroPeriodo = ref<Date[] | null>(null);
const showDrawerVendas = ref(false);
const statusFilter = ref('PENDENTE');
const toast = useToast();

function openSaveVenda() {
    // showDrawerVendas.value = false;
    store.openSave();
}

async function printCupom(id: number) {
    try {
        const confirm = await useConfirm().confirm({
            title: 'Imprimir cupom?',
            message: 'O comprovante de venda será enviado para a impressora.',
            confirmText: 'Sim, imprimir!',
            cancelText: 'Cancelar',
            colorButton: 'primary'
        });
        if (!confirm) return
        const t = toast.info('Preparando cupom...', {
            showCloseButtonOnHover: true,
            timeout: false,
            position: POSITION.BOTTOM_CENTER
        })
        await VendaRepository.printCupom(id)

        toast.update(t, {
            content: 'Cupom enviado para a impressora!',
            options: {
                type: TYPE.SUCCESS,
                timeout: 3000
            }
        })
    } catch (error) {
        console.log(error)
    }
}
function renderListaVendas(page: number = 1) {
    loading.value = true;
    const token = localStorage.getItem("gestao_facil:token");
    http.get(`/vendas/mobile/data`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
            status: statusFilter.value === 'null' ? undefined : statusFilter.value,
            inicio: filtroPeriodo.value?.[0] && filtroPeriodo.value?.[1] ? startOfDay(filtroPeriodo.value[0]).toISOString() : undefined,
            fim: filtroPeriodo.value?.[0] && filtroPeriodo.value?.[1] ? endOfDay(filtroPeriodo.value[1]).toISOString() : undefined,
            search: searchQuery.value,
            limit: 10,
            page
        }
    }).then(response => {
        vendas.value = response.data.data;
        currentPage.value = response.data.pagination.page;
        totalPages.value = response.data.pagination.totalPages;
        loading.value = false;
    }).catch(err => {
        console.error("mobile_vendas:", err);
        vendas.value = [];
        loading.value = false;
    });
}

function previousPage() {
    if (currentPage.value > 1) renderListaVendas(currentPage.value - 1);
}

function nextPage() {
    if (currentPage.value < totalPages.value) renderListaVendas(currentPage.value + 1);
}

watch(() => store.filters.update, () => {
    renderListaVendas();
})
watch(() => [statusFilter.value, filtroPeriodo.value], () => {
    if (!filtroPeriodo.value || filtroPeriodo.value[1]) renderListaVendas(1);
})

onMounted(() => renderListaVendas());

const filterFeedback = provideFilterFeedback({ filters: () => ({ status: statusFilter.value, periodo: filtroPeriodo.value }), search: searchQuery, clear: () => { statusFilter.value = 'null'; filtroPeriodo.value = null; renderListaVendas(1) } })
</script>
