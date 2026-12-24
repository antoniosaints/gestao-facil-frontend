<script setup lang="ts">
defineProps<{ count: number }>()
</script>

<template>
  <span
    v-if="count > 0"
    role="status"
    aria-live="polite"
    :aria-label="`${count} ${count === 1 ? 'filtro ativo' : 'filtros ativos'}`"
    class="pointer-events-none absolute -right-1.5 -top-1.5 z-10 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground ring-2 ring-background"
    >{{ count }}</span
  >
</template>
