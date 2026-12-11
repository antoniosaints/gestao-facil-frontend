<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { RefreshCw } from 'lucide-vue-next'
withDefaults(defineProps<{ loading: boolean; error?: string; hasData?: boolean; reserveSpace?: boolean }>(), { reserveSpace: true })
defineEmits<{ retry: [] }>()
</script>
<template>
  <div :class="reserveSpace ? 'min-h-7 py-1 text-xs text-muted-foreground' : error ? 'text-xs text-muted-foreground' : 'sr-only'" role="status" aria-live="polite" aria-atomic="true">
    <span v-if="loading" class="inline-flex items-center gap-2">
      <RefreshCw class="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />
      {{ hasData ? 'Atualizando dados…' : 'Carregando dados…' }}
    </span>
    <div v-else-if="error" class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-foreground">
      <span>{{ error }}</span>
      <Button variant="outline" size="sm" @click="$emit('retry')">Tentar novamente</Button>
    </div>
    <span v-else-if="hasData" class="sr-only">Dados atualizados.</span>
  </div>
</template>
