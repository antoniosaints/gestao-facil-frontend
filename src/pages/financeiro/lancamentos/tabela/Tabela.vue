<script setup lang="ts">
import DataTable from '@/components/tabela/DataTable.vue';
import type { Table } from '@tanstack/vue-table';
import { columnsLancamentos } from './columnDef';
import BulkActionsLancamentos from './BulkActionsLancamentos.vue';
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos';
const store = useLancamentosStore()

const emit = defineEmits<{ 'loading-change': [loading: boolean] }>()
</script>

<template>
    <DataTable @loading-change="emit('loading-change', $event)" feedback="subtle"
        state-key="financeiro-lancamentos"
        :columns="columnsLancamentos"
        api="/lancamentos/getDataTable"
        :filters="store.filters"
        :clear-search-token="store.clearSearchToken"
        :on-search-change="store.setTableSearch"
    >
        <template #toolbar="{ table }">
            <BulkActionsLancamentos :table="(table as Table<any>)" />
        </template>
    </DataTable>
</template>
