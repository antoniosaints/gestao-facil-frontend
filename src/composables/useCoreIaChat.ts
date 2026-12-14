import { ref, watch } from 'vue'
import type { SelectedCoreAudio } from './useCoreIaAudio'
import { useUiStore } from '@/stores/ui/uiStore'
import {
  GeminiRepository,
  type CoreIaAttachment,
  type CoreIaAction,
  type CoreIaSource,
  type CoreIaReportFile,
  type CoreIaChoice,
  type CoreIaChoiceValues,
  type GeminiChatImage,
  type CoreIaTask,
  type CoreIaReply,
} from '@/repositories/gemini-repository'

export type CoreIaMessage = {
  id: string
  text: string
  isUser: boolean
  imagePreview?: string
  transcript?: string
  audioName?: string
  actions?: CoreIaAction[]
  sources?: CoreIaSource[]
  files?: CoreIaReportFile[]
  selections?: CoreIaChoice[]
}
const messages = ref<CoreIaMessage[]>([])
const history = ref<any[]>([])
const conversationId = ref<string>()
const tasks = ref<CoreIaTask[]>([])
const busy = ref(false)
const phase = ref('')
const error = ref('')
const draft = ref('')
const selectedImage = ref<(GeminiChatImage & { dataUrl: string }) | null>(null)
const selectedAudio = ref<SelectedCoreAudio | null>(null)
let scope = ''
let epoch = 0
let retry: {
  text: string
  image?: CoreIaAttachment | null
  audio?: CoreIaAttachment | null
  preview?: string
  messageId: string
} | null = null
let retryDecision: { id: string; decision: 'confirm' | 'cancel' } | null = null
let retrySelection: {
  id: string
  decision: 'select' | 'cancel'
  recordId?: number
  values?: CoreIaChoiceValues
} | null = null
let retryTask: { id: string; decision: 'resume' | 'cancel' } | null = null
function reportFiles(value: unknown): CoreIaReportFile[] {
  if (!Array.isArray(value)) return []
  return value
    .slice(0, 3)
    .filter(
      (f) =>
        f &&
        f.mimeType === 'application/pdf' &&
        typeof f.id === 'string' &&
        typeof f.name === 'string' &&
        /^[a-z0-9._-]+\.pdf$/i.test(f.name) &&
        typeof f.title === 'string' &&
        typeof f.data === 'string' &&
        f.data.startsWith('JVBERi0') &&
        Number.isInteger(f.size) &&
        f.size > 0 &&
        f.size <= 2 * 1024 * 1024 &&
        f.data.length <= 2800000,
    )
}
function trimReportMemory() {
  const files = messages.value.flatMap((m) => m.files ?? [])
  let total = files.reduce((sum, f) => sum + (f.data ? f.size : 0), 0)
  for (const file of files) {
    if (total <= 8 * 1024 * 1024) break
    if (file.data) {
      file.data = undefined
      total -= file.size
    }
  }
}
function add(text: string, isUser = false, extra: Partial<CoreIaMessage> = {}) {
  const message = { id: crypto.randomUUID(), text, isUser, ...extra }
  messages.value.push(message)
  return message
}
function acceptReply(data: CoreIaReply) {
  if (data.conversationId) conversationId.value = data.conversationId
  if (data.tasks) tasks.value = data.tasks
  history.value = data.history || history.value
  const choices = messages.value.flatMap((m) => m.selections ?? [])
  const activeIds = new Set(data.selections?.map((c) => c.id) ?? [])
  choices.forEach((c) => {
    if (c.state !== 'done')
      c.state = activeIds.has(c.id)
        ? 'pending'
        : data.tasks?.some((t) => t.choiceId === c.id)
          ? 'paused'
          : 'done'
  })
  if (data.tasks)
    messages.value
      .flatMap((m) => m.actions ?? [])
      .forEach((a) => {
        if (!data.tasks!.some((t) => t.reviewId === a.id)) a.state = 'done'
      })
  const selections = data.selections?.map((c) => {
    const previous = choices.find((old) => old.id === c.id)
    if (!previous) return c
    previous.state = 'pending'
    return previous
  })
  const actions = data.pendingActions?.map(
    (a) => messages.value.flatMap((m) => m.actions ?? []).find((old) => old.id === a.id) ?? a,
  )
  messages.value.forEach((m) => {
    if (selections?.length) m.selections = m.selections?.filter((c) => !activeIds.has(c.id))
    if (actions?.length)
      m.actions = m.actions?.filter((a) => !actions.some((current) => current.id === a.id))
  })
  add(data.reply, false, {
    actions,
    selections,
    sources: data.sources,
    files: reportFiles(data.attachments),
  })
  trimReportMemory()
}
export function useCoreIaChat() {
  const ui = useUiStore()
  function clear() {
    epoch++
    messages.value = []
    history.value = []
    conversationId.value = undefined
    tasks.value = []
    busy.value = false
    error.value = ''
    draft.value = ''
    selectedImage.value = null
    if (selectedAudio.value) URL.revokeObjectURL(selectedAudio.value.url)
    selectedAudio.value = null
    retry = null
    retryDecision = null
    retrySelection = null
    retryTask = null
  }
  watch(
    () => `${ui.usuarioLogged?.contaId || ''}:${ui.usuarioLogged?.id || ''}`,
    (value) => {
      if (value !== scope) {
        scope = value
        clear()
      }
    },
    { immediate: true, flush: 'sync' },
  )
  async function send(
    text: string,
    image?: CoreIaAttachment | null,
    audio?: CoreIaAttachment | null,
    preview?: string,
    retrying = false,
  ) {
    if (busy.value || (!text.trim() && !image && !audio)) return false
    const requestEpoch = epoch
    const message =
      retrying && retry
        ? messages.value.find((item) => item.id === retry!.messageId)!
        : add(text || (audio ? 'Mensagem de voz' : 'Analisar imagem'), true, {
            imagePreview: preview,
            audioName: audio?.name,
          })
    retry = { text, image, audio, preview, messageId: message.id }
    retryDecision = null
    retrySelection = null
    retryTask = null
    error.value = ''
    busy.value = true
    phase.value = audio
      ? 'Transcrevendo áudio e preparando resposta…'
      : 'Consultando o sistema e preparando resposta…'
    try {
      const activeChoice = messages.value
        .flatMap((m) => m.selections ?? [])
        .find((c) => c.state !== 'done' && c.state !== 'paused')
      const response = conversationId.value
        ? await GeminiRepository.chat(
            text,
            history.value,
            image,
            audio,
            activeChoice?.id,
            conversationId.value,
          )
        : activeChoice
          ? await GeminiRepository.chat(text, history.value, image, audio, activeChoice.id)
          : await GeminiRepository.chat(text, history.value, image, audio)
      if (requestEpoch !== epoch) return false
      if (response.status !== 200 || !response.data?.reply)
        throw new Error(response.message || 'Não foi possível processar a mensagem.')
      const data = response.data
      message.transcript = data.transcript
      acceptReply(data)
      retry = null
      return true
    } catch (err: any) {
      if (requestEpoch === epoch)
        error.value =
          err?.response?.data?.message ||
          err?.message ||
          'Falha na conexão. Sua mensagem foi preservada.'
      return false
    } finally {
      if (requestEpoch === epoch) busy.value = false
    }
  }
  async function selectChoice(
    choice: CoreIaChoice,
    decision: 'select' | 'cancel',
    recordId?: number,
    values?: CoreIaChoiceValues,
  ) {
    if (busy.value || choice.state === 'done' || choice.state === 'paused') return
    const requestEpoch = epoch
    busy.value = true
    error.value = ''
    phase.value =
      decision === 'cancel' ? 'Cancelando a seleção…' : 'Conferindo o cadastro selecionado…'
    retrySelection = { id: choice.id, decision, recordId, values }
    retry = null
    retryDecision = null
    retryTask = null
    try {
      const response = conversationId.value
        ? await GeminiRepository.select(choice.id, decision, recordId, values, conversationId.value)
        : await GeminiRepository.select(choice.id, decision, recordId, values)
      if (requestEpoch !== epoch) return
      if (response.status !== 200 || !response.data?.reply)
        throw new Error(response.message || 'Não foi possível usar esta seleção.')
      choice.state = 'done'
      retrySelection = null
      acceptReply(response.data)
    } catch (err: any) {
      if (requestEpoch === epoch) {
        if (err?.response?.status === 410) {
          choice.state = 'done'
          retrySelection = null
        }
        error.value =
          err?.response?.data?.message ||
          err?.message ||
          'Não foi possível concluir a seleção. Tente novamente.'
      }
    } finally {
      if (requestEpoch === epoch) busy.value = false
    }
  }
  async function decide(action: CoreIaAction, decision: 'confirm' | 'cancel') {
    if (busy.value || action.state === 'done') return
    const requestEpoch = epoch
    busy.value = true
    error.value = ''
    phase.value =
      decision === 'confirm' ? 'Registrando a operação revisada…' : 'Cancelando a operação…'
    retryDecision = { id: action.id, decision }
    retrySelection = null
    retryTask = null
    retry = null
    try {
      const response = conversationId.value
        ? await GeminiRepository.decide(action.id, decision, history.value, conversationId.value)
        : await GeminiRepository.decide(action.id, decision, history.value)
      if (requestEpoch !== epoch) return
      if (response.status !== 200 || !response.data?.reply)
        throw new Error(response.message || 'Não foi possível processar a confirmação.')
      action.state = 'done'
      acceptReply(response.data)
      retryDecision = null
    } catch (err: any) {
      if (requestEpoch === epoch) {
        if (err?.response?.status === 410) {
          action.state = 'done'
          retryDecision = null
          add(err.response.data.message || 'A revisão expirou. Envie o pedido novamente.')
        } else
          error.value =
            err?.response?.data?.message ||
            'Não foi possível obter a confirmação. Tente novamente: a mesma operação não será executada duas vezes.'
      }
    } finally {
      if (requestEpoch === epoch) busy.value = false
    }
  }
  async function retryLast() {
    if (retryTask) {
      await taskDecision(retryTask.id, retryTask.decision)
    } else if (retrySelection) {
      const selection = messages.value
        .flatMap((message) => message.selections ?? [])
        .find((choice) => choice.id === retrySelection!.id)
      if (selection)
        await selectChoice(
          selection,
          retrySelection.decision,
          retrySelection.recordId,
          retrySelection.values,
        )
    } else if (retryDecision) {
      const action = messages.value
        .flatMap((message) => message.actions || [])
        .find((action) => action.id === retryDecision!.id)
      if (action) await decide(action, retryDecision.decision)
    } else if (retry) await send(retry.text, retry.image, retry.audio, retry.preview, true)
  }
  async function taskDecision(id: string, decision: 'resume' | 'cancel') {
    if (busy.value || !conversationId.value) return
    const requestEpoch = epoch
    busy.value = true
    error.value = ''
    phase.value = decision === 'resume' ? 'Retomando a tarefa…' : 'Cancelando a tarefa…'
    retryTask = { id, decision }
    retry = null
    retrySelection = null
    retryDecision = null
    try {
      const response = await GeminiRepository.task(conversationId.value, id, decision)
      if (requestEpoch !== epoch) return
      if (response.status !== 200 || !response.data?.reply)
        throw new Error(response.message || 'Não foi possível atualizar a tarefa.')
      acceptReply(response.data)
      retryTask = null
    } catch (err: any) {
      if (requestEpoch === epoch)
        error.value =
          err?.response?.data?.message || err?.message || 'Não foi possível atualizar a tarefa.'
    } finally {
      if (requestEpoch === epoch) busy.value = false
    }
  }
  function revisionDraft(action: CoreIaAction) {
    const index = messages.value.findIndex((message) =>
      message.actions?.some((item) => item.id === action.id),
    )
    const source = messages.value
      .slice(0, index)
      .reverse()
      .find((message) => message.isUser)
    const originalText =
      source?.text && !source.imagePreview && source.text !== 'Mensagem de voz' ? source.text : ''
    return (
      [source?.transcript, originalText].filter(Boolean).join('\n\n') ||
      `${action.title}:\n${action.fields.map((field) => `${field.label}: ${field.value}`).join('\n')}`
    )
  }
  return {
    messages,
    history,
    busy,
    phase,
    error,
    draft,
    selectedImage,
    selectedAudio,
    send,
    decide,
    selectChoice,
    retryLast,
    clear,
    revisionDraft,
    tasks,
    taskDecision,
  }
}
