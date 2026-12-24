<script setup lang="ts">
import FilterCount from './FilterCount.vue'
import { Filter, FilterX } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
defineProps<{ count: number; showOpen?: boolean }>()
defineEmits<{ clear: []; open: [] }>()
</script>
<template>
  <div
    v-if="count > 0"
    class="inline-flex max-w-full flex-wrap items-center gap-2"
    aria-label="Filtros aplicados"
  >
    <Button
      v-if="showOpen"
      type="button"
      variant="outline"
      size="sm"
      class="relative overflow-visible"
      @click="$emit('open')"
    >
      <Filter class="size-4" />Filtros
      <FilterCount :count="count" />
    </Button>
    <Button
      type="button"
      variant="outline"
      size="sm"
      class="filter-clear-button gap-1.5 border-amber-400/70 bg-amber-100 text-amber-950 hover:border-amber-500 hover:bg-amber-200 hover:text-amber-950 dark:border-amber-500/50 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25 dark:hover:text-amber-100"
      @click="$emit('clear')"
    >
      <FilterX class="size-4" aria-hidden="true" />Limpar filtros
    </Button>
  </div>
</template>
