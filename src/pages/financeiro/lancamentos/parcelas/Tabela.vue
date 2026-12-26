<script setup lang="ts">
import DataTable from '@/components/tabela/DataTable.vue'
import { useListingContext } from '@/composables/useListingContext'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { columnsParcelas } from './columns'
import ResumoPagina from '../tabela/ResumoPagina.vue'
import BulkActions from './BulkActions.vue'
import { useParcelasLote } from './useParcelasLote'
useParcelasLote()
const listing = useListingContext(useLancamentosStore())
defineProps<{ initialSearch?: string }>()
const emit = defineEmits<{ 'loading-change': [loading: boolean] }>()
</script>

<template>
  <DataTable
    :columns="columnsParcelas"
    api="/lancamentos/parcelas/tabela"
    :state-key="`${listing.stateKey || 'financeiro-lancamentos'}:parcelas`"
    :filters="listing.filters"
    :initial-search="initialSearch"
    :clear-search-token="listing.clearSearchToken.value"
    :on-search-change="listing.setTableSearch"
    search-placeholder="Buscar lançamentos…"
    record-label="parcelas"
    pagination-align="center"
    feedback="subtle"
    :column-labels="{
      descricao: 'Descrição',
      categoriaId: 'Categoria',
      tipo: 'Tipo/Pagamento',
      status: 'Status',
      valor: 'Valor da parcela',
      vencimento: 'Vencimento',
      dataPagamento: 'Quitação',
    }"
    @loading-change="emit('loading-change', $event)"
  >
    <template #filters><slot name="filters" /></template>
    <template #toolbar="{ table }"><BulkActions :table="table" /></template>
    <template #footer-summary="{ rows, loading, error }">
      <ResumoPagina :rows="rows" :loading="loading" :error="error" por-parcelas />
    </template>
  </DataTable>
</template>
