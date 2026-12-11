<script setup lang="ts">
import { computed } from 'vue'
import DataTable from '@/components/tabela/DataTable.vue';
import { columnsProdutos, columnsVariantes } from './columnDef';
import BulkActionsProdutos from './BulkActionsProdutos.vue';
import { useProdutoStore } from '@/stores/produtos/useProduto';
const store = useProdutoStore()
defineProps<{ initialSearch?: string }>()
const emit = defineEmits<{ 'loading-change': [loading: boolean] }>()

const columns = computed(() => store.filters.listingMode === 'variante' ? columnsVariantes : columnsProdutos)

</script>

<template>
  <DataTable
    :key="store.filters.listingMode"
    :state-key="`produtos:${store.filters.listingMode}`"
    :columns="columns"
    api="/produtos"
    feedback="subtle"
    :initial-search="initialSearch"
    search-placeholder="Buscar por nome ou código…"
    empty-title="Nenhum produto encontrado"
    @loading-change="value => emit('loading-change', value)"
    :filters="store.filters"
    :clear-search-token="store.clearSearchToken"
    :on-search-change="store.setTableSearch"
  >
    <template #toolbar>
      <BulkActionsProdutos />
    </template>
  </DataTable>
</template>
