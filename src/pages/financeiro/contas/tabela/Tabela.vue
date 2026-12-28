<script setup lang="ts">
import DataTable from '@/components/tabela/DataTable.vue'
import { columnsContasFinanceiras } from './columnDef'
import { useContasFinanceirasStore } from '@/stores/lancamentos/useContasFinanceiras'
import PrevisaoMes from '../PrevisaoMes.vue'

const store = useContasFinanceirasStore()
</script>

<template>
  <DataTable class="contas-table" feedback="subtle" :columns="columnsContasFinanceiras" api="/lancamentos/contas/getDataTable" :filters="store.filters" :fixed-filter-keys="['previsaoMes']">
    <template #filters><PrevisaoMes /></template>
  </DataTable>
</template>

<style scoped>
.contas-table :deep(tbody tr[data-table-data-row] td) {
  padding-top: 0.25rem;
  padding-bottom: 0.25rem;
}
</style>
