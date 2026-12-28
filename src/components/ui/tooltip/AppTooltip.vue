<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import type { TooltipContentProps } from 'reka-ui'
import Tooltip from './Tooltip.vue'
import TooltipContent from './TooltipContent.vue'
import TooltipProvider from './TooltipProvider.vue'
import TooltipTrigger from './TooltipTrigger.vue'

withDefaults(defineProps<{
  text?: string
  side?: TooltipContentProps['side']
  align?: TooltipContentProps['align']
  delayDuration?: number
  contentClass?: HTMLAttributes['class']
}>(), {
  side: 'top',
  align: 'center',
  delayDuration: 150,
})
</script>

<template>
  <TooltipProvider v-if="text?.trim()" :delay-duration="delayDuration">
    <Tooltip>
      <TooltipTrigger as-child><slot /></TooltipTrigger>
      <TooltipContent
        :side="side"
        :align="align"
        :collision-padding="12"
        :class="['max-w-[min(24rem,calc(100vw-1.5rem))] whitespace-pre-line break-words text-left leading-relaxed', contentClass]"
        data-app-tooltip
      >{{ text }}</TooltipContent>
    </Tooltip>
  </TooltipProvider>
  <slot v-else />
</template>
