<script setup lang="ts">
import { provide, ref, useSlots, watch } from 'vue'
import { TriangleAlert } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { allocateModalLayer, modalLayerKey } from '@/components/formulario/modal-layer'

const props = defineProps<{
  open: boolean
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  confirmClass?: string
  busy?: boolean
  contentClass?: string
}>()
const emit = defineEmits<{ confirm: []; cancel: [] }>()
const slots = useSlots()
const layer = ref(60)
provide(modalLayerKey, layer)
watch(
  () => props.open,
  (open) => {
    if (open) layer.value = allocateModalLayer()
  },
  { immediate: true, flush: 'sync' },
)
function focusSafeAction(event: Event) {
  if (!slots.footer || !(event.target instanceof HTMLElement)) return
  const cancel = event.target.querySelector<HTMLButtonElement>('button:not(:disabled)')
  if (cancel) {
    event.preventDefault()
    cancel.focus()
  }
}
</script>

<template>
  <AlertDialog :open="open" @update:open="!$event && !busy && emit('cancel')">
    <AlertDialogContent
      class="gap-4 p-5 sm:p-6"
      :class="contentClass"
      @escape-key-down="busy && $event.preventDefault()"
      @open-auto-focus="focusSafeAction"
    >
      <AlertDialogHeader class="min-w-0">
        <AlertDialogTitle class="flex items-start gap-2 break-words">
          <TriangleAlert class="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />{{
            title
          }}
        </AlertDialogTitle>
        <AlertDialogDescription class="whitespace-pre-line break-words leading-relaxed">{{
          description || 'Confira os dados antes de confirmar.'
        }}</AlertDialogDescription>
      </AlertDialogHeader>
      <slot />
      <AlertDialogFooter>
        <slot name="footer">
          <div class="grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
            <AlertDialogCancel
              :disabled="busy"
              class="order-2 m-0 h-auto min-h-10 whitespace-normal break-words px-4 py-2.5 sm:order-1"
              @click="emit('cancel')"
              >{{ cancelText || 'Cancelar' }}</AlertDialogCancel
            >
            <Button
              type="button"
              :disabled="busy"
              class="order-1 h-auto min-h-10 whitespace-normal break-words px-4 py-2.5 text-white sm:order-2"
              :class="confirmClass || 'bg-danger hover:bg-danger/80'"
              @click="emit('confirm')"
              >{{ confirmText || 'Confirmar' }}</Button
            >
          </div>
        </slot>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
