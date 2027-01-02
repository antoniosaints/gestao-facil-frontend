<script setup lang="ts">
import ListingOverviewCards from '@/components/dashboard/ListingOverviewCards.vue'
import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'
import { clearFilterValues } from '@/utils/filterFeedback'

import { ref as loadingRef } from 'vue'
const tableLoading = loadingRef(true)

import Tabela from './tabela/Tabela.vue';
import Mobile from './tabela/Mobile.vue';
import { useUiStore } from '@/stores/ui/uiStore';
import { BadgePlus, CircleChevronDown, FileBox, RotateCw, Trash } from 'lucide-vue-next';
import { useServicoStore } from '@/stores/servicos/useServicos';
import ModalServicos from './modais/ModalServicos.vue';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useToast } from 'vue-toastification';
import { useConfirm } from '@/composables/useConfirm';
import { ServicoRepository } from '@/repositories/servico-repository';
const store = useServicoStore();
const uiStore = useUiStore()
const toast = useToast()
const excluindo = loadingRef(false)
async function excluirEmLote() {
    if (excluindo.value) return
    const ids = [...store.selectedIds]
    try {
        if (!ids.length) return toast.error('Nenhum serviço selecionado')
        excluindo.value = true
        const confirm = await useConfirm().confirm({
            variant: 'alert-dialog',
            title: 'Excluir em lote',
            message: `Excluir ${ids.length} serviço(s) selecionado(s)?`,
            confirmText: 'Excluir serviços',
        });
        if (!confirm) return
        await Promise.all(ids.map(id => ServicoRepository.remove(id)))
        store.updateTable()
        toast.success('Serviços excluidos com sucesso')
    } catch (error) {
        console.log(error)
        toast.error('Erro ao excluir os serviços')
    } finally {
        excluindo.value = false
    }
}

const filterFeedback = provideFilterFeedback({ filters: () => (store.filters), clear: () => { clearFilterValues(store.filters); store.updateTable() },
})
</script>

<template>
    <div class="operations-workspace">
        <div class="flex flex-col xl:flex-row gap-3 justify-between mb-4">
            <div>
                <h2 class="flex items-center gap-2 text-2xl font-bold text-foreground">
                    <FileBox class="h-6 w-6 text-primary dark:text-white" :stroke-width="2.5" />
                    Serviços
                </h2>
                <p class="text-sm text-muted-foreground">Serviços cadastrados no sistema</p>
            </div>
            <div class="flex-wrap justify-start xl:justify-end gap-2 items-center hidden md:flex">
                <DropdownMenu v-if="store.selectedIds.length">
                    <DropdownMenuTrigger as-child>
                        <Button variant="outline">
                            <CircleChevronDown />
                            Ações
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuGroup>
                            <DropdownMenuItem :disabled="excluindo" @click="excluirEmLote" class="cursor-pointer">
                                <Trash />
                                <span>
                                    Excluir em lote
                                </span>
                            </DropdownMenuItem>
                        </DropdownMenuGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
                <button @click="store.openSave"
                    class="bg-primary text-white px-2 py-1.5 text-sm rounded-md flex items-center gap-1">
                    <BadgePlus class="h-5 w-5 inline-flex" /> <span class="hidden md:inline">Novo serviço</span>
                </button>
                <Button variant="outline" size="icon" aria-label="Atualizar listagem" :disabled="tableLoading" @click="store.updateTable">
          <RotateCw class="h-4 w-4" :class="{ 'motion-safe:animate-spin': tableLoading }" />
        </Button>
            </div>
        </div>
        <ListingOverviewCards domain="servicos" :filters="store.filters" @filter-change="store.updateTable" />
        <div v-if="!uiStore.isMobile" class="overflow-x-auto rounded-lg">
            <ActiveFilterStatus :count="filterFeedback.count.value" @clear="filterFeedback.clear" />
            <Tabela @loading-change="tableLoading = $event" />
        </div>
        <div v-else class="overflow-x-auto rounded-lg">
            <Mobile @loading-change="tableLoading = $event" />
        </div>
        <ModalServicos />
    </div>
</template>
