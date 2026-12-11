<script setup lang="ts">
withDefaults(defineProps<{ compact?: boolean; label?: string }>(), { label: 'Carregando detalhes do produto…' })
</script>

<template>
  <div role="status" :aria-label="label" class="space-y-4">
    <span class="sr-only">{{ label }}</span>
    <div v-if="!compact" aria-hidden="true" class="product-surface space-y-4 rounded-2xl border bg-card p-5">
      <div class="h-5 w-2/3 max-w-sm rounded bg-muted/70" /><div class="h-3 w-1/3 rounded bg-muted/60" />
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4"><div v-for="index in 4" :key="index" class="h-16 rounded-lg bg-muted/40" /></div>
    </div>
    <div aria-hidden="true" class="grid grid-cols-2 gap-3" :class="compact ? '' : 'min-h-64 rounded-2xl border border-border/80 bg-card p-5'">
      <div v-for="index in compact ? 6 : 4" :key="index" class="space-y-3 rounded-xl border border-border/60 p-3"><div class="h-3 w-2/3 rounded bg-muted/60" /><div class="h-5 w-1/2 rounded bg-muted/70" /></div>
    </div>
  </div>
</template>
