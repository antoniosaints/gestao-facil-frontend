<script setup lang="ts">
import { useOperationsUiEnabled } from '@/composables/useOperationsUi'
const operationsUi = useOperationsUiEnabled()
import type { HTMLAttributes } from "vue"
import { cn } from "@/lib/utils"

const props = defineProps<{
  class?: HTMLAttributes["class"]
}>()
</script>

<template>
  <div
    :class="
      cn(
        'operation-surface rounded-xl border bg-card text-card-foreground',
        operationsUi ? 'shadow-sm' : 'shadow',
        props.class,
      )
    "
  >
    <slot />
  </div>
</template>
