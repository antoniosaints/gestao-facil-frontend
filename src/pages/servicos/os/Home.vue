<script setup lang="ts">
import ListingOverviewCards from '@/components/dashboard/ListingOverviewCards.vue'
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
import { useUiStore } from '@/stores/ui/uiStore'
import { BadgePlus, FileDigit, RotateCw } from 'lucide-vue-next'
import Tabela from './tabela/Tabela.vue'
import Mobile from './tabela/Mobile.vue'
import OrdemServicoModal from '../modais/OrdemServicoModal.vue'
import { useOrdemServicoStore } from '@/stores/servicos/useOrdensServicos'
import ModalChecklist from '../modais/ModalChecklist.vue'
import ClientesModal from '@/pages/clientes/modais/ClientesModal.vue'
import ModalDetalhesOrdem from './ModalDetalhesOrdem.vue'
import ModalFaturarOs from './ModalFaturarOs.vue'
import GerarCobranca from '@/pages/financeiro/lancamentos/modais/GerarCobranca.vue'

const store = useOrdemServicoStore()
const listing = provideListingContext(store, { name: 'ordens', clienteId: props.clienteId, defaults: { update: false, status: '' } })

const uiStore = useUiStore()
const route = useRoute()
useLinkedRecordModal({
  getId: () => props.clienteId ? undefined : route.params.id,
  isOpen: () => store.openModalDetalheOs,
  show: store.openDetalhes,
  close: store.fecharDetalhes,
  returnTo: () => ({ name: 'servicos-ordens-servicos' }),
})
function openSave() {
  if (props.clienteId) store.reset()
  store.openSave()
  if (props.clienteId) store.form.clienteId = props.clienteId
}
defineExpose({ openSave })

const filterFeedback = provideFilterFeedback({ filters: () => (listing.filters), clear: () => { clearFilterValues(listing.filters); store.updateTable() },
})
</script>

<template>
  <div class="operations-workspace">
    <ListingHeader
      :embedded="Boolean(clienteId)"
      :actions-target="actionsTarget"
      actions-label="Ações das ordens de serviço"
    >
      <h2 class="flex items-center gap-2 text-2xl font-bold text-foreground">
        <FileDigit class="h-6 w-6 text-primary dark:text-white" :stroke-width="2.5" />
        Ordens de serviço
      </h2>
      <p class="text-sm text-muted-foreground">
        Ordens de serviço com faturamento e cobrança reaproveitando o fluxo financeiro.
      </p>
      <template #actions>
        <button
          class="flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-sm text-white"
          @click="openSave"
        >
          <BadgePlus class="inline-flex h-5 w-5" /> <span class="hidden md:inline">Nova OS</span>
        </button>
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

    <ListingOverviewCards domain="ordens" :filters="listing.filters" :cliente-id="clienteId" @filter-change="store.updateTable" />

    <div v-if="!uiStore.isMobile" class="overflow-x-auto rounded-lg">
      <ActiveFilterStatus :count="filterFeedback.count.value" @clear="filterFeedback.clear" />
      <Tabela @loading-change="tableLoading = $event" />
    </div>
    <div v-else class="overflow-x-auto rounded-lg">
      <Mobile @loading-change="tableLoading = $event" />
    </div>

    <OrdemServicoModal />
    <ModalChecklist />
    <ClientesModal v-if="!clienteId" />
    <ModalDetalhesOrdem />
    <ModalFaturarOs />
    <GerarCobranca />
  </div>
</template>
