<template>
  <ConfirmAlertDialog
    v-if="variant === 'alert-dialog'"
    :open="isOpen"
    :title="title"
    :description="message"
    :cancel-text="cancelText"
    :confirm-text="confirmText"
    :confirm-class="colorMap(color)"
    @confirm="onYes"
    @cancel="onNo"
  />
  <ModalView
    v-else
    v-model:open="isOpen"
    :title="title"
    :description="message"
    :icon="BadgeInfo"
    size="lg"
    content-class="gap-0"
    body-class="hidden"
    header-class="px-5 pb-4 pt-5 sm:px-6 sm:pt-6"
  >
    <template #footer>
      <div class="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
        <Button
          type="button"
          variant="outline"
          class="order-2 h-auto min-h-10 w-full whitespace-normal break-words px-4 py-2.5 sm:order-1"
          @click="onNo"
        >
          {{ cancelText }}
        </Button>
        <Button
          type="button"
          class="order-1 h-auto min-h-10 w-full whitespace-normal break-words px-4 py-2.5 text-white sm:order-2"
          :class="colorMap(color)"
          @click="onYes"
        >
          {{ confirmText }}
        </Button>
      </div>
    </template>
  </ModalView>
</template>

<script setup lang="ts">
import { useConfirm } from '@/composables/useConfirm'
import ModalView from '../formulario/ModalView.vue'
import ConfirmAlertDialog from './ConfirmAlertDialog.vue'
import { Button } from '@/components/ui/button'
import { BadgeInfo } from 'lucide-vue-next'

const colorMap = (color: string) => {
  switch (color) {
    case 'info':
      return 'bg-info hover:bg-info/80'
    case 'warning':
      return 'bg-warning hover:bg-warning/80'
    case 'danger':
      return 'bg-danger hover:bg-danger/80'
    case 'success':
      return 'bg-green-600 hover:bg-green-600/80 dark:bg-green-800 dark:hover:bg-green-800/80'
    default:
      return 'bg-primary hover:bg-primary/80'
  }
}

const { isOpen, title, message, cancelText, confirmText, onYes, onNo, color, variant } = useConfirm()
</script>
