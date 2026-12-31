<script setup lang="ts">
import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'
import { clearFilterValues } from '@/utils/filterFeedback'

import Tabela from './tabela/Tabela.vue';
import Mobile from './tabela/Mobile.vue';
import { useUiStore } from '@/stores/ui/uiStore';
import { BadgePlus, RotateCw, UserCog, ShieldCheck } from 'lucide-vue-next';
import { ref } from 'vue'
import PerfisModal from './modais/PerfisModal.vue'
import { canPerform } from '@/hooks/authorize'
import UsuarioModal from './modais/UsuarioModal.vue';
import { useUsuarioStore } from '@/stores/usuarios/useUsuarios';
const store = useUsuarioStore();
const uiStore = useUiStore()
const openProfiles = ref(false)

const filterFeedback = provideFilterFeedback({ filters: () => (store.filters), clear: () => { clearFilterValues(store.filters); store.updateTable() },
})
</script>

<template>
    <div>
        <div class="flex flex-col md:flex-row gap-2 justify-between mb-4">
            <div>
                <h2 class="flex items-center gap-2 text-2xl font-bold text-foreground">
                    <UserCog class="h-6 w-6 text-primary dark:text-white" :stroke-width="2.5" />
                    Usuários
                </h2>
                <p class="text-sm text-muted-foreground">Usuários cadastrados no sistema</p>
            </div>
            <div class="flex flex-wrap justify-between gap-2 items-center">
                <button v-if="canPerform(uiStore.usuarioLogged, 'perfis:visualizar')" class="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm" @click="openProfiles = true"><ShieldCheck class="size-4" />Perfis</button>
                <button v-if="canPerform(uiStore.usuarioLogged, 'usuarios:criar')" data-tour="novo-usuario" @click="store.openSave" class="bg-primary text-white px-2 py-1.5 text-sm rounded-md flex items-center gap-1">
                    <BadgePlus class="h-5 w-5 inline-flex" /> <span class="hidden md:inline">Novo usuário</span>
                </button>
                <button @click="store.updateTable"
                    class="bg-background border border-border px-2 py-1.5 text-sm rounded-md">
                    <RotateCw class="w-5 h-5" />
                </button>
            </div>
        </div>
        <div v-if="!uiStore.isMobile" class="overflow-x-auto rounded-lg">
            <ActiveFilterStatus :count="filterFeedback.count.value" @clear="filterFeedback.clear" />
            <Tabela />
        </div>
        <div v-else class="overflow-x-auto rounded-lg">
            <Mobile />
        </div>
        <UsuarioModal />
        <PerfisModal v-model:open="openProfiles" @changed="store.updateTable" />
    </div>
</template>
