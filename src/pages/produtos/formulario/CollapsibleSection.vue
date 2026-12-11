<template>
  <div class="rounded-xl border border-border/70 bg-background/40 dark:bg-background/20">
    <button type="button"
      class="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-4 py-3 text-left hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      :aria-expanded="open" :aria-controls="bodyId"
      @click="open = !open">
      <span class="flex items-center gap-2 text-sm font-medium text-foreground">
        <component :is="icon" v-if="icon" class="h-4 w-4 text-primary" aria-hidden="true" />
        {{ title }}
      </span>
      <ChevronDown class="h-4 w-4 text-muted-foreground transition-transform duration-200"
        aria-hidden="true"
        :class="{ 'rotate-180': open }" />
    </button>
    <Transition name="product-reveal">
      <div v-show="open" :id="bodyId" class="border-t border-border/60 px-4 py-4">
        <slot />
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ChevronDown, type LucideIcon } from 'lucide-vue-next'
import { useId } from 'vue'
import '../products.css'
const bodyId = `product-section-${useId()}`

defineProps<{
  title: string
  icon?: LucideIcon
}>()

const open = defineModel<boolean>('open', { default: true })
</script>
