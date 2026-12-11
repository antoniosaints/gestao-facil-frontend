<template>
  <div class="space-y-2" role="status" aria-label="Carregando registros">
    <div v-for="item in 3" :key="item" class="space-y-3 rounded-2xl border border-border/80 bg-card p-4" aria-hidden="true">
      <div class="flex justify-between gap-4"><div class="h-4 w-2/5 rounded bg-muted" /><div class="h-4 w-16 rounded bg-muted" /></div>
      <div class="h-3 w-3/5 rounded bg-muted" />
      <div class="h-11 w-24 rounded bg-muted" />
    </div>
  </div>
</template>
