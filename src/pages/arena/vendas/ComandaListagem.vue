<script setup lang="ts">
import { watch } from 'vue'
import { BadgePlus, ConciergeBell, FileDown, RefreshCw } from 'lucide-vue-next'
import { ref } from 'vue'
import { Button } from '@/components/ui/button'
import { AppTooltip } from '@/components/ui/tooltip'
import MonetaryVisibilityToggle from '@/components/financeiro/MonetaryVisibilityToggle.vue'
import { useSocketEvent } from '@/composables/useSocketEvent'
import { useComandaStore } from '@/stores/arena/comandaStore'
import { useVendasStore } from '@/stores/vendas/useVenda'
import { useUiStore } from '@/stores/ui/uiStore'
import { canPerform } from '@/hooks/authorize'
import Tabela from './tabela/Tabela.vue'
import ModalComanda from './ModalComanda.vue'
import ModalItemComanda from './ModalItemComanda.vue'
import ModalCheckoutComanda from './ModalCheckoutComanda.vue'
import ModalDetalhesComanda from './ModalDetalhesComanda.vue'
import ModalFaturar from '@/pages/vendas/formulario/ModalFaturar.vue'
import ClientesModal from '@/pages/clientes/modais/ClientesModal.vue'
import ModalRelatorioVendas from '@/pages/vendas/formulario/ModalRelatorioVendas.vue'
const store = useComandaStore(),
  storeVendas = useVendasStore(),
  ui = useUiStore()
const openReport = ref(false)
async function refresh() {
  store.updateTable()
  if (store.openDetalhesModal) await store.reloadDetalhes()
}
watch(() => storeVendas.filters.update, refresh)
useSocketEvent('vendas:updatetable', refresh)
</script>
<template>
  <section class="operations-workspace space-y-5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="flex items-center gap-2 text-2xl font-bold">
          <ConciergeBell class="size-6 text-primary" />Comandas
        </h2>
        <p class="text-sm text-muted-foreground">
          Consulte itens, valores e o andamento das comandas.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <MonetaryVisibilityToggle /><Button
          v-if="canPerform(ui.usuarioLogged, 'vendas:exportar')"
          variant="outline"
          @click="openReport = true"
          ><FileDown class="size-4" />Relatório</Button
        ><Button v-if="canPerform(ui.usuarioLogged, 'vendas:criar')" @click="store.openSave"
          ><BadgePlus class="size-4" />Nova comanda</Button
        ><AppTooltip text="Atualizar comandas"
          ><Button variant="outline" size="icon" aria-label="Atualizar comandas" @click="refresh"
            ><RefreshCw class="size-4" /></Button
        ></AppTooltip>
      </div>
    </div>
    <Tabela />
    <ModalComanda /><ModalItemComanda /><ModalCheckoutComanda /><ModalDetalhesComanda /><ModalFaturar /><ClientesModal /><ModalRelatorioVendas
      v-model:open="openReport"
    />
  </section>
</template>
