<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { Primitive, useForwardExpose, type TooltipContentProps } from 'reka-ui'
import Tooltip from './Tooltip.vue'
import TooltipContent from './TooltipContent.vue'
import TooltipProvider from './TooltipProvider.vue'
import TooltipTrigger from './TooltipTrigger.vue'
import { maskMonetaryText } from '@/utils/monetaryVisibility'

defineOptions({ inheritAttrs: false })
const { forwardRef } = useForwardExpose()

withDefaults(defineProps<{
  text?: string
  side?: TooltipContentProps['side']
  align?: TooltipContentProps['align']
  delayDuration?: number
  contentClass?: HTMLAttributes['class']
  disabledTrigger?: boolean
  triggerClass?: HTMLAttributes['class']
}>(), {
  side: 'top',
  align: 'center',
  delayDuration: 150,
})
</script>

<template>
  <TooltipProvider v-if="text?.trim()" :delay-duration="delayDuration">
    <Tooltip>
      <TooltipTrigger v-if="disabledTrigger" :ref="forwardRef" as-child v-bind="$attrs">
        <span
          tabindex="0"
          role="group"
          aria-disabled="true"
          :aria-label="maskMonetaryText(text)"
          :class="['inline-flex min-w-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', triggerClass]"
          @click.stop.prevent
          @keydown.enter.stop.prevent
          @keydown.space.stop.prevent
        ><slot /></span>
      </TooltipTrigger>
      <TooltipTrigger v-else :ref="forwardRef" as-child v-bind="$attrs"><slot /></TooltipTrigger>
      <TooltipContent
        :aria-label="maskMonetaryText(text)"
        :side="side"
        :align="align"
        :collision-padding="12"
        :class="['max-w-[min(24rem,calc(100vw-1.5rem))] whitespace-pre-line break-words text-left leading-relaxed', contentClass]"
        data-app-tooltip
      >{{ maskMonetaryText(text) }}</TooltipContent>
    </Tooltip>
  </TooltipProvider>
  <Primitive v-else :ref="forwardRef" as-child v-bind="$attrs"><slot /></Primitive>
</template>
