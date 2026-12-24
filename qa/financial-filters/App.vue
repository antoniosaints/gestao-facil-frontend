<script setup lang="ts">
import { computed, onBeforeUnmount, provide } from 'vue'
import { useUiStore } from '../../src/stores/ui/uiStore'
import { operationsUiKey } from '../../src/composables/useOperationsUi'
import { activeThemeCustomization, colorTheme, setThemeCustomization } from '../../src/utils/theme'
import { Button } from '../../src/components/ui/button'
defineProps<{ contaId: number }>()
provide(
  operationsUiKey,
  computed(() => true),
)
const ui = useUiStore()
function resize() {
  ui.isMobile = window.innerWidth < 768
}
resize()
window.addEventListener('resize', resize)
onBeforeUnmount(() => window.removeEventListener('resize', resize))
</script>
<template>
  <main class="operations-workspace mx-auto max-w-[1600px] p-4 sm:p-6">
    <div class="mb-4 rounded border border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
      <p>
        Validação isolada · tela e API reais · 48 lançamentos sintéticos · nenhum lançamento de
        usuário alterado
      </p>
      <div class="mt-2 flex flex-wrap items-center gap-2">
        <RouterLink class="underline" to="/">Lançamentos</RouterLink>
        <RouterLink class="underline" :to="`/financeiro/contas/${contaId}`"
          >Detalhes da conta</RouterLink
        >
        <Button size="sm" variant="outline" @click="colorTheme = 'light'">Claro</Button>
        <Button size="sm" variant="outline" @click="colorTheme = 'dark'">Escuro</Button>
        <Button
          size="sm"
          variant="outline"
          :aria-pressed="activeThemeCustomization.baixaCor"
          @click="
            setThemeCustomization({
              ...activeThemeCustomization,
              baixaCor: !activeThemeCustomization.baixaCor,
            })
          "
          >Baixa cor</Button
        >
      </div>
    </div>
    <RouterView />
  </main>
</template>
