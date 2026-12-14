<script setup lang="ts">
import { useListingContext } from '@/composables/useListingContext'
import DataTable from '@/components/tabela/DataTable.vue';
import type { Table } from '@tanstack/vue-table';
import type { OrdensServico } from '@/types/schemas';
import { columnsServicos } from './columnDef';
import BulkActionsOs from './BulkActionsOs.vue';
import { useOrdemServicoStore } from '@/stores/servicos/useOrdensServicos';
const store = useOrdemServicoStore()
const listing = useListingContext(store)
const { filters } = listing

const emit = defineEmits<{ 'loading-change': [loading: boolean] }>()
</script>

<template>
    <DataTable :state-key="listing.stateKey" @loading-change="emit('loading-change', $event)" feedback="subtle" :columns="columnsServicos" api="/servicos/lista/ordens/tabela" :filters="filters">
        <template #toolbar="{ table }">
            <BulkActionsOs :table="(table as Table<OrdensServico>)" />
        </template>
    </DataTable>
</template>
