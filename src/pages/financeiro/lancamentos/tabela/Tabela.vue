<script setup lang="ts">
import { useListingContext } from '@/composables/useListingContext'
import DataTable from '@/components/tabela/DataTable.vue'
import type { Table } from '@tanstack/vue-table'
import { columnsLancamentos } from './columnDef'
import BulkActionsLancamentos from './BulkActionsLancamentos.vue'
import ResumoPagina from './ResumoPagina.vue'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
const store = useLancamentosStore()
defineProps<{ initialSearch?: string }>()
const listing = useListingContext(store)
const { filters } = listing

const emit = defineEmits<{ 'loading-change': [loading: boolean] }>()
</script>

<template>
  <DataTable
    @loading-change="emit('loading-change', $event)"
    feedback="subtle"
    :state-key="listing.stateKey || 'financeiro-lancamentos'"
    :columns="columnsLancamentos"
    api="/lancamentos/getDataTable"
    :filters="filters"
    :initial-search="initialSearch"
    :clear-search-token="listing.clearSearchToken.value"
    :on-search-change="listing.setTableSearch"
    search-placeholder="Buscar lançamentos…"
    record-label="lançamentos"
    pagination-align="center"
    :column-labels="{
      descricao: 'Descrição',
      categoriaId: 'Categoria',
      tipo: 'Tipo/Pagamento',
      status: 'Status',
      valorTotal: 'Valor',
      vencimento: 'Vencimento',
      quitacao: 'Quitação',
    }"
  >
    <template #filters><slot name="filters" /></template>
    <template #toolbar="{ table }">
      <BulkActionsLancamentos :table="table as Table<any>" />
    </template>
    <template #footer-summary="{ rows, loading, error }"
      ><ResumoPagina :rows="rows" :loading="loading" :error="error"
    /></template>
  </DataTable>
</template>
