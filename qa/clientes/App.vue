<script setup lang="ts">
import AppConfigProvider from '../../src/components/layout/AppConfigProvider.vue'
import { colorTheme, activeThemeCustomization, setThemeCustomization } from '../../src/utils/theme'
import { Button } from '../../src/components/ui/button'
import ConfirmModal from '../../src/components/hooks/ConfirmModal.vue'
const cobrancaQa = new URLSearchParams(window.location.search).get('cobrancaQa') === '1'
</script>

<template>
  <AppConfigProvider>
    <main class="mx-auto max-w-[1600px] p-3 pb-24 sm:p-6 sm:pb-24">
      <p class="mb-4 text-xs text-muted-foreground">
        Prévia de clientes · dados fictícios · gravações desativadas
      </p>
      <p v-if="cobrancaQa" class="mb-4 text-xs text-amber-600">
        Cobranças simuladas · nenhum pagamento real é gerado.
      </p>
      <nav
        v-if="$route.path === '/estornos' || $route.path === '/tooltips' || $route.path === '/financeiro' || $route.path.startsWith('/dashboard-financeiro') || $route.path.startsWith('/financeiro/contas') || $route.path.startsWith('/financeiro/emprestimos') || $route.path.startsWith('/financeiro/inadimplencia') || $route.path.startsWith('/produtos')"
        class="mb-4 flex flex-wrap items-center gap-3 text-xs"
        aria-label="Controles da prévia"
      >
        <RouterLink to="/clientes/28" class="text-primary underline">Perfil do cliente</RouterLink>
        <Button size="sm" variant="outline" @click="colorTheme = 'light'">Claro</Button>
        <Button size="sm" variant="outline" @click="colorTheme = 'dark'">Escuro</Button>
        <Button
          size="sm"
          variant="outline"
          @click="
            setThemeCustomization({
              ...activeThemeCustomization,
              baixaCor: !activeThemeCustomization.baixaCor,
            })
          "
          >Baixa cor</Button
        >
      </nav>
      <RouterView />
    </main>
    <ConfirmModal />
  </AppConfigProvider>
</template>
