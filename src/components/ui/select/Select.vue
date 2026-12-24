<script setup lang="ts">
import type { SelectRootEmits, SelectRootProps } from 'reka-ui'
import { SelectRoot, useForwardPropsEmits } from 'reka-ui'
import { computed, provide, ref, useId } from 'vue'
import SelectFormValidation from './SelectFormValidation.vue'
import { selectValidationKey } from './validation'

const props = defineProps<SelectRootProps>()
const emits = defineEmits<SelectRootEmits>()

const forwarded = useForwardPropsEmits(props, emits)
const invalid = ref(false)
provide(selectValidationKey, {
  required: computed(() => Boolean(props.required)),
  invalid,
  messageId: `select-required-${useId()}`,
})
</script>

<template>
  <SelectRoot v-bind="forwarded" :required="false">
    <slot />
    <SelectFormValidation />
  </SelectRoot>
</template>
