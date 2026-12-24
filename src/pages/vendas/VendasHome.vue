<script setup lang="ts">
import ListingOverviewCards from '@/components/dashboard/ListingOverviewCards.vue'
import FilterCount from '@/components/formulario/FilterCount.vue'

import ListingHeader from '@/components/tabela/ListingHeader.vue'
import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'
import { clearFilterValues } from '@/utils/filterFeedback'

import { provideListingContext } from '@/composables/useListingContext'
const props = defineProps<{ clienteId?: number; actionsTarget?: HTMLElement | null }>()
import { Button } from '@/components/ui/button'
import { ref as loadingRef } from 'vue'
const tableLoading = loadingRef(true)

import { useRoute } from 'vue-router'
import { useLinkedRecordModal } from '@/composables/useLinkedRecordModal'
import MobileVendas from '@/pages/vendas/Home/MobileVendas.vue';
import TabelaVendas from './Home/TabelaVendas.vue';
import ModalVendas from './formulario/ModalVendas.vue';
import { useVendasStore } from '@/stores/vendas/useVenda';
import ModalProporValor from './formulario/ModalProporValor.vue';
import ModalFaturar from './formulario/ModalFaturar.vue';
import { useUiStore } from '@/stores/ui/uiStore';
import ModalFiltro from './formulario/ModalFiltro.vue';
import { onMounted, onUnmounted, provide, ref } from 'vue';
import ClientesModal from '../clientes/modais/ClientesModal.vue';
import { BadgePlus, FileDown, Funnel, RotateCw, ShoppingCart, Tags } from 'lucide-vue-next';
import DetalhesVenda from './modais/DetalhesVenda.vue';
import ModalEnvioComprovante from './modais/ModalEnvioComprovante.vue';
import { getSocket } from '@/pluguins/socket';
import type { Socket } from 'socket.io-client';
import GerarCobranca from '../financeiro/lancamentos/modais/GerarCobranca.vue';
import { useToast } from 'vue-toastification';
import ModalRelatorioVendas from './formulario/ModalRelatorioVendas.vue';
const store = useVendasStore();
const listing = provideListingContext(store, { name: 'vendas', clienteId: props.clienteId, defaults: { periodo: { inicio: null, fim: null }, status: '', clienteId: null, produtoId: null, servicoId: null, vendedorId: null, caixaId: null, desconto: '', update: false } })

const storeUi = useUiStore();
const openFilter = ref(false);
const openReport = ref(false);
const toast = useToast();

let socket: Socket;

onMounted(() => {
    socket = getSocket();
    socket.on("vendas:updatetable", (dados) => {
    });

    onUnmounted(() => {
        socket.off("vendas:updatetable");
    })
})

provide('openModalFiltroVendas', openFilter);
const route = useRoute()
useLinkedRecordModal({
  getId: () => props.clienteId ? undefined : route.params.id,
  isOpen: () => store.openModalDetalhes,
  show: store.openDetalhes,
  close: () => store.fecharDetalhes?.(),
  returnTo: () => ({ name: 'vendas-home' }),
})
function openSave() {
  if (props.clienteId) store.reset()
  store.openSave()
  if (props.clienteId) store.form.clienteId = props.clienteId
}
defineExpose({ openSave })

const filterFeedback = provideFilterFeedback({
  filters: () => (listing.filters),
  clear: () => { clearFilterValues(listing.filters); listing.clearTableSearch(); store.updateTable() },
  open: () => { openFilter.value = true },
})
</script>

<template>
    <div class="operations-workspace">
        <ListingHeader
          :embedded="Boolean(clienteId)"
          :actions-target="actionsTarget"
          actions-label="Ações das vendas"
        >
          <h2 class="flex items-center gap-2 text-2xl font-bold text-foreground">
            <Tags class="h-6 w-6 text-primary dark:text-white" :stroke-width="2.5" />
            Vendas
          </h2>
          <p class="text-sm text-muted-foreground">Listagem de vendas cadastrados</p>
          <template #actions>
            <button
              @click="openFilter = true"
              aria-label="Filtrar vendas"
              v-tooltip="'Filtrar'"
              class="border border-blue-500 hover:border-blue-700 text-blue-900 dark:text-blue-200 bg-blue-500/20 px-3 py-1.5 text-sm rounded-lg relative overflow-visible"
            >
              <Funnel class="w-4 h-4 inline-flex" />
              <FilterCount :count="filterFeedback.count.value" />
            </button>
            <ActiveFilterStatus :count="filterFeedback.count.value" @clear="filterFeedback.clear" />
            <button
              @click="openReport = true"
              class="border border-orange-500 hover:border-orange-700 text-orange-900 dark:text-orange-200 bg-orange-500/20 px-3 py-1.5 text-sm rounded-lg flex items-center gap-1"
            >
              <FileDown class="w-4 h-4 inline-flex" />
              <span class="hidden lg:inline">Relatório</span>
            </button>
            <button
              data-tour="nova-venda"
              @click="openSave"
              class="bg-primary text-white px-2 py-1.5 text-sm rounded-md flex items-center gap-1"
            >
              <BadgePlus class="h-5 w-5 inline-flex" /> <span class="hidden md:inline">Nova Venda</span>
            </button>
            <RouterLink
              to="/vendas/pdv"
              class="border border-black/10 dark:border-card bg-secondary hover:border-secondary px-2 py-1.5 text-sm rounded-lg flex items-center gap-1"
            >
              <ShoppingCart class="w-5 h-5 inline-flex" /> PDV
            </RouterLink>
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
        <ListingOverviewCards domain="vendas" :filters="listing.filters" :cliente-id="clienteId" @filter-change="store.updateTable" />
        <div class="overflow-x-auto rounded-lg">
            <TabelaVendas @loading-change="tableLoading = $event" v-if="!storeUi.isMobile" />
            <MobileVendas v-else @loading-change="tableLoading = $event" />
        </div>
        <ModalVendas />
        <ModalProporValor />
        <ModalFaturar />
        <ModalFiltro />
        <ClientesModal v-if="!clienteId" />
        <DetalhesVenda :acoes-host="['faturar', 'editar', 'comprovante', 'cobranca']" />
        <ModalEnvioComprovante v-model:open="store.openModalComprovante" :venda-id="store.vendaComprovante?.id"
            :uid="store.vendaComprovante?.uid" :total="store.vendaComprovante?.total"
            :cliente-id="store.vendaComprovante?.clienteId" />
        <GerarCobranca />
        <ModalRelatorioVendas v-model:open="openReport" />
    </div>
</template>
