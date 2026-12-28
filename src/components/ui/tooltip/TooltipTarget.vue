<script setup lang="ts">
import { useAttrs } from 'vue'
import { Primitive, useForwardExpose } from 'reka-ui'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ controlState?: unknown }>()
const attrs = useAttrs()
const { forwardRef } = useForwardExpose()
function forwardedAttrs() {
  // O tooltip tem estado próprio; ele não deve substituir checked/open do controle.
  const { 'data-state': _tooltipState, ...rest } = attrs
  return props.controlState === undefined ? rest : { ...rest, 'data-state': props.controlState }
}
</script>

<template>
  <Primitive :ref="forwardRef" as-child v-bind="forwardedAttrs()"><slot /></Primitive>
</template>
