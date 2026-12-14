import http from '@/utils/axios'

export type GeminiChatImage = { data: string; mimeType: string; name?: string }
export type CoreIaAttachment = GeminiChatImage
export type CoreIaAction = {
  id: string
  title: string
  fields: { label: string; value: string }[]
  expiresAt: string
  state?: 'pending' | 'done'
}
export type CoreIaSource = { id: string; title: string; routes: string[] }
export type CoreIaChoiceValues = { quantidade?: number; valor?: number; nota?: string }
export type CoreIaChoice = {
  id: string
  kind: 'produto' | 'cliente' | 'servico' | 'conta'
  title: string
  query: string
  expiresAt: string
  fields: {
    name: 'quantidade' | 'valor' | 'nota'
    label: string
    type: 'number' | 'text'
    required: boolean
    value?: string | number
  }[]
  state?: 'pending' | 'paused' | 'done'
  draft?: {
    recordId: string | number | null
    label: string
    values: Record<string, string | number>
  }
}
export type CoreIaTask = {
  id: string
  domain: string
  title: string
  agent: string
  status: 'collecting' | 'selection' | 'review'
  active: boolean
  summary?: string
  choiceId?: string
  reviewId?: string
}
export type CoreIaReportFile = {
  id: string
  name: string
  title: string
  mimeType: 'application/pdf'
  size: number
  data?: string
}
export type CoreIaReply = {
  reply: string
  history: any[]
  transcript?: string
  pendingActions?: CoreIaAction[]
  actionId?: string
  sources?: CoreIaSource[]
  attachments?: CoreIaReportFile[]
  selections?: CoreIaChoice[]
  selectionId?: string
  conversationId?: string
  tasks?: CoreIaTask[]
  agent?: string
}
function attachmentPayload(value?: CoreIaAttachment | null) {
  return value ? { data: value.data, mimeType: value.mimeType, name: value.name } : undefined
}
export class GeminiRepository {
  static async chat(
    message: string,
    history: any[] = [],
    image?: GeminiChatImage | null,
    audio?: CoreIaAttachment | null,
    choiceContextId?: string,
    conversationId?: string,
  ) {
    const response = await http.post(
      '/gemini/chat',
      {
        prompt: message,
        history,
        image: attachmentPayload(image),
        audio: attachmentPayload(audio),
        ...(choiceContextId ? { choiceContextId } : {}),
        ...(conversationId ? { conversationId } : {}),
      },
      { timeout: 180_000 },
    )
    return response.data as { status: number; message: string; data: CoreIaReply }
  }
  static async decide(
    id: string,
    decision: 'confirm' | 'cancel',
    history: any[] = [],
    conversationId?: string,
  ) {
    const response = await http.post(
      '/gemini/chat',
      { confirmation: { id, decision }, history, ...(conversationId ? { conversationId } : {}) },
      { timeout: 90_000 },
    )
    return response.data as { status: number; message: string; data: CoreIaReply }
  }
  static async lookup(
    choiceId: string,
    query: { search: string; page: number; id?: string | number },
  ) {
    const response = await http.post('/gemini/chat', {
      lookup: { choiceId, ...query, ...(query.id != null ? { id: Number(query.id) } : {}) },
    })
    return response.data.data as { results: { id: number; label: string }[]; hasMore: boolean }
  }
  static async select(
    choiceId: string,
    decision: 'select' | 'cancel',
    recordId?: number,
    values?: CoreIaChoiceValues,
    conversationId?: string,
  ) {
    const response = await http.post(
      '/gemini/chat',
      {
        selection: { choiceId, decision, recordId, values },
        ...(conversationId ? { conversationId } : {}),
      },
      { timeout: 180000 },
    )
    return response.data as { status: number; message: string; data: CoreIaReply }
  }
  static async task(conversationId: string, id: string, decision: 'resume' | 'cancel') {
    const response = await http.post(
      '/gemini/chat',
      { conversationId, task: { id, decision } },
      { timeout: 180000 },
    )
    return response.data as { status: number; message: string; data: CoreIaReply }
  }
}
