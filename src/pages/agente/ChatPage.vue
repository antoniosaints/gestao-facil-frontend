<script setup lang="ts">
import { AppTooltip } from '@/components/ui/tooltip'
import { computed, nextTick, onMounted, ref, useId, watch, type ComponentPublicInstance } from 'vue'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Alert } from '@/components/ui/alert'
import {
  Bot,
  Settings,
  SendHorizontal,
  X,
  Package,
  Users,
  ShoppingBag,
  ReceiptText,
  ImagePlus,
  Mic,
  Square,
  AudioLines,
  Paperclip,
  Sparkles,
  RotateCcw,
  Check,
  ArrowUpRight,
  Trash2,
  Wrench,
} from 'lucide-vue-next'
import { useToast } from 'vue-toastification'
import { useUiStore } from '@/stores/ui/uiStore'
import { useChatViewport } from '@/composables/useChatViewport'
import { useCoreIaWidget } from '@/composables/useCoreIaWidget'
import { useCoreIaChat } from '@/composables/useCoreIaChat'
import { useCoreIaAudio } from '@/composables/useCoreIaAudio'
import { formatCoreIaMessage } from '@/utils/coreIaMarkdown'
import type { CoreIaAction } from '@/repositories/gemini-repository'
import CoreIaReportFile from '@/components/ia/CoreIaReportFile.vue'
import IaUsageIndicator from '@/components/ia/IaUsageIndicator.vue'
import CoreIaChoiceCard from '@/components/ia/CoreIaChoiceCard.vue'

const props = defineProps<{ embedded?: boolean; active?: boolean }>()
const chatRoot = ref<HTMLElement | null>(null)
const viewport = useChatViewport()
// No mobile, a página completa acompanha o viewport visual: quando o
// teclado abre, o iOS rola a página e encolhe a área visível, e sem isso
// o chat saía da tela deixando só o rodapé e um fundo em branco.
const chatStyle = computed(() => {
  if (props.embedded || !viewport.height) return undefined
  if (viewport.width > 767)
    return { height: `${Math.max(0, viewport.height - 64)}px` }
  return {
    height: `${viewport.height}px`,
    top: `${viewport.offsetTop}px`,
  }
})

const emit = defineEmits<{ close: [] }>()
const ui = useUiStore()
const toast = useToast()
const { habilitado } = useCoreIaWidget()
const {
  messages,
  busy,
  phase,
  error,
  draft,
  selectedImage,
  selectedAudio: draftAudio,
  send,
  decide,
  retryLast,
  clear,
  revisionDraft,
  selectChoice,
  tasks,
  taskDecision,
} = useCoreIaChat()
const audio = useCoreIaAudio((message) => toast.error(message), draftAudio)
const {
  selected: selectedAudio,
  preparing: preparingAudio,
  recording,
  requesting,
  seconds,
  supported,
} = audio
const preparingImage = ref(false)
const chatContainer = ref<HTMLElement | null>(null)
const composer = ref<ComponentPublicInstance | null>(null)
const widgetPreferenceId = `core-chat-widget-${useId()}`
function focusComposer() {
  ;(composer.value?.$el as HTMLTextAreaElement | undefined)?.focus()
}
async function resizeComposer() {
  await nextTick()
  const element = composer.value?.$el as HTMLTextAreaElement | undefined
  if (!element) return
  element.style.height = 'auto'
  element.style.height = `${Math.max(props.embedded ? 64 : 44, Math.min(element.scrollHeight, props.embedded ? 112 : 160))}px`
}
const imageInput = ref<HTMLInputElement | null>(null)
const audioInput = ref<HTMLInputElement | null>(null)
const usageIndicator = ref<{ refresh: () => void } | null>(null)
const pending = computed(() =>
  messages.value
    .flatMap((message) => message.actions || [])
    .find((action) => action.state !== 'done'),
)
const blocked = computed(
  () =>
    busy.value ||
    recording.value ||
    requesting.value ||
    preparingAudio.value ||
    preparingImage.value,
)
const canSend = computed(
  () => !blocked.value && Boolean(draft.value.trim() || selectedImage.value || selectedAudio.value),
)
const greeting = computed(() => ui.usuarioLogged?.nome?.split(' ')[0] || '')
watch([draft, () => viewport.width], resizeComposer)
onMounted(resizeComposer)
const shortcuts = [
  {
    title: 'Pendências do mês',
    icon: ReceiptText,
    text: 'Quais são as pendências financeiras deste mês?',
    hint: 'Contas a pagar e a receber pelo vencimento',
  },
  {
    title: 'Relatórios em PDF',
    icon: Paperclip,
    text: 'Gere um relatório de vendas deste mês em PDF',
    hint: 'Produtos, vendas e financeiro no próprio chat',
  },
  {
    title: 'Registrar venda',
    icon: ShoppingBag,
    text: 'Quero registrar uma venda de ',
    hint: 'Produtos, serviços e quantidades',
  },
  {
    title: 'Lançar receita ou despesa',
    icon: ReceiptText,
    text: 'Quero registrar uma despesa de ',
    hint: 'Valor, descrição e conta financeira',
  },
  {
    title: 'Cadastrar produto',
    icon: Package,
    text: 'Quero cadastrar um produto: ',
    hint: 'Nome, preço e estoque inicial',
  },
  {
    title: 'Cadastrar cliente',
    icon: Users,
    text: 'Quero cadastrar um cliente: ',
    hint: 'Nome e contato, se houver',
  },
  {
    title: 'Cadastrar serviço',
    icon: Wrench,
    text: 'Quero cadastrar um serviço: ',
    hint: 'Nome e preço do serviço',
  },
]
const visibleShortcuts = computed(() =>
  props.embedded
    ? shortcuts
    : [
        ...shortcuts,
        {
          title: 'Conhecer as possibilidades',
          icon: Sparkles,
          text: 'Como o Core IA pode me ajudar?',
          hint: 'Veja o que você pode fazer pelo chat',
        },
      ],
)
function fill(text: string) {
  if (blocked.value) return
  draft.value = text
  nextTick(focusComposer)
}
async function scroll() {
  await nextTick()
  if (!chatContainer.value) return
  const review =
    pending.value &&
    chatContainer.value.querySelector<HTMLElement>(`[data-action-id="${pending.value.id}"]`)
  if (review)
    chatContainer.value.scrollTop +=
      review.getBoundingClientRect().top - chatContainer.value.getBoundingClientRect().top - 16
  else chatContainer.value.scrollTop = messages.value.length ? chatContainer.value.scrollHeight : 0
}
watch(() => [messages.value.length, busy.value, error.value], scroll)
onMounted(scroll)
watch(
  () => pending.value?.id,
  async (id) => {
    if (!id) return
    await scroll()
    chatContainer.value
      ?.querySelector<HTMLElement>(`[data-action-id="${id}"] h3`)
      ?.focus({ preventScroll: true })
  },
)
watch(
  () => props.active,
  (active) => {
    if (active) {
      scroll()
      resizeComposer()
    } else if (props.embedded) audio.cancel()
  },
)
watch(
  () => `${ui.usuarioLogged?.contaId}:${ui.usuarioLogged?.id}`,
  () => {
    selectedImage.value = null
    audio.cancel()
    audio.remove()
  },
)
async function sendMessage() {
  if (!canSend.value) return
  const text = draft.value.trim()
  const image = selectedImage.value
  const attachment = selectedAudio.value
  draft.value = ''
  selectedImage.value = null
  audio.remove()
  const success = await send(text, image, attachment, image?.dataUrl)
  if (success) usageIndicator.value?.refresh()
  if (!pending.value) nextTick(focusComposer)
}
async function decision(action: CoreIaAction, value: 'confirm' | 'cancel') {
  await decide(action, value)
  usageIndicator.value?.refresh()
}
async function revise(action: CoreIaAction) {
  await decide(action, 'cancel')
  if (action.state === 'done') {
    draft.value = revisionDraft(action)
    nextTick(focusComposer)
  }
}
function readFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'))
    reader.readAsDataURL(file)
  })
}
async function selectImage(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
    toast.error('Selecione uma imagem de até 10 MB.')
    return
  }
  preparingImage.value = true
  const accountScope = `${ui.usuarioLogged?.contaId}:${ui.usuarioLogged?.id}`
  try {
    const original = await readFile(file)
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Imagem não suportada. Use JPG, PNG ou WebP.'))
      img.src = original
    })
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Não foi possível preparar a imagem.')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8)
    const data = dataUrl.split(',')[1] || ''
    if (data.length > Math.ceil((4 * 1024 * 1024) / 3) * 4)
      throw new Error('Reduza a imagem para enviar.')
    if (accountScope !== `${ui.usuarioLogged?.contaId}:${ui.usuarioLogged?.id}`) return
    audio.remove()
    selectedImage.value = { dataUrl, data, mimeType: 'image/jpeg', name: file.name }
  } catch (err) {
    toast.error((err as Error).message)
  } finally {
    preparingImage.value = false
  }
}
async function selectAudio(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (file) {
    selectedImage.value = null
    await audio.select(file)
  }
}
function startRecording() {
  selectedImage.value = null
  audio.remove()
  audio.start()
}
function newChat() {
  if (blocked.value) return
  clear()
  selectedImage.value = null
  audio.remove()
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    sendMessage()
  }
}
</script>

<template>
  <section
    ref="chatRoot"
    :style="chatStyle"
    role="region"
    :class="[
      'core-chat flex min-h-0 min-w-0 flex-col overflow-hidden',
      embedded
        ? 'h-full bg-card text-card-foreground'
        : 'core-chat-page h-[calc(100dvh-4rem)] bg-background text-foreground max-md:fixed max-md:inset-x-0 max-md:top-0 max-md:z-30 max-md:h-dvh',
    ]"
    aria-label="Assistente Core IA"
  >
    <header
      class="core-chat-header flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 sm:px-5"
      :class="embedded ? 'border-b border-border bg-card py-3' : 'py-2'"
    >
      <div class="flex min-w-0 items-center gap-3">
        <span
          class="grid shrink-0 place-items-center text-primary"
          :class="embedded ? 'size-10 rounded-lg border border-primary/15 bg-primary/10' : 'size-6'"
          aria-hidden="true"
          ><Bot class="size-5"
        /></span>
        <div class="min-w-0">
          <h1
            class="flex items-center gap-2 font-semibold"
            :class="embedded ? 'text-sm' : 'text-base'"
          >
            Core IA
          </h1>
          <p v-if="embedded" class="mt-0.5 text-xs text-muted-foreground">Assistente de gestão</p>
        </div>
      </div>
      <div class="flex shrink-0 flex-wrap items-center gap-1">
        <IaUsageIndicator v-if="!embedded" ref="usageIndicator" dense />
        <AppTooltip v-if="messages.length" text="Nova conversa">
          <Button

            type="button"
            variant="ghost"
            size="icon"
            class="h-11 w-11"
            aria-label="Nova conversa"

            :disabled="blocked"
            @click="newChat"
            ><Trash2 aria-hidden="true"
          /></Button>
        </AppTooltip>
        <AppTooltip v-if="embedded" text="Abrir chat completo">
          <Button  as-child variant="ghost" size="icon" class="h-11 w-11"
            ><RouterLink
              to="/chat/ia"
              aria-label="Abrir chat completo"

              @click="emit('close')"
              ><ArrowUpRight aria-hidden="true" /></RouterLink
          ></Button>
        </AppTooltip>
        <Popover v-else>
          <PopoverTrigger as-child
              >
            <AppTooltip text="Preferências do chat">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                class="h-11 w-11"
                aria-label="Preferências do chat"

                ><Settings aria-hidden="true" /></Button
            >
            </AppTooltip>
          </PopoverTrigger>
          <PopoverContent align="end" class="w-72">
            <div class="flex items-start justify-between gap-4">
              <Label :for="widgetPreferenceId" class="space-y-1 leading-normal"
                ><span class="block font-medium">Assistente flutuante</span
                ><span class="block text-xs font-normal text-muted-foreground"
                  >Acesse esta conversa em outras telas.</span
                ></Label
              >
              <Switch :id="widgetPreferenceId" v-model="habilitado" />
            </div>
          </PopoverContent>
        </Popover>
        <Button
          v-if="embedded"
          type="button"
          variant="ghost"
          size="icon"
          class="h-11 w-11"
          aria-label="Fechar assistente"
          @click="emit('close')"
          ><X aria-hidden="true"
        /></Button>
        <AppTooltip v-else text="Fechar chat">
          <Button

            as-child
            variant="ghost"
            size="icon"
            class="h-11 w-11 md:hidden"
            ><RouterLink to="/" aria-label="Fechar chat"
              ><X aria-hidden="true" /></RouterLink
          ></Button>
        </AppTooltip>
      </div>
    </header>

    <div
      v-if="tasks.length"
      class="shrink-0 space-y-1.5 px-4 pb-2"
      aria-label="Tarefas da conversa"
    >
      <div
        v-for="task in tasks"
        :key="task.id"
        class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-muted/60 px-3 py-1.5 text-xs"
      >
        <span class="min-w-0 flex-1 truncate"
          ><strong>{{ task.agent }}</strong> · {{ task.summary || task.title }}
          <span class="text-muted-foreground"
            >·
            {{
              task.active
                ? task.status === 'review'
                  ? 'Aguardando confirmação'
                  : 'Em andamento'
                : 'Pausada'
            }}</span
          ></span
        >
        <Button
          v-if="!task.active"
          variant="ghost"
          class="h-9 px-2 text-xs"
          :disabled="busy"
          :aria-label="`Retomar ${task.title}`"
          @click="taskDecision(task.id, 'resume')"
          >Retomar</Button
        >
        <Button
          variant="ghost"
          class="h-9 px-2 text-xs"
          :disabled="busy"
          :aria-label="`Cancelar tarefa: ${task.title}`"
          @click="taskDecision(task.id, 'cancel')"
          >Cancelar</Button
        >
      </div>
    </div>

    <main
      ref="chatContainer"
      class="core-chat-messages min-h-0 flex-1 overflow-y-auto overscroll-contain"
      :class="embedded ? 'bg-muted/30' : ''"
      role="log"
      aria-label="Mensagens da conversa"
      aria-live="polite"
      :aria-busy="busy"
    >
      <div
        class="core-chat-thread mx-auto flex w-full min-w-0 flex-col"
        :class="embedded ? 'max-w-4xl p-4 md:p-6' : 'min-h-full max-w-3xl px-4 py-6 sm:px-6'"
        :style="!embedded && !messages.length ? { justifyContent: 'center' } : undefined"
      >
        <div
          v-if="!messages.length"
          class="core-chat-welcome py-2"
          :class="embedded ? '' : 'text-center'"
        >
          <p v-if="embedded" class="mb-2 text-xs font-medium text-primary">
            Seu negócio, em uma conversa
          </p>
          <h2
            class="font-semibold tracking-tight"
            :class="embedded ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl'"
          >
            {{ greeting ? `Olá, ${greeting}.` : 'Olá.' }} Como posso ajudar?
          </h2>
          <p
            class="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground"
            :class="{ 'mx-auto': !embedded }"
          >
            Consulte seu negócio ou peça um cadastro. Você revisa antes de confirmar.
          </p>
          <div
            class="mt-6 grid gap-2"
            :class="embedded ? 'grid-cols-1' : 'grid-cols-2 max-[359px]:grid-cols-1'"
          >
            <Button
              v-for="shortcut in visibleShortcuts"
              :key="shortcut.title"
              type="button"
              variant="outline"
              class="h-auto min-h-16 justify-start gap-3 whitespace-normal rounded-xl border-border/60 bg-transparent p-3 text-left shadow-none hover:border-primary/30 hover:bg-accent"
              @click="fill(shortcut.text)"
            >
              <span
                class="grid shrink-0 place-items-center text-primary"
                :class="
                  embedded
                    ? 'size-9 rounded-lg bg-primary/10'
                    : 'hidden sm:grid sm:size-9 sm:rounded-lg sm:bg-primary/10'
                "
                aria-hidden="true"
                ><component :is="shortcut.icon" :size="18" /></span
              ><span class="min-w-0"
                ><span class="block text-sm font-medium">{{ shortcut.title }}</span
                ><span
                  class="mt-1 text-xs text-muted-foreground"
                  :class="embedded ? 'block' : 'hidden sm:block'"
                  >{{ shortcut.hint }}</span
                ></span
              >
            </Button>
          </div>
          <Button
            v-if="embedded"
            type="button"
            variant="link"
            class="mt-3 min-h-11 px-0 text-foreground"
            @click="fill('Como o Core IA pode me ajudar?')"
          >
            Conhecer as possibilidades
          </Button>
        </div>

        <article
          v-for="message in messages"
          :key="message.id"
          class="flex min-w-0 flex-col"
          :class="[
            message.isUser ? 'items-end' : 'items-start',
            embedded ? 'mb-4' : 'mb-5 sm:mb-6',
          ]"
          :aria-label="message.isUser ? 'Sua mensagem' : 'Resposta do Core IA'"
        >
          <span v-if="embedded" class="mb-1.5 text-xs font-medium text-muted-foreground">{{
            message.isUser ? 'Você' : 'Core IA'
          }}</span>
          <div
            class="core-chat-message min-w-0"
            :class="{
              'core-chat-message--user': message.isUser,
              'core-chat-message--assistant': !message.isUser,
              'core-chat-message--rich':
                !message.isUser &&
                (message.files?.length || message.actions?.length || message.selections?.length),
            }"
          >
            <img
              v-if="message.imagePreview"
              :src="message.imagePreview"
              alt="Imagem enviada"
              class="mb-3 max-h-48 rounded-lg object-contain"
            />
            <div v-if="message.audioName" class="mb-2 flex items-center gap-2 text-sm">
              <AudioLines :size="18" aria-hidden="true" />{{ message.audioName }}
            </div>
            <div
              class="message-content leading-[1.65]"
              :class="embedded ? 'text-sm' : 'text-base sm:text-[15px]'"
              v-html="formatCoreIaMessage(message.text)"
            ></div>
            <div
              v-if="message.files?.length"
              class="mt-3 space-y-2"
              aria-label="Relatórios anexados"
            >
              <CoreIaReportFile v-for="file in message.files" :key="file.id" :file="file" />
            </div>
            <details
              v-if="message.transcript"
              open
              class="mt-3 border-t border-current/20 pt-2 text-sm"
            >
              <summary class="min-h-8 cursor-pointer font-medium">Ver transcrição</summary>
              <p class="mt-2 whitespace-pre-wrap leading-relaxed">{{ message.transcript }}</p>
            </details>
            <CoreIaChoiceCard
              v-for="choice in message.selections"
              :key="choice.id"
              :choice="choice"
              :busy="busy"
              @submit="
                (decision, recordId, values) => selectChoice(choice, decision, recordId, values)
              "
            />
            <div
              v-for="action in message.actions"
              :key="action.id"
              class="mt-4 overflow-hidden rounded-lg border border-primary/20 bg-card text-foreground"
              :data-action-id="action.id"
            >
              <div class="border-b border-primary/15 bg-primary/5 px-3 py-3">
                <h3 tabindex="-1" class="text-sm font-semibold focus-visible:outline-none">
                  {{ action.title }}
                </h3>
                <p class="mt-1 text-xs text-muted-foreground">
                  {{
                    action.state === 'done'
                      ? 'Revisão encerrada. Veja o resultado na conversa.'
                      : 'Confira antes de gravar. Esta revisão vale por 10 minutos.'
                  }}
                </p>
              </div>
              <dl class="divide-y px-3">
                <div v-for="(field, index) in action.fields" :key="index" class="py-2.5">
                  <dt class="text-xs text-muted-foreground">{{ field.label }}</dt>
                  <dd class="mt-1 whitespace-pre-wrap break-words text-sm font-medium">
                    {{ field.value }}
                  </dd>
                </div>
              </dl>
              <div v-if="action.state !== 'done'" class="flex flex-wrap gap-2 border-t p-3">
                <Button
                  class="min-h-11 text-white"
                  :disabled="busy"
                  @click="decision(action, 'confirm')"
                >
                  <Check :size="17" />Confirmar cadastro
                </Button>
                <Button variant="outline" class="min-h-11" :disabled="busy" @click="revise(action)">
                  Corrigir
                </Button>
                <Button
                  variant="outline"
                  class="min-h-11"
                  :disabled="busy"
                  @click="decision(action, 'cancel')"
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </div>
        </article>
        <div
          v-if="busy"
          class="flex items-center gap-3 py-3 text-sm text-muted-foreground"
          role="status"
        >
          <span
            class="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-primary/20 border-t-primary"
            aria-hidden="true"
          />{{ phase }}
        </div>
      </div>
    </main>

    <footer
      class="core-chat-footer shrink-0 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6"
      :class="embedded ? 'border-t border-border bg-card' : 'bg-background'"
    >
      <div class="mx-auto space-y-2" :class="embedded ? 'max-w-4xl' : 'max-w-[720px]'">
        <Alert v-if="error" variant="destructive" class="text-sm">
          <p>{{ error }}</p>
          <Button
            type="button"
            variant="outline"
            class="mt-2 min-h-11"
            :disabled="busy"
            @click="retryLast"
          >
            <RotateCcw :size="15" />Tentar novamente
          </Button>
        </Alert>
        <p v-if="pending" class="text-xs text-muted-foreground">
          Há um cadastro aguardando revisão. Você pode consultar outros assuntos; isso não confirma
          o cadastro. Use Corrigir ou Cancelar quando necessário.
        </p>
        <div v-if="selectedImage" class="flex items-center gap-3 rounded-lg border p-2">
          <img
            :src="selectedImage.dataUrl"
            alt="Imagem selecionada"
            class="h-12 w-12 rounded object-cover"
          /><span class="min-w-0 flex-1 truncate text-sm">{{ selectedImage.name }}</span
          ><Button
            variant="ghost"
            size="icon"
            class="h-11 w-11 shrink-0 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Remover imagem"
            @click="selectedImage = null"
          >
            <X :size="18" />
          </Button>
        </div>
        <div v-if="selectedAudio" class="rounded-lg border p-2">
          <div class="flex items-center justify-between gap-2">
            <span class="min-w-0 truncate text-sm">{{ selectedAudio.name }}</span
            ><Button
              variant="ghost"
              size="icon"
              class="h-11 w-11 shrink-0 text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="Remover áudio"
              @click="audio.remove"
            >
              <X :size="18" />
            </Button>
          </div>
          <audio
            :src="selectedAudio.url"
            controls
            preload="metadata"
            class="h-10 w-full"
            aria-label="Ouvir áudio antes de enviar"
          />
        </div>
        <div
          v-if="recording || requesting"
          class="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-2"
          role="status"
        >
          <Mic :size="18" class="text-destructive" aria-hidden="true" /><span
            class="flex-1 text-sm"
            >{{
              requesting
                ? 'Aguardando microfone…'
                : `Gravando ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} / 1:30`
            }}</span
          >
          <Button variant="outline" class="min-h-11" @click="audio.cancel">Descartar</Button
          ><Button v-if="recording" variant="outline" class="min-h-11" @click="audio.stop">
            <Square :size="14" />Concluir
          </Button>
        </div>
        <form
          class="core-chat-composer p-1 transition-colors focus-within:ring-2 focus-within:ring-ring/25"
          :class="
            embedded
              ? 'rounded-xl border border-input bg-background shadow-sm focus-within:border-ring'
              : 'rounded-2xl bg-muted/35'
          "
          @submit.prevent="sendMessage"
        >
          <label :for="embedded ? 'core-message-widget' : 'core-message'" class="sr-only"
            >Mensagem para o Core IA</label
          >
          <Textarea
            :id="embedded ? 'core-message-widget' : 'core-message'"
            ref="composer"
            v-model="draft"
            :rows="embedded ? 2 : 1"
            maxlength="8000"
            aria-label="Mensagem para o Core IA"
            :disabled="blocked"
            placeholder="Descreva o que você precisa…"
            class="min-h-11 resize-none border-0 bg-transparent px-3 py-2 text-base leading-relaxed shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
            :class="embedded ? 'max-h-28 md:text-sm' : 'max-h-40'"
            @keydown="onKeydown"
          />
          <div class="flex flex-wrap items-center justify-between gap-2 px-1 pb-1">
            <div class="flex items-center gap-1">
              <AppTooltip text="Anexar imagem">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  class="h-11 w-11 shrink-0 text-muted-foreground hover:bg-accent hover:text-foreground"

                  aria-label="Anexar imagem"
                  :disabled="blocked"
                  @click="imageInput?.click()"
                >
                  <ImagePlus :size="19" />
                </Button>
              </AppTooltip>
              <AppTooltip text="Anexar áudio (até 8 MB)">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  class="h-11 w-11 shrink-0 text-muted-foreground hover:bg-accent hover:text-foreground"

                  aria-label="Anexar áudio"
                  :disabled="blocked"
                  @click="audioInput?.click()"
                >
                  <Paperclip :size="19" />
                </Button>
              </AppTooltip>
              <AppTooltip v-if="supported" text="Gravar mensagem de voz">
                <Button

                  type="button"
                  variant="ghost"
                  size="icon"
                  class="h-11 w-11 shrink-0 text-muted-foreground hover:bg-accent hover:text-foreground"

                  aria-label="Gravar mensagem de voz"
                  :disabled="blocked"
                  @click="startRecording"
                >
                  <Mic :size="19" />
                </Button>
              </AppTooltip>
              <span v-if="preparingImage || preparingAudio" class="text-xs text-muted-foreground">{{
                preparingAudio ? 'Preparando áudio…' : 'Preparando imagem…'
              }}</span>
            </div>
            <Button
              type="submit"
              class="h-11 min-w-11 text-white"
              :class="embedded ? 'rounded-lg' : 'w-11 rounded-full p-0'"
              aria-label="Enviar mensagem"
              :disabled="!canSend"
            >
              <SendHorizontal :size="18" aria-hidden="true" />
            </Button>
          </div>
        </form>
        <p class="text-center text-xs leading-relaxed text-muted-foreground">
          {{
            embedded
              ? 'Áudio, imagem ou texto. Você confirma cada cadastro.'
              : 'Você revisa e confirma cada cadastro.'
          }}
        </p>
        <input
          ref="imageInput"
          type="file"
          accept="image/*"
          class="hidden"
          aria-label="Selecionar imagem"
          @change="selectImage"
        />
        <input
          ref="audioInput"
          type="file"
          accept="audio/*"
          class="hidden"
          aria-label="Selecionar áudio"
          @change="selectAudio"
        />
      </div>
    </footer>
  </section>
</template>

<style scoped>
.core-chat-message {
  width: fit-content;
  max-width: 100%;
  padding: 0.75rem 1rem;
  border-radius: 1.125rem;
}
.core-chat-message--user {
  max-width: 85%;
  border-bottom-right-radius: 0.375rem;
  background: hsl(var(--primary));
  color: hsl(var(--primary-foreground));
}
.core-chat-message--assistant {
  max-width: calc(100% - 2rem);
  border-bottom-left-radius: 0.375rem;
  background: hsl(var(--muted) / 0.55);
  color: hsl(var(--foreground));
}
.core-chat-message--rich {
  width: 100%;
  max-width: 100%;
}
@media (max-width: 639px) {
  .core-chat-message {
    padding: 0.75rem 0.875rem;
  }
  .core-chat-message--user {
    max-width: 90%;
  }
  .core-chat-message--assistant {
    max-width: calc(100% - 0.75rem);
  }
  .core-chat-message--rich {
    max-width: 100%;
  }
}
.core-chat-page {
  min-height: 0;
}
.core-chat-page .core-chat-messages {
  scrollbar-gutter: stable both-edges;
  scrollbar-color: hsl(var(--muted-foreground) / 0.3) transparent;
}
.core-chat-page .core-chat-messages::-webkit-scrollbar-track {
  background: transparent;
}
.core-chat-page .core-chat-messages::-webkit-scrollbar-thumb {
  background: hsl(var(--muted-foreground) / 0.3);
  border-radius: 999px;
}
@media (max-height: 540px) {
  .core-chat-footer {
    padding-top: 0.375rem;
    padding-bottom: 0.375rem;
  }
  .core-chat-footer > div > p:last-of-type {
    display: none;
  }
  .core-chat-composer textarea {
    min-height: 2.75rem;
    height: 2.75rem;
  }
}

.message-content {
  overflow-wrap: anywhere;
}
.core-chat-message--user .message-content :deep(a) {
  color: inherit;
  text-decoration: underline;
}
.message-content :deep(:is(h1, h2, h3):first-child) {
  margin-top: 0;
}
.message-content :deep(pre) {
  max-width: 100%;
  overflow-x: auto;
}
.message-content :deep(.md-table-wrap) {
  max-width: 100%;
  overflow-x: auto;
  margin: 0.75rem 0;
  border: 1px solid hsl(var(--border));
  border-radius: 0.5rem;
}
.message-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.message-content :deep(th),
.message-content :deep(td) {
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid hsl(var(--border));
  white-space: nowrap;
}
.message-content :deep(th) {
  background: hsl(var(--muted));
}
.message-content :deep(li + br),
.message-content :deep(:is(h1, h2, h3, pre, blockquote, .md-table-wrap) + br),
.message-content :deep(.md-table-wrap + br + br) {
  display: none;
}
@media (prefers-reduced-motion: reduce) {
  .core-chat *,
  .core-chat *::before {
    animation: none !important;
    scroll-behavior: auto !important;
    transition: none !important;
  }
}
</style>
