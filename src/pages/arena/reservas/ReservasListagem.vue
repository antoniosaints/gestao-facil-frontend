<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { AppTooltip } from '@/components/ui/tooltip'
import MonetaryVisibilityToggle from '@/components/financeiro/MonetaryVisibilityToggle.vue'
import { useUiStore } from '@/stores/ui/uiStore'
import { canPerform } from '@/hooks/authorize'
const ui = useUiStore()

import { useLinkedRecordDetail } from '@/composables/useLinkedRecordDetail'
import { ArenaReservasRepository } from '@/repositories/reservas-repository'
import { onMounted, onUnmounted, provide, ref } from 'vue'
import { BadgePlus, RotateCw, Ticket } from 'lucide-vue-next'
import { getSocket } from '@/pluguins/socket'
import type { Socket } from 'socket.io-client'
import TabelaReservas from './TabelaReservas.vue'
import ModalReserva from './ModalReserva.vue'
import { useReservaStore } from '@/stores/arena/reservaStore'
import ClientesModal from '@/pages/clientes/modais/ClientesModal.vue'
const store = useReservaStore()
useLinkedRecordDetail({
  query: 'reserva',
  isOpen: () => store.openModal,
  fetch: async (id) => (await ArenaReservasRepository.get(id)).data,
  show: (record) => {
    store.form = record
    store.openModal = true
  },
  close: () => {
    store.openModal = false
  },
})
const openFilter = ref(false)

let socket: Socket

onMounted(() => {
  socket = getSocket()
  socket.on('vendas:updatetable', store.updateTable)

  onUnmounted(() => {
    socket.off('vendas:updatetable')
  })
})

provide('openModalFiltroVendas', openFilter)
</script>

<template>
  <div class="operations-workspace">
    <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="flex items-center gap-2 text-2xl font-bold">
          <Ticket class="size-6 text-primary" />Reservas
        </h2>
        <p class="text-sm text-muted-foreground">Consulte e gerencie reservas da Arena.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <MonetaryVisibilityToggle /><Button
          v-if="canPerform(ui.usuarioLogged, 'arena:criar')"
          @click="store.openSave()"
          ><BadgePlus class="size-4" />Nova reserva</Button
        ><AppTooltip text="Atualizar reservas"
          ><Button
            variant="outline"
            size="icon"
            aria-label="Atualizar reservas"
            @click="store.updateTable"
            ><RotateCw class="size-4" /></Button
        ></AppTooltip>
      </div>
    </div>
    <div class="min-w-0 rounded-lg">
      <TabelaReservas />
    </div>
    <ModalReserva />
    <ClientesModal />
  </div>
</template>
