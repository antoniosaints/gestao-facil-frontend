<script setup lang="ts">
import type { TooltipTriggerProps } from "reka-ui"
import { TooltipTrigger, useForwardExpose } from "reka-ui"
import TooltipTarget from './TooltipTarget.vue'

const props = defineProps<TooltipTriggerProps>()
const { forwardRef } = useForwardExpose()
</script>

<template>
  <TooltipTrigger :ref="forwardRef" v-bind="props">
    <TooltipTarget v-if="props.asChild" :control-state="$attrs['data-state']"><slot /></TooltipTarget>
    <slot v-else />
  </TooltipTrigger>
</template>
