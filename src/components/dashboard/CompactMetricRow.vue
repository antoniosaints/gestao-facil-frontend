<script setup lang="ts">
defineProps<{ title: string; description: string }>()
</script>

<template>
  <section class="mb-1" :aria-label="title">
    <p class="sr-only">{{ description }} Role horizontalmente para ver todos os indicadores.</p>
    <div class="overview-cards focus-visible:rounded-xl" tabindex="0" :aria-label="title"><slot /></div>
    <slot name="feedback" />
  </section>
</template>

<style scoped>
.overview-cards {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(180px, 1fr);
  gap: 10px;
  overflow-x: auto;
  scroll-snap-type: x proximity;
}
.overview-cards :deep(.compact-metric) {
  scroll-snap-align: start;
}
.overview-cards:focus-visible {
  outline: 2px solid hsl(var(--ring));
  outline-offset: 3px;
}
@media (max-width: 767px) {
  .overview-cards {
    grid-auto-columns: minmax(210px, 72vw);
  }
}
</style>
