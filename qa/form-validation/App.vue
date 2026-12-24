<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue'
import ModalVendas from '../../src/pages/vendas/formulario/ModalVendas.vue'
import OrdemServicoModal from '../../src/pages/servicos/modais/OrdemServicoModal.vue'
import { useVendasStore } from '../../src/stores/vendas/useVenda'
import { useOrdemServicoStore } from '../../src/stores/servicos/useOrdensServicos'
import { Button } from '../../src/components/ui/button'
const sales = useVendasStore(),
  orders = useOrdemServicoStore()
const submissions = ref(0)
function submitted() {
  submissions.value++
}
window.addEventListener('qa-form-submit', submitted)
onBeforeUnmount(() => window.removeEventListener('qa-form-submit', submitted))
function openSale(withSeller = true) {
  sales.reset()
  sales.form.vendedorId = withSeller ? 95 : null
  sales.openSave()
}
function openOrder() {
  orders.reset()
  orders.form.vendedorId = 95
  orders.openSave()
}
</script>
<template>
  <main class="p-6 space-y-4">
    <h1>Validação dos formulários</h1>
    <p>Dados fictícios. Envios simulados localmente; nenhum cadastro é gravado.</p>
    <div class="flex gap-2">
      <Button @click="openSale()">Abrir venda</Button
      ><Button @click="openSale(false)">Venda sem vendedor</Button
      ><Button @click="openOrder">Abrir OS</Button>
    </div>
    <output aria-label="Envios simulados">{{ submissions }}</output>
    <ModalVendas /><OrdemServicoModal />
  </main>
</template>
