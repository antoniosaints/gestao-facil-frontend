<script setup lang="ts">
import { useOperationsUi } from '@/composables/useOperationsUi'
const operationsUiClass = useOperationsUi()
import type { DialogContentEmits, DialogContentProps } from "reka-ui"
import type { HTMLAttributes, StyleValue } from "vue"
import { reactiveOmit } from "@vueuse/core"
import { X } from "lucide-vue-next"
import {
  DialogClose,
  DialogContent,

  DialogOverlay,
  DialogPortal,
  useForwardPropsEmits,
} from "reka-ui"
import { cn } from "@/lib/utils"
import { provideModalContentLayer, usePortalLayer } from "@/components/formulario/modal-layer"

const props = defineProps<
  DialogContentProps & {
    class?: HTMLAttributes["class"]
    overlayClass?: HTMLAttributes["class"]
    overlayStyle?: StyleValue
    contentStyle?: StyleValue
  }
>()
const emits = defineEmits<DialogContentEmits>()

const delegatedProps = reactiveOmit(props, "class", "overlayClass", "overlayStyle", "contentStyle")

const forwarded = useForwardPropsEmits(delegatedProps, emits)
const overlayZIndex = usePortalLayer(5, 50)
const contentZIndex = provideModalContentLayer(usePortalLayer(6, 50), () => props.contentStyle)
</script>

<template>
  <DialogPortal>
    <DialogOverlay
      :style="[{ zIndex: overlayZIndex }, props.overlayStyle]"
      :class="
        cn(
          'fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
          operationsUiClass, props.overlayClass,
        )
      "
    />
    <DialogContent
      v-bind="forwarded"
      :style="[{ zIndex: contentZIndex }, props.contentStyle]"
      :class="
        cn(
          'dialog-surface fixed left-1/2 top-1/2 z-50 grid min-w-0 w-[calc(100%-1rem)] max-w-lg max-h-[calc(100dvh-1rem)] overflow-y-auto overscroll-contain -translate-x-1/2 -translate-y-1/2 gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg',
          operationsUiClass, props.class,
        )"
    >
      <slot />

      <DialogClose
        class="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
      >
        <X class="w-4 h-4" />
        <span class="sr-only">Fechar</span>
      </DialogClose>
    </DialogContent>
  </DialogPortal>
</template>

<style>
.dialog-surface :where(form, fieldset, .grid > *) { min-width: 0; }
.dialog-surface:not(.modal-form-content) > .dialog-header { padding-right: 2rem; overflow-wrap: break-word; }
@media (max-width: 767px) {
  .dialog-footer > :is(button, a) { max-width: 100%; height: auto; min-height: 2.25rem; white-space: normal; }
}
</style>
