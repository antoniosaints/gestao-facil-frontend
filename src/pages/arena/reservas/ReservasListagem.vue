<script setup lang="ts">
import { useLinkedRecordDetail } from '@/composables/useLinkedRecordDetail'
import { ArenaReservasRepository } from '@/repositories/reservas-repository'
import { onMounted, onUnmounted, provide, ref } from 'vue';
import { BadgePlus, RotateCw, Ticket } from 'lucide-vue-next';
import { getSocket } from '@/pluguins/socket';
import type { Socket } from 'socket.io-client';
import TabelaReservas from './TabelaReservas.vue';
import ModalReserva from './ModalReserva.vue';
import { useReservaStore } from '@/stores/arena/reservaStore';
import ClientesModal from '@/pages/clientes/modais/ClientesModal.vue';
const store = useReservaStore();
useLinkedRecordDetail({
    query: 'reserva', isOpen: () => store.openModal,
    fetch: async id => (await ArenaReservasRepository.get(id)).data,
    show: record => { store.form = record; store.openModal = true },
    close: () => { store.openModal = false },
});
const openFilter = ref(false);

let socket: Socket;

onMounted(() => {
    socket = getSocket();
    socket.on("vendas:updatetable", (dados) => {
    });

    onUnmounted(() => {
        socket.off("vendas:updatetable");
    })
})

provide('openModalFiltroVendas', openFilter);
</script>

<template>
    <div>
        <div class="flex flex-col md:flex-row gap-2 justify-between mb-4">
            <div>
                <h2 class="flex items-center gap-2 text-2xl font-bold text-foreground">
                    <Ticket class="h-6 w-6 text-primary dark:text-white" :stroke-width="2.5" />
                    Reservas
                </h2>
                <p class="text-sm text-muted-foreground">Listagem de reservas cadastradas</p>
            </div>
            <div class="justify-between gap-2 items-center hidden md:flex">
                <button @click="store.openSave()"
                    class="bg-teal-700 dark:bg-teal-900 text-white px-2 py-1.5 text-sm rounded-md flex items-center gap-1">
                    <BadgePlus class="h-5 w-5 inline-flex" /> <span class="hidden md:inline">Nova reserva</span>
                </button>
                <button @click="store.updateTable"
                    class="bg-background border border-border px-2 py-1.5 text-sm rounded-md">
                    <RotateCw class="w-5 h-5" />
                </button>
            </div>
        </div>
        <div class="overflow-x-auto rounded-lg">
            <TabelaReservas />
        </div>
        <ModalReserva />
        <ClientesModal />
    </div>
</template>
