<script setup lang="ts">
import { CircleHelp } from 'lucide-vue-next'
import { AppTooltip } from '@/components/ui/tooltip'

withDefaults(defineProps<{
  text: string
  label?: string
  compact?: boolean
}>(), {
  label: 'Ver ajuda',
  compact: false,
})
</script>

<template>
  <AppTooltip :text="text">
    <button
      type="button"
      class="inline-flex shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      :class="compact ? 'h-5 w-5' : 'h-10 w-10'"
      :aria-label="label"
    >
      <CircleHelp class="h-4 w-4" aria-hidden="true" />
    </button>
  </AppTooltip>
</template>
