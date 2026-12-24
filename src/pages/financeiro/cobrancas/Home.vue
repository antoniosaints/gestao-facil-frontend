<script setup lang="ts">
import ListingHeader from '@/components/tabela/ListingHeader.vue'
import { Button } from '@/components/ui/button'
import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'
import { clearFilterValues } from '@/utils/filterFeedback'

import { provideListingContext } from '@/composables/useListingContext'
const props = defineProps<{ clienteId?: number; actionsTarget?: HTMLElement | null }>()
import Tabela from './tabela/Tabela.vue';
import Mobile from './tabela/Mobile.vue';
import { useUiStore } from '@/stores/ui/uiStore';
import { BadgePlus, HandCoins, RotateCw } from 'lucide-vue-next';
import { useCobrancasFinanceirasStore } from '@/stores/lancamentos/useCobrancas';
import GerarCobranca from '../lancamentos/modais/GerarCobranca.vue';
const store = useCobrancasFinanceirasStore();
const listing = provideListingContext(store, { name: 'cobrancas', clienteId: props.clienteId, defaults: { update: false } })

const uiStore = useUiStore()
function openSave() {
  store.openSave()
  if (props.clienteId) store.form.clienteId = props.clienteId
}

const filterFeedback = provideFilterFeedback({ filters: () => (listing.filters), clear: () => { clearFilterValues(listing.filters); store.updateTable() },
})
</script>

<template>
    <div class="operations-workspace">
        <ListingHeader
          :embedded="Boolean(clienteId)"
          :actions-target="actionsTarget"
          actions-label="Ações das cobranças"
          class="gap-2 md:flex-row"
        >
          <h2 class="flex items-center gap-2 text-2xl font-bold text-foreground">
            <HandCoins class="h-6 w-6 text-primary dark:text-white" :stroke-width="2.5" />
            Cobranças
          </h2>
          <p class="text-sm text-muted-foreground">Cobranças cadastrados no sistema</p>
          <template #actions>
            <button
              v-if="uiStore.canCreateCharge"
              @click.prevent="openSave"
              class="bg-primary text-white px-2 py-1.5 text-sm rounded-md flex items-center gap-1"
            >
              <BadgePlus class="h-5 w-5 inline-flex" />
              <span class="hidden md:inline">Nova cobrança</span>
            </button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Atualizar listagem"
              @click="store.updateTable"
            >
              <RotateCw class="h-4 w-4" />
            </Button>
          </template>
        </ListingHeader>
        <div v-if="!uiStore.isMobile" class="overflow-x-auto rounded-lg">
            <ActiveFilterStatus :count="filterFeedback.count.value" @clear="filterFeedback.clear" />
            <Tabela />
        </div>
        <div v-else class="overflow-x-auto rounded-lg">
            <Mobile />
        </div>
        <GerarCobranca />
    </div>
</template>
