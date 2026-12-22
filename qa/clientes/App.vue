<script setup lang="ts">
import AppConfigProvider from '../../src/components/layout/AppConfigProvider.vue'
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
      <RouterView />
    </main>
    <ConfirmModal />
  </AppConfigProvider>
</template>
