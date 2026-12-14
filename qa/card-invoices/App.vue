<script setup lang="ts">
import { computed, provide } from 'vue'
import { colorTheme, setThemeCustomization } from '../../src/utils/theme'
import Cartoes from '../../src/pages/financeiro/planejamento/Cartoes.vue'
import PlanejamentoResumoCard from '../../src/components/financeiro/PlanejamentoResumoCard.vue'
import { useUiStore } from '../../src/stores/ui/uiStore'
import { operationsUiKey } from '../../src/composables/useOperationsUi'
provide(operationsUiKey, computed(() => true))
const ui = useUiStore()
ui.permissoes.financeiro.visualizar = true
ui.permissoes.financeiro.painel = true
ui.visibleMenuKeys = ['financeiro']
ui.hiddenSubmenuKeys = []
function tema(dark: boolean) { colorTheme.value = dark ? 'dark' : 'light'; document.documentElement.classList.toggle('dark', dark); setThemeCustomization() }
tema(true)
</script>
<template><main class="operations-workspace mx-auto max-w-[1440px] p-4"><div class="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><p>Validação isolada · Cartões e faturas com API e banco reais · Dados sintéticos</p><div class="flex gap-2"><button class="rounded border px-2 py-1" @click="tema(false)">Tema claro</button><button class="rounded border px-2 py-1" @click="tema(true)">Tema escuro</button></div></div><section aria-label="Resumo dos painéis" class="mb-6 max-w-2xl"><PlanejamentoResumoCard tipo="cartoes" /></section><Cartoes /></main></template>
