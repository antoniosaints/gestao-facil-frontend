<script lang="ts" setup>
import { useOperationsUi } from '@/composables/useOperationsUi'
const operationsUiClass = useOperationsUi()
import type { DialogContentEmits, DialogContentProps } from "reka-ui"
import type { HTMLAttributes, StyleValue } from "vue"
import { reactiveOmit } from "@vueuse/core"
import { useForwardPropsEmits } from "reka-ui"
import { DrawerContent, DrawerHandle, DrawerPortal } from "vaul-vue"
import { cn } from "@/lib/utils"
import { provideModalContentLayer, usePortalLayer } from "@/components/formulario/modal-layer"
import DrawerOverlay from "./DrawerOverlay.vue"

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
const forwardedProps = useForwardPropsEmits(delegatedProps, emits)
const overlayZIndex = usePortalLayer(0, 50)
const contentZIndex = provideModalContentLayer(usePortalLayer(1, 50), () => props.contentStyle)
</script>

<template>
  <DrawerPortal>
    <DrawerOverlay :class="[operationsUiClass, props.overlayClass]" :style="[{ zIndex: overlayZIndex }, props.overlayStyle]" />
    <DrawerContent
      v-bind="forwardedProps" :style="[{ zIndex: contentZIndex }, props.contentStyle]" :class="cn(
        'fixed inset-x-0 bottom-0 z-50 mt-24 flex h-auto max-h-[calc(100dvh-1rem)] flex-col overflow-y-auto overscroll-contain rounded-t-[10px] border bg-background pb-[env(safe-area-inset-bottom)]',
        operationsUiClass, props.class,
      )"
    >
      <DrawerHandle prevent-cycle class="mx-auto mt-4 h-2 w-[100px] shrink-0 rounded-full bg-muted" />
      <slot />
    </DrawerContent>
  </DrawerPortal>
</template>
