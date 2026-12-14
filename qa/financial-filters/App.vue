<script setup lang="ts">
import { computed, onBeforeUnmount, provide } from 'vue'
import Home from '../../src/pages/financeiro/lancamentos/Home.vue'
import { useUiStore } from '../../src/stores/ui/uiStore'
import { operationsUiKey } from '../../src/composables/useOperationsUi'
import { useStorefrontLightTheme } from '../../src/composables/useStorefrontLightTheme'
useStorefrontLightTheme()
provide(operationsUiKey, computed(() => true))
const ui = useUiStore()
function resize() { ui.isMobile = window.innerWidth < 768 }
window.addEventListener('resize', resize)
onBeforeUnmount(() => window.removeEventListener('resize', resize))
</script>
<template>
  <main class="operations-workspace mx-auto max-w-[1440px] p-4">
    <p class="mb-3 rounded border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">Validação isolada · tela e API reais · 48 lançamentos sintéticos · nenhum lançamento de usuário alterado</p>
    <Home />
  </main>
</template>
