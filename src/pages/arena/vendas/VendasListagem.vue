<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { AppTooltip } from '@/components/ui/tooltip'
import MonetaryVisibilityToggle from '@/components/financeiro/MonetaryVisibilityToggle.vue'
import { useUiStore } from '@/stores/ui/uiStore'
import { canPerform } from '@/hooks/authorize'
const ui = useUiStore()

import { useVendasStore } from '@/stores/vendas/useVenda'
import { onMounted, onUnmounted, provide, ref } from 'vue'
import { BadgePlus, FileDown, RotateCw, ShoppingCart, Tags } from 'lucide-vue-next'
import { getSocket } from '@/pluguins/socket'
import type { Socket } from 'socket.io-client'
import ModalProporValor from '@/pages/vendas/formulario/ModalProporValor.vue'
import ModalFaturar from '@/pages/vendas/formulario/ModalFaturar.vue'
import ModalFiltro from '@/pages/vendas/formulario/ModalFiltro.vue'
import ClientesModal from '@/pages/clientes/modais/ClientesModal.vue'
import DetalhesVenda from '@/pages/vendas/modais/DetalhesVenda.vue'
import GerarCobranca from '@/pages/financeiro/lancamentos/modais/GerarCobranca.vue'
import TabelaVendas from './TabelaVendas.vue'
import ModalVendas from '@/pages/vendas/formulario/ModalVendas.vue'
import ModalRelatorioVendas from '@/pages/vendas/formulario/ModalRelatorioVendas.vue'
const store = useVendasStore()
const openFilter = ref(false)
const openReport = ref(false)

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
          <Tags class="size-6 text-primary" />Vendas
        </h2>
        <p class="text-sm text-muted-foreground">Consulte e gerencie vendas da Arena.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <MonetaryVisibilityToggle /><Button
          v-if="canPerform(ui.usuarioLogged, 'vendas:exportar')"
          variant="outline"
          @click="openReport = true"
          ><FileDown class="size-4" />Relatório</Button
        ><Button v-if="canPerform(ui.usuarioLogged, 'vendas:criar')" @click="store.openSave"
          ><BadgePlus class="size-4" />Nova venda</Button
        ><AppTooltip text="Atualizar vendas"
          ><Button
            variant="outline"
            size="icon"
            aria-label="Atualizar vendas"
            @click="store.updateTable"
            ><RotateCw class="size-4" /></Button
        ></AppTooltip>
      </div>
    </div>
    <div class="min-w-0 rounded-lg">
      <TabelaVendas />
    </div>
    <ModalVendas />
    <ModalProporValor />
    <ModalFaturar />
    <ModalFiltro />
    <ClientesModal />
    <DetalhesVenda :acoes-host="['faturar', 'editar', 'cobranca']" />
    <GerarCobranca />
    <ModalRelatorioVendas v-model:open="openReport" />
  </div>
</template>
