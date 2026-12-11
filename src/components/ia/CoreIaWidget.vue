<script setup lang="ts">
import { computed, nextTick, ref, watch, type ComponentPublicInstance } from 'vue'
import { Button } from '@/components/ui/button'
import { useRoute } from 'vue-router'
import { Bot, X } from 'lucide-vue-next'
import { useUiStore } from '@/stores/ui/uiStore'
import { useChatViewport } from '@/composables/useChatViewport'
import { useCoreIaWidget } from '@/composables/useCoreIaWidget'
import ChatPage from '@/pages/agente/ChatPage.vue'

const ui = useUiStore()
const route = useRoute()
const open = ref(false)
const viewport = useChatViewport()
const launcher = ref<ComponentPublicInstance | null>(null)
function focusLauncher() {
  ;(launcher.value?.$el as HTMLButtonElement | undefined)?.focus()
}
const panel = ref<HTMLElement | null>(null)
const { habilitado } = useCoreIaWidget()
const visible = computed(
  () => ui.hasActiveModule('core-ia') && habilitado.value && route.name !== 'ia',
)
async function toggle() {
  open.value = !open.value
  await nextTick()
  if (open.value)
    (
      panel.value?.querySelector<HTMLElement>('textarea:not(:disabled)') ||
      panel.value?.querySelector<HTMLElement>(
        '[data-action-id] button:not(:disabled), a[href], button:not(:disabled)',
      )
    )?.focus()
  else focusLauncher()
}
async function close() {
  open.value = false
  await nextTick()
  focusLauncher()
}
watch(visible, (value) => {
  if (!value) open.value = false
})
function trapFocus(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  if (event.key !== 'Tab' || !panel.value) return
  const controls = Array.from(
    panel.value.querySelectorAll<HTMLElement>(
      'button:not(:disabled), a[href], textarea:not(:disabled), input:not([type="hidden"]), summary, audio[controls]',
    ),
  ).filter((element) => element.getClientRects().length)
  const first = controls[0]
  const last = controls[controls.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}
</script>

<template>
  <template v-if="visible">
    <div
      v-show="open"
      id="core-ia-panel"
      ref="panel"
      :style="{ '--chat-keyboard-inset': `${viewport.bottomInset}px` }"
      role="dialog"
      aria-label="Conversa com Core IA"
      class="core-ia-panel fixed inset-x-2 top-2 z-[45] flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-lg md:inset-x-auto md:bottom-24 md:right-6 md:top-auto md:h-[min(78dvh,760px,calc(100dvh-7rem))] md:w-[440px] xl:w-[520px]"
      @keydown="trapFocus"
    >
      <ChatPage embedded :active="open" @close="close" />
    </div>
    <!-- Mesmo encaixe da navegação, separado por 8 px e abaixo dos modais. -->
    <Button
      ref="launcher"
      type="button"
      :aria-label="open ? 'Fechar assistente' : 'Abrir assistente Core IA'"
      :aria-expanded="open"
      aria-controls="core-ia-panel"
      aria-haspopup="dialog"
      size="icon"
      class="core-ia-launcher fixed right-0 z-30 h-14 w-10 justify-start rounded-l-full rounded-r-none bg-primary/70 pl-3 pr-0 text-gray-200 shadow-lg hover:bg-primary/80 dark:text-gray-300 md:bottom-6 md:right-6 md:w-14 md:justify-center md:rounded-full md:bg-primary md:p-0 md:text-white md:dark:text-white md:hover:bg-primary/90 [&_svg]:size-6"
      :class="{ 'invisible pointer-events-none md:visible md:pointer-events-auto': open }"
      @click="toggle"
    >
      <X v-if="open" class="h-6 w-6" /><Bot v-else class="h-6 w-6" />
    </Button>
  </template>
</template>

<style scoped>
@media (max-width: 767px) {
  .core-ia-launcher {
    bottom: calc(var(--mobile-dock-bottom, 5.75rem) + 4rem);
  }
  .core-ia-panel {
    bottom: max(
      calc(var(--mobile-nav-height, 5rem) + 0.5rem),
      calc(var(--chat-keyboard-inset, 0px) + 0.5rem)
    );
  }
}
</style>
