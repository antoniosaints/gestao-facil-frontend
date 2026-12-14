<script setup lang="ts">
import { useListingContext } from '@/composables/useListingContext'
import DataTable from '@/components/tabela/DataTable.vue';
import { columnsCobrancas } from './columnDef';
import { useCobrancasFinanceirasStore } from '@/stores/lancamentos/useCobrancas';
const store = useCobrancasFinanceirasStore()
const listing = useListingContext(store)
const { filters } = listing

</script>

<template>
    <DataTable :state-key="listing.stateKey" feedback="subtle" :columns="columnsCobrancas" api="/lancamentos/cobrancas/lista/table" :filters="filters" />
</template>
