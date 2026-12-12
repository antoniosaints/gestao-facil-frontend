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
    <!-- O alvo fica parado; só a superfície sobe, evitando saltos sob o ponteiro. -->
    <Button
      ref="launcher"
      type="button"
      :aria-label="open ? 'Fechar assistente' : 'Abrir assistente Core IA'"
      :aria-expanded="open"
      aria-controls="core-ia-panel"
      aria-haspopup="dialog"
      size="icon"
      class="core-ia-launcher fixed right-0 z-30 h-11 w-11 rounded-none bg-transparent p-0 text-primary-foreground shadow-none hover:bg-transparent md:bottom-0 md:right-6 md:h-7 [&_svg]:size-5"
      :class="{ 'invisible pointer-events-none md:visible md:pointer-events-auto': open }"
      @click="toggle"
    >
      <span
        aria-hidden="true"
        class="core-ia-launcher-surface absolute inset-x-0 bottom-0 flex h-11 items-center justify-center rounded-l-full bg-primary/80 shadow-sm md:-bottom-2 md:h-9 md:rounded-b-none md:rounded-t-xl md:bg-primary"
      >
        <X v-if="open" class="size-5" /><Bot v-else class="size-5" />
      </span>
    </Button>
  </template>
</template>

<style scoped>
.core-ia-launcher {
  overflow: visible;
  touch-action: manipulation;
}
.core-ia-launcher:focus-visible {
  outline: none;
  box-shadow: none;
}
.core-ia-launcher:focus-visible .core-ia-launcher-surface {
  outline: 2px solid hsl(var(--ring));
  outline-offset: 3px;
}
.core-ia-launcher-surface {
  transition: transform 180ms cubic-bezier(.2, .8, .2, 1.1), background-color 120ms ease;
}
@media (min-width: 768px) {
  .core-ia-launcher {
    bottom: env(safe-area-inset-bottom, 0px);
  }
  .core-ia-launcher:is(:focus-visible, [aria-expanded='true']) .core-ia-launcher-surface {
    transform: translateY(-12px);
  }
}
@media (min-width: 768px) and (hover: hover) and (pointer: fine) {
  .core-ia-launcher:hover .core-ia-launcher-surface {
    transform: translateY(-12px);
  }
}
@media (min-width: 768px) and (pointer: coarse) {
  .core-ia-launcher,
  .core-ia-launcher-surface {
    height: 44px;
  }
  .core-ia-launcher-surface {
    bottom: 0;
  }
}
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
@media (prefers-reduced-motion: reduce) {
  .core-ia-launcher-surface {
    transition: none;
  }
}
</style>
