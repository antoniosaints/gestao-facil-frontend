<script setup lang="ts">
import DataTable from '@/components/tabela/DataTable.vue';
import { columnsServicos } from './columnDef';
import { useServicoStore } from '@/stores/servicos/useServicos';
const store = useServicoStore()

const emit = defineEmits<{ 'loading-change': [loading: boolean] }>()
</script>

<template>
    <DataTable @loading-change="emit('loading-change', $event)" feedback="subtle" :columns="columnsServicos" api="/servicos/lista/tabela" :filters="store.filters" />
</template>
