<script setup lang="ts">
import type { SelectTriggerProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { ChevronDown } from 'lucide-vue-next'
import { Primitive, SelectIcon, SelectTrigger, useForwardProps } from 'reka-ui'
import { cn } from '@/lib/utils'
import { inject } from 'vue'
import { selectValidationKey } from './validation'

const validation = inject(selectValidationKey, null)
defineOptions({ inheritAttrs: false })

const props = defineProps<SelectTriggerProps & { class?: HTMLAttributes['class'] }>()

const delegatedProps = reactiveOmit(props, 'class')

const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <SelectTrigger v-bind="forwardedProps" as-child>
    <Primitive
      v-bind="$attrs"
      :as="props.as || 'button'"
      :as-child="props.asChild"
      :aria-required="validation?.required.value || undefined"
      :aria-invalid="validation?.invalid.value || $attrs['aria-invalid']"
      :aria-describedby="
        [$attrs['aria-describedby'], validation?.invalid.value ? validation.messageId : undefined]
          .filter(Boolean)
          .join(' ') || undefined
      "
      :class="
        cn(
          'flex h-9 min-w-0 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm ring-offset-background data-[placeholder]:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&>span]:min-w-0 [&>span]:truncate text-start',
          props.class,
          validation?.invalid.value && 'border-destructive ring-1 ring-destructive',
        )
      "
    >
      <slot />
      <SelectIcon as-child>
        <ChevronDown class="w-4 h-4 opacity-50 shrink-0" />
      </SelectIcon>
    </Primitive>
  </SelectTrigger>
</template>
