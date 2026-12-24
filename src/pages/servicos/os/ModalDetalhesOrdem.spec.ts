import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { nextTick, reactive } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Modal from './ModalDetalhesOrdem.vue'
import { OrdensServicoRepository } from '@/repositories/os-repository'

const ordem = {
  id: 42,
  Uid: 'OS_42',
  status: 'APROVADA',
  data: '2026-05-25T08:08:00',
  garantia: 10,
  desconto: 20,
  descricao: 'Troca de disco',
  descricaoCliente: 'Preservar arquivos',
  Cliente: { id: 12, nome: 'Cliente Exemplo', telefone: '99999-5555', email: 'teste@example.org' },
  Operador: { nome: 'Ana Souza' },
  ItensOrdensServico: [
    { id: 1, tipo: 'SERVICO', itemName: 'Instalação', valor: 100, quantidade: 1 },
    { id: 2, tipo: 'PRODUTO', itemName: 'SSD', valor: 150, quantidade: 2 },
  ],
  ComboSaidas: [
    {
      id: 1,
      nomeSnapshot: 'Kit',
      quantidade: 1,
      subtotal: 100,
      componentes: [{ id: 2, quantidadePorCombo: 2, nomeSnapshot: 'Cabo' }],
    },
  ],
  MensagensInteracoesOrdemServico: [
    {
      id: 1,
      tipo: 'ABERTURA',
      mensagem: 'Recebido',
      Autor: { nome: 'Ana Souza' },
      data: '2026-05-25T08:09:00',
    },
    { id: 2, tipo: 'MENSAGEM', mensagem: 'Em análise' },
    { id: 3, tipo: 'ENCERRAMENTO', mensagem: 'Retirado' },
  ],
  CobrancasFinanceiras: [
    { id: 9, valor: 20, status: 'PAGO', pixCopiaCola: 'abc', gateway: 'Banco' },
    {
      id: 10,
      valor: 360,
      status: 'PENDENTE',
      pixCopiaCola: 'def',
      gateway: 'Banco',
      externalLink: 'https://example.org/pix',
    },
  ],
}
const store = reactive({
  ordemDetalhe: structuredClone(ordem),
  openModalDetalheOs: true,
  loadingDetalhe: false,
  openModalFaturar: false,
  idMutation: 0,
  openUpdate: vi.fn(),
  reloadDetalhes: vi.fn(),
  updateTable: vi.fn(),
})
const ui = reactive({ canCreateCharge: true })
const charge = reactive({ filters: { update: 0 }, openSave: vi.fn() })
const confirm = vi.fn()
vi.mock('@/stores/servicos/useOrdensServicos', () => ({ useOrdemServicoStore: () => store }))
vi.mock('@/stores/lancamentos/useCobrancas', () => ({ useCobrancasFinanceirasStore: () => charge }))
vi.mock('@/stores/ui/uiStore', () => ({ useUiStore: () => ui }))
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm }) }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))
vi.mock('@/repositories/os-repository', () => ({
  OrdensServicoRepository: { addMensagem: vi.fn(), estornar: vi.fn() },
}))
vi.mock('./ExportOsPdfDialog.vue', () => ({
  default: {
    props: ['open', 'id', 'uid', 'cobrancaId'],
    template: '<div v-if="open">PDF {{ id }} {{ uid }} PIX {{ cobrancaId }}</div>',
  },
}))
const slot = { template: '<div><slot/></div>' }
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.clearAllMocks()
  Object.assign(store, {
    ordemDetalhe: structuredClone(ordem),
    openModalDetalheOs: true,
    loadingDetalhe: false,
    openModalFaturar: false,
    idMutation: 0,
  })
  ui.canCreateCharge = true
})
async function setup() {
  const w = mount(Modal, {
    attachTo: document.body,
    global: {
      stubs: {
        ModalView: {
          template:
            '<div><slot name="title"/><slot name="description"/><slot/><slot name="footer"/></div>',
        },
        EntityLink: {
          props: ['recordId', 'clientTab', 'label'],
          template: '<a :href="clientTab+recordId">{{label}}</a>',
        },
        DropdownMenu: slot,
        DropdownMenuTrigger: slot,
        DropdownMenuContent: slot,
        DropdownMenuSeparator: true,
        DropdownMenuItem: { template: '<button><slot/></button>' },
      },
    },
  })
  await flushPromises()
  const tab = async (label: string) => {
    const t = w.findAll('[role="tab"]').find((el) => el.text().startsWith(label))!
    await t.trigger('mousedown', { button: 0 })
    await flushPromises()
    expect(t.attributes('aria-selected')).toBe('true')
  }
  const click = async (label: string) => {
    const b = w.findAll('button').find((el) => el.text().trim() === label)!
    await b.trigger('click')
    await flushPromises()
  }
  const check = (...values: string[]) => {
    for (const value of values) expect(w.text().replace(/\s+/g, ' ')).toContain(value)
  }
  return { w, tab, click, check }
}
describe('Detalhes da OS', () => {
  it('mantém identificação, contato, garantia, observações, desconto e quantidades', async () => {
    const { w, check, tab } = await setup()
    check(
      'OS_42',
      'Aprovada',
      '25/05/2026 às 08:08',
      '04/06/2026',
      'Cliente Exemplo',
      '99999-5555',
      'teste@example.org',
      'Ana Souza',
      'Troca de disco',
      'Preservar arquivos',
      'R$ 380,00',
      'R$ 20,00 de desconto',
      '1 serviço · 2 produtos',
    )
    expect(w.get('a').attributes('href')).toBe('ordens12')
    await tab('Itens')
    check(
      '2 linhas · 3 unidades',
      'Instalação',
      'SSD',
      '2 x R$ 150,00',
      'R$ 300,00',
      'R$ 100,00',
      '1x Kit',
      '2x Cabo',
      'Total em serviços',
      'Total em produtos',
    )
  })
  it('mantém cobranças, link externo, total líquido e a preferência do PDF pelo PIX pendente', async () => {
    const { w, check, tab, click } = await setup()
    await tab('Financeiro')
    check(
      'Subtotal dos itens',
      'R$ 400,00',
      'R$ 20,00',
      'R$ 380,00',
      'Banco • PAGO',
      'Banco • PENDENTE',
      'R$ 360,00',
    )
    expect(w.get('a').attributes('href')).toBe('https://example.org/pix')
    await click('Nova cobrança')
    await click('Gerar cobrança')
    expect(charge.openSave).toHaveBeenCalledTimes(2)
    expect(charge.openSave).toHaveBeenCalledWith({ id: 42, tipo: 'os', valor: 380 })
    await click('Exportar PDF')
    check('PDF 42 OS_42 PIX 10')
    await click('Atualizar dados')
    charge.filters.update++
    await nextTick()
    expect(store.reloadDetalhes).toHaveBeenCalledTimes(2)
  })
  it('respeita a permissão de cobrança e representa os estados vazios', async () => {
    ui.canCreateCharge = false
    Object.assign(store.ordemDetalhe, {
      CobrancasFinanceiras: [],
      ItensOrdensServico: [],
      ComboSaidas: [],
      desconto: 0,
      Cliente: null,
      garantia: null,
      MensagensInteracoesOrdemServico: [],
    })
    const { w, tab, check } = await setup()
    check('Sem telefone', 'Sem e-mail', 'Não informada', 'Sem desconto aplicado')
    await tab('Itens')
    check('não possui produtos', 'não possui serviços')
    await tab('Mensagens')
    check('Nenhuma mensagem registrada')
    await tab('Financeiro')
    check('Nenhuma cobrança vinculada')
    expect(w.text()).not.toMatch(/Nova cobrança|Gerar cobrança/)
  })
  it('mantém histórico, rascunho entre abas, envio por botão e atalhos e limpeza na troca de OS', async () => {
    const { w, tab, click, check } = await setup()
    await tab('Mensagens')
    check(
      'Abertura',
      'Recebido',
      'Ana Souza',
      '08:09',
      'Em análise',
      'Encerramento',
      'Retirado',
      'Sistema',
    )
    await w.get('textarea').setValue('  Atualização  ')
    await tab('Geral')
    await tab('Mensagens')
    await click('Enviar mensagem')
    expect(OrdensServicoRepository.addMensagem).toHaveBeenCalledWith(42, 'Atualização')
    for (const key of ['ctrlKey', 'metaKey']) {
      await w.get('textarea').setValue('Registro')
      await w.get('textarea').trigger('keydown', { key: 'Enter', [key]: true })
      await flushPromises()
    }
    expect(OrdensServicoRepository.addMensagem).toHaveBeenCalledTimes(3)
    await click('Atualizar')
    expect(store.reloadDetalhes).toHaveBeenCalledTimes(4)
    await w.get('textarea').setValue('Rascunho')
    store.ordemDetalhe.id = 45
    await flushPromises()
    expect(w.get('[aria-selected="true"]').text()).toBe('Geral')
    await tab('Mensagens')
    expect(w.get('textarea').element.value).toBe('')
  })
  it('encaminha a OS correta para faturamento e edição', async () => {
    const { click, w } = await setup()
    expect(w.text()).not.toContain('Estornar')
    await click('Faturar OS')
    expect(store.idMutation).toBe(42)
    expect(store.openModalFaturar).toBe(true)
    await click('Editar')
    expect(store.openModalDetalheOs).toBe(false)
    expect(store.openUpdate).toHaveBeenCalledWith(42)
  })
  it('exige confirmação antes de estornar a ordem faturada', async () => {
    store.ordemDetalhe.status = 'FATURADA'
    const { click, w } = await setup()
    expect(w.text()).not.toContain('Faturar OS')
    confirm.mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    await click('Estornar')
    expect(OrdensServicoRepository.estornar).not.toHaveBeenCalled()
    await click('Estornar')
    expect(OrdensServicoRepository.estornar).toHaveBeenCalledWith(42)
    expect(store.updateTable).toHaveBeenCalledOnce()
  })
})

describe('Navegação do modal de OS', () => {
  afterEach(() => vi.unstubAllGlobals())
  it.each([true, false])(
    'mantém o rodapé e permite fechar pelo cabeçalho (desktop: %s)',
    async (desktop) => {
      vi.stubGlobal('matchMedia', (media: string) => ({
        matches: desktop && media.includes('768px'),
        media,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }))
      vi.stubGlobal(
        'ResizeObserver',
        class {
          observe() {}
          unobserve() {}
          disconnect() {}
        },
      )
      mount(Modal, { attachTo: document.body, global: { stubs: { EntityLink: true } } })
      await flushPromises()
      const modal = document.querySelector('[role="dialog"]')!
      expect(modal.textContent).toContain('OS_42')
      expect(modal.querySelectorAll('[role="tab"]')).toHaveLength(4)
      const footer = modal.querySelector('.modal-form-footer')!
      for (const label of ['Editar', 'Mais ações', 'Faturar OS'])
        expect(footer.textContent).toContain(label)
      const fechar = Array.from(modal.querySelectorAll('button')).find(
        (b) => b.getAttribute('aria-label') === 'Fechar' || b.textContent?.trim() === 'Fechar',
      )!
      fechar.click()
      await flushPromises()
      expect(store.openModalDetalheOs).toBe(false)
    },
  )
})
