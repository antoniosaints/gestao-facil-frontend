<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { AppTooltip } from '@/components/ui/tooltip'
import MonetaryVisibilityToggle from '@/components/financeiro/MonetaryVisibilityToggle.vue'
import { useUiStore } from '@/stores/ui/uiStore'
import { canPerform } from '@/hooks/authorize'
const ui = useUiStore()

import { onMounted, onUnmounted, provide, ref } from 'vue'
import { BadgePlus, MapPinned, RotateCw } from 'lucide-vue-next'
import { getSocket } from '@/pluguins/socket'
import type { Socket } from 'socket.io-client'
import TabelaQuadras from './TabelaQuadras.vue'
import ModalQuadra from './ModalQuadra.vue'
import { useQuadraStore } from '@/stores/arena/quadraStore'
const store = useQuadraStore()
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
          <MapPinned class="size-6 text-primary" />Quadras
        </h2>
        <p class="text-sm text-muted-foreground">Consulte e gerencie quadras da Arena.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <MonetaryVisibilityToggle /><Button
          v-if="canPerform(ui.usuarioLogged, 'arena:gerenciar_quadras')"
          @click="store.openSave"
          ><BadgePlus class="size-4" />Nova quadra</Button
        ><AppTooltip text="Atualizar quadras"
          ><Button
            variant="outline"
            size="icon"
            aria-label="Atualizar quadras"
            @click="store.updateTable"
            ><RotateCw class="size-4" /></Button
        ></AppTooltip>
      </div>
    </div>
    <div class="min-w-0 rounded-lg">
      <TabelaQuadras />
    </div>
    <ModalQuadra />
  </div>
</template>
