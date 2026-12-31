<template>
    <div class="operations-workspace flex flex-col gap-2 mt-2 operation-mobile md:pb-0">
        <!-- Lista de Vendas -->
        <RefreshFeedback :reserve-space="false" :loading="loading" :error="loadError" :has-data="hasLoaded" @retry="renderListaVendas(requestedPage)" />
    <ListLoadingState v-if="loading && !hasLoaded" />
        <div v-else class="flex flex-col gap-2" :aria-busy="loading">
            <div v-if="!loadError && !loading && vendas.length === 0"
                class="flex items-center rounded-md bg-card dark:bg-card-dark justify-center h-[calc(100vh-13rem)]">
                <div class="text-center">
                    <i class="fa-solid fa-box-open text-4xl text-gray-500 dark:text-gray-300 mb-4"></i>
                    <p class="text-gray-500 dark:text-gray-300">Nenhum ítem encontrado.</p>
                </div>
            </div>
            <div v-for="venda in vendas" :key="venda.id"
                class="operation-card rounded-2xl border dark:border-border-dark bg-card dark:bg-card-dark p-4">
                <div class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                    <div class="min-w-0 truncate text-sm font-semibold dark:text-white"><EntityLink kind="venda" :record-id="venda.id" :label="venda.Uid" /></div>
                    <div class="shrink-0 whitespace-nowrap text-sm text-green-500 dark:text-green-400">{{ maskMonetaryText(`R$ ${Number(venda.valor).toFixed(2).replace('.', ',')}`) }}</div>
                </div>
                <div class="flex justify-between">
                    <div
                        :class="`text-xs text-${venda.status === 'FATURADO' ? 'green' : 'gray'}-500 dark:text-${venda.status === 'FATURADO' ? 'green' : 'gray'}-400`">
                        {{ venda.status }}</div>
                    <div class="text-xs text-gray-500 dark:text-gray-400">{{ new
                        Date(venda.data).toLocaleDateString('pt-BR') }}</div>
                </div>
                <div class="text-xs text-gray-500 dark:text-gray-400">{{ venda.observacoes || '-' }}</div>
                <button v-if="fiscalAtivo && venda.NotaFiscals?.[0]" type="button" :disabled="!hasPermission(storeUi.usuarioLogged, 3, 'notas_fiscais:visualizar')" class="mt-1 text-left text-xs text-primary underline-offset-2 enabled:hover:underline" @click="store.openNotaFiscal(venda.NotaFiscals[0].id)">
                    Nota fiscal: {{ venda.NotaFiscals[0].tipo === 'NFCE' ? 'NFC-e' : venda.NotaFiscals[0].tipo === 'NFE' ? 'NF-e' : 'NFS-e' }}
                    <span v-if="venda.NotaFiscals[0].numero">#{{ venda.NotaFiscals[0].numero }}</span>
                    · {{ venda.NotaFiscals[0].status }}
                </button>
                <div v-if="podeEmitirNota(venda)" class="mt-3 flex items-center justify-between gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2">
                    <span class="text-xs font-medium">Emitir nota fiscal</span>
                    <div class="flex gap-1.5">
                        <button v-if="fiscalTypes.nfce" type="button" class="rounded-md border bg-background px-2 py-1 text-xs font-semibold" @click="emitirNota(venda, 'NFCE')">NFC-e</button>
                        <button v-if="fiscalTypes.nfe" type="button" class="rounded-md border bg-background px-2 py-1 text-xs font-semibold" @click="emitirNota(venda, 'NFE')">NF-e</button>
                    </div>
                </div>
                <div class="mt-2 flex justify-between gap-2">
                    <div class="flex flex-wrap gap-1">
                        <button @click="store.openDetalhes(venda.id!)"
                            class="bg-blue-200 text-blue-900 dark:text-blue-100 dark:bg-blue-800 px-2 py-1 rounded-md text-sm" aria-label="Ver detalhes">
                            <Eye class="w-5 h-5" />
                        </button>
                        <button @click="gerarCupomVenda(venda.id!)"
                            class="bg-orange-200 text-orange-900 dark:text-orange-100 dark:bg-orange-800 px-2 py-1 rounded-md text-sm" aria-label="Ver comprovante">
                            <FileChartLine class="w-5 h-5" />
                        </button>
                        <button @click="enviarComprovanteVenda(venda)"
                            class="bg-teal-200 text-teal-900 dark:text-teal-100 dark:bg-teal-800 px-2 py-1 rounded-md text-sm" aria-label="Enviar comprovante">
                            <Send class="w-5 h-5" />
                        </button>
                        <button v-if="!venda.faturado" @click="openModalFaturarVenda(venda.id!)"
                            class="bg-emerald-200 text-emerald-900 dark:text-emerald-100 dark:bg-emerald-800 px-2 py-1 rounded-md text-sm" aria-label="Faturar venda">
                            <BadgeCheck class="w-5 h-5" />
                        </button>
                        <button v-else @click="estornarVenda(venda.id!)"
                            class="bg-yellow-200 text-yellow-900 dark:text-yellow-100 dark:bg-yellow-800 px-2 py-1 rounded-md text-sm" aria-label="Estornar venda">
                            <Undo2 class="w-5 h-5" />
                        </button>
                        <button v-if="!venda.faturado" @click="store.openUpdate(venda.id!)"
                            class="bg-slate-200 text-slate-900 dark:text-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md text-sm" aria-label="Editar registro">
                            <PenLine class="w-5 h-5" />
                        </button>
                    </div>
                    <button @click="deletarVenda(venda.id!)"
                        class="bg-red-200 text-red-900 dark:text-red-100 dark:bg-red-800 px-2 py-1 rounded-md text-sm" aria-label="Excluir registro">
                        <Trash class="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal Buscar Vendas -->
    <ModalView size="sm" mobile-variant="dialog" content-class="operations-dialog" v-model:open="showModalBuscarVendas" title="Buscar registro" description="Pesquise na listagem.">
      <form class="space-y-4 p-4" @submit.prevent="renderListaVendas(1)">
        <Input v-model="searchQuery" aria-label="Buscar registro" placeholder="Digite sua busca" />
        <div class="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" @click="showModalBuscarVendas = false">Fechar</Button>
          <Button type="submit" :disabled="loading">Buscar</Button>
        </div>
      </form>
    </ModalView>

    <ModalView content-class="operations-dialog" v-model:open="showDrawerVendas" title="Vendas" description="Ações das vendas">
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
            <button type="button" @click="openSaveVenda"
                class="p-3 sm:p-4 rounded-lg cursor-pointer border border-border/80 bg-gray-50 hover:bg-gray-200 dark:hover:bg-gray-600 dark:bg-gray-700">
                <div
                    class="flex justify-center items-center p-1 mx-auto mb-2 rounded-full w-[30px] h-[30px] max-w-[30px] max-h-[30px]">
                    <BadgePlus class="w-10 h-10 text-gray-500 dark:text-gray-400" />
                </div>
                <div class="font-medium text-center text-gray-500 dark:text-gray-400">Cadastrar</div>
            </button>
            <button type="button" @click="showDrawerVendas = false; openFilter = true"
                class="p-3 sm:p-4 rounded-lg cursor-pointer border border-border/80 bg-gray-50 hover:bg-gray-200 dark:hover:bg-gray-600 dark:bg-gray-700">
                <div
                    class="flex justify-center items-center p-1 mx-auto mb-2 rounded-full w-[30px] h-[30px] max-w-[30px] max-h-[30px]">
                    <i class="fa-solid fa-filter text-2xl text-gray-500 dark:text-gray-400"></i>
                </div>
                <div class="font-medium text-center text-gray-500 dark:text-gray-400">Filtros</div>
            </button>
        </div>
        <div class="flex px-4 w-full">
            <Button @click="showDrawerVendas = false" variant="outline" class="w-full">
                Fechar
            </Button>
        </div>
    </ModalView>

    <!-- Navegação Mobile -->
    <MobileBottomBar>
        <button type="button" @click="previousPage" :disabled="loading || currentPage <= 1"
            class="flex flex-col items-center disabled:text-gray-300 disabled:dark:text-gray-600 text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary transition">
            <ArrowLeft class="h-5 w-5" aria-hidden="true" />
            <span class="text-xs">Anterior</span>
        </button>
        <button type="button" @click="showModalBuscarVendas = true"
            class="flex flex-col items-center disabled:text-gray-300 disabled:dark:text-gray-600 text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary transition">
            <Search class="h-5 w-5" aria-hidden="true" />
            <span class="text-xs">Busca</span>
        </button>
        <button type="button" @click="showDrawerVendas = !showDrawerVendas"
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
</template>

<script setup lang="ts">
import { maskMonetaryText } from '@/utils/monetaryVisibility'

import { useMobileFilterFeedback } from '@/composables/useFilterFeedback'
import { useListingContext } from '@/composables/useListingContext'
import MobileBottomBar from '@/components/mobile/MobileBottomBar.vue'
import { ArrowLeft, ArrowRight, Search, Menu } from 'lucide-vue-next'
import { Input } from '@/components/ui/input'
import { shallowRef } from 'vue'
import { useViewRequest } from '@/composables/useViewRequest'
import RefreshFeedback from '@/components/feedback/RefreshFeedback.vue'
import ListLoadingState from '@/components/feedback/ListLoadingState.vue'

import EntityLink from '@/components/navigation/EntityLink.vue'
import { ref, onMounted, watch, inject, computed } from "vue";
import http from "@/utils/axios";
import type { Vendas } from "@/types/schemas";
import { deletarVenda, emitirNotaFiscalVenda, enviarComprovanteVenda, estornarVenda, gerarCupomVenda, openModalFaturarVenda } from "../ActionsVendas";
import { useVendasStore } from "@/stores/vendas/useVenda";
import { useUiStore } from "@/stores/ui/uiStore";
import { hasPermission } from "@/hooks/authorize";
import { loadSaleFiscalConfig } from "../saleFiscalConfig";
import ModalView from "@/components/formulario/ModalView.vue";
import { Button } from "@/components/ui/button";
import { BadgeCheck, BadgePlus, Eye, FileChartLine, PenLine, Send, ShoppingBasket, Trash, Undo2 } from "lucide-vue-next";
const store = useVendasStore();
const listing = useListingContext(store)
const { filters } = listing
const storeUi = useUiStore();
const fiscalAtivo = computed(() => storeUi.hasActiveModule('notas-fiscais'));
const fiscalTypes = ref({ nfe: false, nfce: false });
const openFilter = inject('openModalFiltroVendas', ref(false));
const vendas = shallowRef<Vendas[]>([]);
const currentPage = ref(1);
const totalPages = ref(1);
const { loading, error: loadError, hasLoaded, run } = useViewRequest()
const emit = defineEmits<{ 'loading-change': [loading: boolean] }>()
watch(loading, (value) => emit('loading-change', value), { immediate: true })

const requestedPage = ref(1)
const searchQuery = ref("");
const showModalBuscarVendas = ref(false);
const showDrawerVendas = ref(false);

function podeEmitirNota(venda: Vendas) {
    return fiscalAtivo.value
        && hasPermission(storeUi.usuarioLogged, 4, 'notas_fiscais:emitir')
        && venda.status === 'FATURADO'
        && !venda.NotaFiscals?.length
        && (fiscalTypes.value.nfe || fiscalTypes.value.nfce)
}

async function carregarTiposFiscais() {
    fiscalTypes.value = { nfe: false, nfce: false }
    const config = await loadSaleFiscalConfig()
    if (config && fiscalAtivo.value) {
        fiscalTypes.value = { nfe: config.nfeHabilitado, nfce: config.nfceHabilitado }
    }
}

async function emitirNota(venda: Vendas, tipo: 'NFE' | 'NFCE') {
    if (!venda.id) return
    if (await emitirNotaFiscalVenda(venda.id, tipo)) renderListaVendas(currentPage.value)
}

function openSaveVenda() {
    showDrawerVendas.value = false;
    store.openSave()
    if (listing.clienteId) store.form.clienteId = listing.clienteId
}
async function renderListaVendas(page = 1) {
  requestedPage.value = page
  const success = await run(
    (signal) => http.get('/vendas/mobile/data', { signal, params: {
            search: searchQuery.value,
            limit: 10,
            page,
            status: filters.status || undefined,
            clienteId: filters.clienteId || undefined,
            produtoId: filters.produtoId || undefined,
            servicoId: filters.servicoId || undefined,
            vendedorId: filters.vendedorId || undefined,
            caixaId: filters.caixaId || undefined,
            desconto: filters.desconto || undefined,
            periodo: filters.periodo,
    } }),
    (response) => {
      vendas.value = response.data.data
      currentPage.value = response.data.pagination.page
      totalPages.value = response.data.pagination.totalPages
    },
  )
  if (success) showModalBuscarVendas.value = false
}

function previousPage() {
    if (currentPage.value > 1) renderListaVendas(currentPage.value - 1);
}

function nextPage() {
    if (currentPage.value < totalPages.value) renderListaVendas(currentPage.value + 1);
}

watch(() => filters.update, () => {
    renderListaVendas();
})

onMounted(() => {
    renderListaVendas()
    void carregarTiposFiscais()
});

useMobileFilterFeedback(searchQuery)
</script>
