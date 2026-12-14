<script setup lang="ts">
import { useListingContext } from '@/composables/useListingContext'
import DataTable from '@/components/tabela/DataTable.vue';
import type { Table } from '@tanstack/vue-table';
import { columnsLancamentos } from './columnDef';
import BulkActionsLancamentos from './BulkActionsLancamentos.vue';
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos';
const store = useLancamentosStore()
const listing = useListingContext(store)
const { filters } = listing

const emit = defineEmits<{ 'loading-change': [loading: boolean] }>()
</script>

<template>
    <DataTable @loading-change="emit('loading-change', $event)" feedback="subtle"
        :state-key="listing.stateKey || 'financeiro-lancamentos'"
        :columns="columnsLancamentos"
        api="/lancamentos/getDataTable"
        :filters="filters"
        :clear-search-token="listing.clearSearchToken.value"
        :on-search-change="listing.setTableSearch"
    >
        <template #toolbar="{ table }">
            <BulkActionsLancamentos :table="(table as Table<any>)" />
        </template>
    </DataTable>
</template>
