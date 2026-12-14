import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import ChatPage from '@/pages/agente/ChatPage.vue'
import { GeminiRepository } from '@/repositories/gemini-repository'
import { formatCoreIaMessage } from '@/utils/coreIaMarkdown'
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'

const state = vi.hoisted(() => ({ id: 0 }))
const ui = reactive({
  usuarioLogged: { id: state.id, contaId: 1, nome: 'Maria Silva' },
  hasActiveModule: () => true,
})
vi.mock('@/stores/ui/uiStore', () => ({ useUiStore: () => ui }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn(), success: vi.fn() }) }))
vi.mock('@/repositories/gemini-repository', () => ({
  GeminiRepository: {
    chat: vi.fn(),
    decide: vi.fn(),
    lookup: vi.fn(),
    select: vi.fn(),
    task: vi.fn(),
  },
}))
vi.mock('@/components/ia/IaUsageIndicator.vue', () => ({
  default: { template: '<span />', methods: { refresh() {} } },
}))

let wrappers: ReturnType<typeof mount>[] = []
function chat(embedded = false) {
  const wrapper = mount(ChatPage, {
    props: { embedded },
    global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
  })
  wrappers.push(wrapper)
  return wrapper
}
const action = () => ({
  id: crypto.randomUUID(),
  title: 'Cadastrar cliente',
  fields: [{ label: 'Nome', value: 'Maria' }],
  expiresAt: new Date(Date.now() + 600000).toISOString(),
})
const response = (data: any) => ({
  status: 200,
  message: 'Sucesso',
  data: {
    reply: 'Revise os dados.',
    history: [{ role: 'user', parts: [{ text: 'Cadastrar Maria' }] }],
    ...data,
  },
})
beforeEach(() => {
  ui.usuarioLogged.id++
  vi.clearAllMocks()
  URL.createObjectURL = vi.fn(() => 'blob:test')
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => {
  wrappers.forEach((wrapper) => wrapper.unmount())
  wrappers = []
})

describe('Core IA — chat completo e flutuante', () => {
  for (const embedded of [false, true])
    it(`responder a categoria mostra a confirmação do lançamento no chat ${embedded ? 'flutuante' : 'completo'}`, async () => {
      const review = {
        ...action(),
        title: 'Registrar lançamento',
        fields: [
          { label: 'Descrição', value: 'Venda de SSD' },
          { label: 'Valor', value: 'R$ 300,00' },
          { label: 'Conta', value: 'Nubank' },
          { label: 'Categoria', value: 'Venda' },
        ],
      }
      const firstHistory = [
        { role: 'user', parts: [{ text: 'Lance uma entrada de 300 reais na Nubank' }] },
        { role: 'model', parts: [{ text: 'Para preparar a revisão, informe a categoria.' }] },
      ]
      vi.mocked(GeminiRepository.chat)
        .mockResolvedValueOnce(
          response({
            reply: firstHistory[1].parts[0].text,
            history: firstHistory,
            pendingActions: [],
          }),
        )
        .mockResolvedValueOnce(
          response({
            reply: 'Revise os dados abaixo. O cadastro será realizado ao confirmar.',
            pendingActions: [review],
          }),
        )
      vi.mocked(GeminiRepository.decide).mockResolvedValue(
        response({
          reply: 'Registrar lançamento: cadastro concluído com sucesso.',
          actionId: review.id,
        }),
      )
      const wrapper = chat(embedded)
      await wrapper.get('textarea').setValue(firstHistory[0].parts[0].text)
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      expect(wrapper.find('[data-action-id]').exists()).toBe(false)
      await wrapper.get('textarea').setValue('venda')
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      expect(GeminiRepository.chat).toHaveBeenLastCalledWith('venda', firstHistory, null, null)
      expect(GeminiRepository.decide).not.toHaveBeenCalled()
      expect(wrapper.text()).not.toContain('concluído com sucesso')
      const confirm = wrapper
        .findAll(`[data-action-id="${review.id}"] button`)
        .find((button) => button.text().includes('Confirmar'))!
      expect(confirm.exists()).toBe(true)
      expect(wrapper.text()).toContain('R$ 300,00')
      expect(wrapper.text()).toContain('Nubank')
      await confirm.trigger('click')
      await flushPromises()
      expect(GeminiRepository.decide).toHaveBeenCalledExactlyOnceWith(
        review.id,
        'confirm',
        expect.any(Array),
      )
      expect(wrapper.text()).toContain('concluído com sucesso')
      expect(wrapper.find('[data-action-id] button').exists()).toBe(false)
    })
  for (const embedded of [false, true])
    it(`revisa e confirma cadastro no modo ${embedded ? 'flutuante' : 'completo'}`, async () => {
      const review = action()
      vi.mocked(GeminiRepository.chat).mockResolvedValue(response({ pendingActions: [review] }))
      vi.mocked(GeminiRepository.decide).mockResolvedValue(
        response({ reply: 'Cliente cadastrado com sucesso.', actionId: review.id }),
      )
      const wrapper = chat(embedded)
      await wrapper.get('textarea').setValue('Cadastre Maria')
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      expect(GeminiRepository.chat).toHaveBeenCalledOnce()
      expect(GeminiRepository.decide).not.toHaveBeenCalled()
      expect(wrapper.text()).toContain('Maria')
      expect(wrapper.get('textarea').attributes('disabled')).toBeUndefined()
      await wrapper.get(`[data-action-id="${review.id}"] button`).trigger('click')
      await flushPromises()
      expect(GeminiRepository.decide).toHaveBeenCalledWith(review.id, 'confirm', expect.any(Array))
      expect(wrapper.text()).toContain('Cliente cadastrado com sucesso.')
      expect(wrapper.get('textarea').attributes('disabled')).toBeUndefined()
      expect(wrapper.find('[data-action-id] button').exists()).toBe(false)
    })
  it('corrigir cancela a revisão antes de editar e compartilhar entre as interfaces', async () => {
    const review = action()
    vi.mocked(GeminiRepository.chat).mockResolvedValue(response({ pendingActions: [review] }))
    vi.mocked(GeminiRepository.decide).mockResolvedValue(
      response({ reply: 'Operação cancelada.', actionId: review.id }),
    )
    const widget = chat(true)
    await widget.get('textarea').setValue('Cadastre Maria')
    await widget.get('form').trigger('submit')
    await flushPromises()
    const full = chat()
    expect(full.text()).toContain('Cadastre Maria')
    const correct = full
      .findAll('[data-action-id] button')
      .find((button) => button.text() === 'Corrigir')!
    await correct.trigger('click')
    await flushPromises()
    expect(GeminiRepository.decide).toHaveBeenCalledWith(review.id, 'cancel', expect.any(Array))
    expect((full.get('textarea').element as HTMLTextAreaElement).value).toBe('Cadastre Maria')
    expect((widget.get('textarea').element as HTMLTextAreaElement).value).toBe('Cadastre Maria')
  })
  it('envia arquivo de áudio, mostra transcrição e não envia imagem junto', async () => {
    vi.mocked(GeminiRepository.chat).mockResolvedValue(
      response({ reply: 'Como posso ajudar?', transcript: 'Qual foi o total de vendas?' }),
    )
    const wrapper = chat(true)
    const input = wrapper.get('input[aria-label="Selecionar áudio"]')
    const file = new File(['audio'], 'pedido.webm', { type: 'audio/webm' })
    Object.defineProperty(input.element, 'files', { configurable: true, value: [file] })
    await input.trigger('change')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()
    expect(wrapper.find('audio').exists()).toBe(true)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(GeminiRepository.chat).toHaveBeenCalledWith(
      '',
      [],
      null,
      expect.objectContaining({ mimeType: 'audio/webm', data: expect.any(String) }),
    )
    expect(wrapper.text()).toContain('Ver transcrição')
    expect(wrapper.text()).toContain('Qual foi o total de vendas?')
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test')
  })
  it('preserva o anexo de áudio ao desmontar o balão e abrir o chat completo', async () => {
    vi.mocked(GeminiRepository.chat).mockResolvedValue(response({ reply: 'Mensagem processada.' }))
    const widget = chat(true)
    const input = widget.get('input[aria-label="Selecionar áudio"]')
    Object.defineProperty(input.element, 'files', {
      configurable: true,
      value: [new File(['audio'], 'rascunho.webm', { type: 'audio/webm' })],
    })
    await input.trigger('change')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()
    widget.unmount()
    wrappers = wrappers.filter((item) => item !== widget)
    expect(URL.revokeObjectURL).not.toHaveBeenCalled()
    const full = chat()
    expect(full.find('audio').exists()).toBe(true)
    expect(full.text()).toContain('rascunho.webm')
    await full.get('form').trigger('submit')
    await flushPromises()
    expect(GeminiRepository.chat).toHaveBeenCalledWith(
      '',
      [],
      null,
      expect.objectContaining({ name: 'rascunho.webm' }),
    )
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test')
  })
  it.each(['', 'Correção: o nome exato é Maria Souza.'])(
    'corrigir áudio preserva fala e complemento "%s"',
    async (complement) => {
      const review = action()
      const transcript = 'Cadastre a cliente Maria da Silva'
      vi.mocked(GeminiRepository.chat).mockResolvedValue(
        response({ pendingActions: [review], transcript }),
      )
      vi.mocked(GeminiRepository.decide).mockResolvedValue(
        response({ reply: 'Operação cancelada.' }),
      )
      const wrapper = chat()
      const input = wrapper.get('input[aria-label="Selecionar áudio"]')
      Object.defineProperty(input.element, 'files', {
        configurable: true,
        value: [new File(['audio'], 'cliente.webm', { type: 'audio/webm' })],
      })
      await input.trigger('change')
      await new Promise((resolve) => setTimeout(resolve, 30))
      if (complement) await wrapper.get('textarea').setValue(complement)
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      expect(wrapper.get('details[open]').text()).toContain(transcript)
      await wrapper
        .findAll('[data-action-id] button')
        .find((button) => button.text() === 'Corrigir')!
        .trigger('click')
      await flushPromises()
      expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toBe(
        [transcript, complement].filter(Boolean).join('\n\n'),
      )
    },
  )
  it('preserva pedido após falha e tenta novamente sem duplicar a mensagem', async () => {
    vi.mocked(GeminiRepository.chat)
      .mockRejectedValueOnce(new Error('Sem conexão'))
      .mockResolvedValueOnce(response({ reply: 'Consulta concluída.' }))
    const wrapper = chat()
    await wrapper.get('textarea').setValue('Resumo das vendas')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('Sem conexão')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(GeminiRepository.chat).toHaveBeenCalledTimes(2)
    expect(wrapper.findAll('article[aria-label="Sua mensagem"]')).toHaveLength(1)
    expect(wrapper.text()).toContain('Consulta concluída.')
  })
  it('permite continuar quando a revisão expira', async () => {
    const review = action()
    vi.mocked(GeminiRepository.chat).mockResolvedValue(response({ pendingActions: [review] }))
    vi.mocked(GeminiRepository.decide).mockRejectedValue({
      response: { status: 410, data: { message: 'A revisão expirou.' } },
    })
    const wrapper = chat()
    await wrapper.get('textarea').setValue('Cadastre Maria')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    await wrapper.get('[data-action-id] button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('A revisão expirou.')
    expect(wrapper.get('textarea').attributes('disabled')).toBeUndefined()
  })
  it('não mistura mensagens quando a conta muda durante uma requisição', async () => {
    let resolve: (value: any) => void = () => {}
    vi.mocked(GeminiRepository.chat).mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const wrapper = chat()
    await wrapper.get('textarea').setValue('Dados da conta anterior')
    await wrapper.get('form').trigger('submit')
    ui.usuarioLogged.contaId = 2
    resolve(response({ reply: 'Segredo da conta anterior' }))
    await flushPromises()
    expect(wrapper.text()).not.toContain('Segredo da conta anterior')
    expect(wrapper.text()).not.toContain('Dados da conta anterior')
    ui.usuarioLogged.contaId = 1
  })
  for (const embedded of [false, true])
    it(`anexa e baixa PDF e permite mudar de assunto com revisão pendente (${embedded})`, async () => {
      const review = action()
      const binary = '%PDF-1.7\nfixture'
      const file = {
        id: crypto.randomUUID(),
        title: 'Pendências financeiras de novembro',
        name: 'financeiro-2026-11.pdf',
        mimeType: 'application/pdf' as const,
        size: binary.length,
        data: btoa(binary),
      }
      vi.mocked(GeminiRepository.chat)
        .mockResolvedValueOnce(response({ pendingActions: [review] }))
        .mockResolvedValueOnce(response({ reply: 'PDF gerado.', attachments: [file] }))
        .mockResolvedValueOnce(response({ reply: 'Agora as vendas.' }))
      const clicked = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
      const wrapper = chat(embedded)
      await wrapper.get('textarea').setValue('Cadastre Maria')
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      await wrapper.get('textarea').setValue('Pendências de novembro em PDF')
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      expect(GeminiRepository.decide).not.toHaveBeenCalled()
      const card = wrapper.get(`[data-report-file="${file.id}"]`)
      expect(card.text()).toContain(file.title)
      await card.get('button').trigger('click')
      expect(clicked).toHaveBeenCalledOnce()
      expect(URL.createObjectURL).toHaveBeenCalledWith(expect.any(Blob))
      const other = chat(!embedded)
      expect(other.find(`[data-report-file="${file.id}"]`).exists()).toBe(true)
      await wrapper.get('textarea').setValue('Agora as vendas')
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      expect(JSON.stringify(vi.mocked(GeminiRepository.chat).mock.calls.at(-1))).not.toContain(
        file.data,
      )
      expect(wrapper.find('[data-action-id] button').exists()).toBe(true)
      ui.usuarioLogged.contaId++
      await flushPromises()
      expect(other.find('[data-report-file]').exists()).toBe(false)
      expect(wrapper.find('[data-report-file]').exists()).toBe(false)
      clicked.mockRestore()
    })
  it('escapa conteúdo e não permite links executáveis', () => {
    const html = formatCoreIaMessage('<img src=x onerror=alert(1)> [clique](javascript:alert(1))')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('href="javascript:')
  })
})

describe('Core IA — seleção de cadastros na conversa', () => {
  const choice = () => ({
    id: crypto.randomUUID(),
    kind: 'produto' as const,
    title: 'Selecionar produto',
    query: 'ssd',
    expiresAt: new Date(Date.now() + 600000).toISOString(),
    fields: [
      {
        name: 'quantidade' as const,
        label: 'Quantidade de entrada',
        type: 'number' as const,
        required: true,
        value: 10,
      },
    ],
  })
  it('mostra SelectAjax, mantém a quantidade e só prepara revisão após escolher e continuar', async () => {
    const selectedChoice = choice(),
      review = { ...action(), title: 'Repor estoque' }
    vi.mocked(GeminiRepository.chat).mockResolvedValue(
      response({ reply: 'Escolha o produto.', selections: [selectedChoice] }),
    )
    vi.mocked(GeminiRepository.lookup).mockResolvedValue({
      results: [{ id: 31, label: 'SSD de 240 GB · Estoque: 0' }],
      hasMore: false,
    })
    vi.mocked(GeminiRepository.select).mockResolvedValue(
      response({ pendingActions: [review], selectionId: selectedChoice.id }),
    )
    const full = chat()
    await full.get('textarea').setValue('Quero repor 10 unidades de ssd')
    await full.get('form').trigger('submit')
    await flushPromises()
    const selector = full.getComponent(Select2Ajax)
    expect(selector.props('initialSearch')).toBe('ssd')
    expect(
      (full.get(`input[id="${selectedChoice.id}-quantidade"]`).element as HTMLInputElement).value,
    ).toBe('10')
    expect(GeminiRepository.select).not.toHaveBeenCalled()
    selector.vm.$emit('update:modelValue', 31)
    await flushPromises()
    await full
      .findAll('button')
      .find((b) => b.text().includes('Preparar revisão'))!
      .trigger('click')
    await flushPromises()
    expect(GeminiRepository.select).toHaveBeenCalledWith(selectedChoice.id, 'select', 31, {
      quantidade: 10,
    })
    expect(GeminiRepository.decide).not.toHaveBeenCalled()
    expect(full.get(`[data-action-id="${review.id}"]`).text()).toContain('Repor estoque')
    expect(chat(true).text()).toContain('Seleção encerrada')
  })
  it('digitar outro termo continua a seleção ativa e falha na escolha permite tentar novamente', async () => {
    const selectedChoice = choice()
    vi.mocked(GeminiRepository.chat)
      .mockResolvedValueOnce(response({ selections: [selectedChoice] }))
      .mockResolvedValueOnce(response({ selections: [choice()] }))
    vi.mocked(GeminiRepository.lookup).mockResolvedValue({
      results: [{ id: 31, label: 'SSD 240 GB' }],
      hasMore: false,
    })
    const wrapper = chat()
    await wrapper.get('textarea').setValue('Repor estoque')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    await wrapper.get('textarea').setValue('ssd')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(GeminiRepository.chat).toHaveBeenLastCalledWith(
      'ssd',
      expect.any(Array),
      null,
      null,
      selectedChoice.id,
    )
    const selector = wrapper.getComponent(Select2Ajax)
    selector.vm.$emit('update:modelValue', 31)
    await flushPromises()
    vi.mocked(GeminiRepository.select)
      .mockRejectedValueOnce(new Error('Sem conexão'))
      .mockResolvedValueOnce(
        response({ reply: 'Seleção cancelada.', selectionId: selectedChoice.id }),
      )
    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Preparar revisão'))!
      .trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('Sem conexão')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(GeminiRepository.select).toHaveBeenCalledTimes(2)
    expect(vi.mocked(GeminiRepository.select).mock.calls[0]).toEqual(
      vi.mocked(GeminiRepository.select).mock.calls[1],
    )
    expect(GeminiRepository.decide).not.toHaveBeenCalled()
  })
  it('quantidade inválida não envia a seleção nem permite gravar uma operação', async () => {
    const selectedChoice = choice()
    vi.mocked(GeminiRepository.chat).mockResolvedValue(response({ selections: [selectedChoice] }))
    vi.mocked(GeminiRepository.lookup).mockResolvedValue({
      results: [{ id: 31, label: 'SSD 240 GB' }],
      hasMore: false,
    })
    const wrapper = chat()
    await wrapper.get('textarea').setValue('Repor estoque')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    wrapper.getComponent(Select2Ajax).vm.$emit('update:modelValue', 31)
    await flushPromises()
    await wrapper.get(`input[id="${selectedChoice.id}-quantidade"]`).setValue('-1')
    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Preparar revisão'))!
      .trigger('click')
    await flushPromises()
    expect(GeminiRepository.select).not.toHaveBeenCalled()
    expect(GeminiRepository.decide).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('quantidade')
  })
})

describe('Core IA — tarefas por domínio e retomada', () => {
  for (const embedded of [false, true])
    it(`preserva seleção e campos ao mudar de assunto no chat ${embedded ? 'flutuante' : 'completo'}`, async () => {
      const conversationId = crypto.randomUUID(),
        choiceId = crypto.randomUUID(),
        taskId = crypto.randomUUID()
      const task = {
        id: taskId,
        domain: 'produtos',
        agent: 'Produtos e estoque',
        title: 'Repor estoque',
        status: 'selection',
        active: true,
        choiceId,
      }
      const selectedChoice = {
        id: choiceId,
        kind: 'produto',
        title: 'Selecionar produto',
        query: 'ssd',
        expiresAt: new Date(Date.now() + 600000).toISOString(),
        fields: [
          { name: 'quantidade', label: 'Quantidade', type: 'number', required: true, value: 10 },
          { name: 'valor', label: 'Custo', type: 'number', required: false },
          { name: 'nota', label: 'Nota', type: 'text', required: false },
        ],
      }
      vi.mocked(GeminiRepository.lookup).mockResolvedValue({
        results: [{ id: 31, label: 'SSD 240 GB' }],
        hasMore: false,
      })
      vi.mocked(GeminiRepository.chat)
        .mockResolvedValueOnce(
          response({
            conversationId,
            tasks: [task],
            selections: [structuredClone(selectedChoice)],
          }),
        )
        .mockResolvedValueOnce(
          response({
            reply: 'Nenhuma conta vence hoje.',
            conversationId,
            tasks: [{ ...task, active: false }],
            selections: [],
          }),
        )
      vi.mocked(GeminiRepository.task).mockResolvedValue(
        response({
          reply: 'Tarefa retomada.',
          conversationId,
          tasks: [task],
          selections: [structuredClone(selectedChoice)],
        }),
      )
      const review = { ...action(), title: 'Repor estoque' }
      vi.mocked(GeminiRepository.select).mockResolvedValue(
        response({
          conversationId,
          tasks: [{ ...task, status: 'review', reviewId: review.id, choiceId: undefined }],
          pendingActions: [review],
        }),
      )
      vi.mocked(GeminiRepository.decide).mockResolvedValue(
        response({ conversationId, tasks: [], reply: 'Reposição concluída.', actionId: review.id }),
      )
      const wrapper = chat(embedded)
      await wrapper.get('textarea').setValue('Reponha 10 unidades de SSD')
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      wrapper.getComponent(Select2Ajax).vm.$emit('update:modelValue', 31)
      await wrapper.get(`input[id="${choiceId}-quantidade"]`).setValue('7,5')
      await wrapper.get(`input[id="${choiceId}-valor"]`).setValue('150,00')
      await wrapper.get(`input[id="${choiceId}-nota"]`).setValue('NF-123')
      await wrapper.get('textarea').setValue('Quais contas vencem hoje?')
      await wrapper.get('form').trigger('submit')
      await flushPromises()
      expect(GeminiRepository.chat).toHaveBeenLastCalledWith(
        'Quais contas vencem hoje?',
        expect.any(Array),
        null,
        null,
        choiceId,
        conversationId,
      )
      expect(wrapper.getComponent(Select2Ajax).props('disabled')).toBe(true)
      expect(wrapper.get('[aria-label="Tarefas da conversa"]').text()).toContain('Pausada')
      await wrapper.get('button[aria-label="Retomar Repor estoque"]').trigger('click')
      await flushPromises()
      expect(GeminiRepository.task).toHaveBeenCalledExactlyOnceWith(
        conversationId,
        taskId,
        'resume',
      )
      expect(wrapper.findAll(`[data-choice-id="${choiceId}"]`)).toHaveLength(1)
      expect(
        (wrapper.get(`input[id="${choiceId}-quantidade"]`).element as HTMLInputElement).value,
      ).toBe('7,5')
      await wrapper
        .findAll('button')
        .find((b) => b.text().includes('Preparar revisão'))!
        .trigger('click')
      await flushPromises()
      expect(GeminiRepository.select).toHaveBeenCalledExactlyOnceWith(
        choiceId,
        'select',
        31,
        { quantidade: 7.5, valor: 150, nota: 'NF-123' },
        conversationId,
      )
      expect(GeminiRepository.decide).not.toHaveBeenCalled()
      await wrapper
        .findAll(`[data-action-id="${review.id}"] button`)
        .find((b) => b.text().includes('Confirmar'))!
        .trigger('click')
      await flushPromises()
      expect(GeminiRepository.decide).toHaveBeenCalledExactlyOnceWith(
        review.id,
        'confirm',
        expect.any(Array),
        conversationId,
      )
      expect(wrapper.find('[aria-label="Tarefas da conversa"]').exists()).toBe(false)
    })
})
