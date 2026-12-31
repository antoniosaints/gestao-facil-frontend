<script setup lang="ts">
import MonetaryVisibilityToggle from '@/components/financeiro/MonetaryVisibilityToggle.vue'
import type { HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'

defineOptions({ inheritAttrs: false })
const props = defineProps<{
  embedded?: boolean
  actionsTarget?: HTMLElement | null
  actionsLabel?: string
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <div
    v-if="!embedded"
    :class="cn('mb-4 flex flex-col justify-between gap-3 xl:flex-row', props.class)"
  >
    <div><slot /></div>
    <div class="hidden flex-wrap items-center gap-2 md:flex xl:justify-end">
      <MonetaryVisibilityToggle />
      <slot name="actions" />
    </div>
  </div>
  <Teleport v-else :to="actionsTarget || 'body'" :disabled="!actionsTarget">
    <div
      role="group"
      :aria-label="actionsLabel"
      class="hidden min-w-0 flex-wrap items-center gap-2 md:flex"
    >
      <MonetaryVisibilityToggle />
      <slot name="actions" />
    </div>
  </Teleport>
</template>
