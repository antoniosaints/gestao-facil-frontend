import { DOMWrapper, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import LancamentoModal from './LancamentoModal.vue'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { LancamentosRepository } from '@/repositories/lancamento-repository'

vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: {
    save: vi.fn(),
    saveComContrapartida: vi.fn(),
    atualizarLancamento: vi.fn(),
  },
}))
vi.mock('@/stores/ui/uiStore', () => ({ useUiStore: () => ({ hasActiveModule: () => false, permissoes: { financeiro: { visualizar: true, painel: true } }, visibleMenuKeys: null, hiddenSubmenuKeys: [], appModules: {} }) }))
vi.mock('@/stores/clientes/useClientes', () => ({
  useClientesStore: () => ({ openSave: vi.fn() }),
}))
vi.mock('vue-toastification', () => ({
  POSITION: { BOTTOM_RIGHT: 'bottom-right' },
  useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() }),
}))
const passthrough = { template: '<div><slot /></div>' }
const modal = {
  props: ['open', 'title', 'description'],
  template: '<section v-if="open"><h1>{{title}}</h1><slot /></section>',
}
const switchStub = {
  props: ['modelValue'],
  emits: ['update:modelValue'],
  template:
    '<button type="button" role="switch" :aria-checked="modelValue" @click="$emit(\'update:modelValue\',!modelValue)"></button>',
}
let wrappers: ReturnType<typeof mount>[] = []
function setup(edit = false) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const store = useLancamentosStore()
  Object.assign(store.form, {
    id: edit ? 20 : null,
    descricao: 'Empréstimo QA',
    categoriaId: 7,
    clienteId: 8,
    contasFinanceiroId: 9,
    valorTotal: 100.01,
    dataLancamento: '2026-11-17T12:00:00.000Z',
  })
  store.openModal = true
  const wrapper = mount(LancamentoModal, {
    global: {
      plugins: [pinia],
      directives: { maska: {} },
      stubs: {
        ModalView: modal,
        Calendarpicker: true,
        Select2Ajax: true,
        VinculoCartaoLancamento: true,
        FormularioContas: true,
        FormularioCategorias: true,
        Switch: switchStub,
        Select: passthrough,
        SelectContent: passthrough,
        SelectItem: passthrough,
        SelectTrigger: passthrough,
        SelectValue: true,
      },
    },
  })
  wrappers.push(wrapper)
  return { store, wrapper }
}
beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(LancamentosRepository.save).mockResolvedValue(undefined)
  vi.mocked(LancamentosRepository.saveComContrapartida).mockResolvedValue({})
  vi.mocked(LancamentosRepository.atualizarLancamento).mockResolvedValue({} as any)
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
})
describe('Opção de receita e despesa no formulário financeiro', () => {
  it('mantém o cadastro simples na rota atual por padrão', async () => {
    const { wrapper } = setup()
    expect(wrapper.get('#criarReceitaDespesa').attributes('aria-checked')).toBe('false')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(LancamentosRepository.save).toHaveBeenCalledOnce()
    expect(LancamentosRepository.saveComContrapartida).not.toHaveBeenCalled()
  })
  it('envia os dados uma única vez para a criação do par e reinicia a opção ao concluir', async () => {
    const { wrapper, store } = setup()
    await wrapper.get('#criarReceitaDespesa').trigger('click')
    expect(wrapper.text()).toContain('Resumo dos dois lançamentos')
    expect(wrapper.text()).toContain('Receita: +R$')
    expect(wrapper.text()).toContain('Despesa: −R$')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(LancamentosRepository.save).not.toHaveBeenCalled()
    expect(LancamentosRepository.saveComContrapartida).toHaveBeenCalledWith(
      expect.objectContaining({
        descricao: 'Empréstimo QA',
        valorTotal: 100.01,
        clienteId: 8,
        categoriaId: 7,
        contasFinanceiroId: 9,
        chaveOperacao: expect.stringMatching(/^[0-9a-f-]{36}$/),
      }),
    )
    expect(store.openModal).toBe(false)
    store.openModal = true
    await flushPromises()
    expect(wrapper.get('#criarReceitaDespesa').attributes('aria-checked')).toBe('false')
  })
  it('preserva a chave para tentar novamente após falha e bloqueia cliques simultâneos', async () => {
    let reject: (e: Error) => void = () => {}
    vi.mocked(LancamentosRepository.saveComContrapartida).mockImplementationOnce(
      () =>
        new Promise((_resolve, r) => {
          reject = r
        }),
    )
    const { wrapper } = setup()
    await wrapper.get('#criarReceitaDespesa').trigger('click')
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')
    expect(LancamentosRepository.saveComContrapartida).toHaveBeenCalledOnce()
    expect(wrapper.get('fieldset').attributes('disabled')).toBeDefined()
    reject(new Error('Falha de conexão'))
    await flushPromises()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    const calls = vi.mocked(LancamentosRepository.saveComContrapartida).mock.calls
    expect(calls).toHaveLength(2)
    expect(calls[1][0].chaveOperacao).toBe(calls[0][0].chaveOperacao)
  })
  it('não oferece criação duplicada na edição de um lançamento existente', async () => {
    const { wrapper } = setup(true)
    expect(wrapper.find('#criarReceitaDespesa').exists()).toBe(false)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(LancamentosRepository.atualizarLancamento).toHaveBeenCalledOnce()
    expect(LancamentosRepository.saveComContrapartida).not.toHaveBeenCalled()
  })
})


describe('Lançamentos vinculados ao cartão', () => {
  it('envia o cartão junto da despesa, sem entrada ou baixa antecipada', async () => {
    const { wrapper, store } = setup()
    store.form.tipo = 'DESPESA'
    store.form.formaPagamento = 'DINHEIRO'
    await flushPromises()
    const card = wrapper.findAllComponents({ name: 'Select2Ajax' }).find(c => c.attributes('id') === 'cartaoCreditoLancamento')!
    expect(card).toBeTruthy()
    await card.vm.$emit('update:modelValue', 17)
    await flushPromises()
    expect(store.form.formaPagamento).toBe('CREDITO')
    expect(wrapper.text()).toContain('Data da compra')
    expect(wrapper.find('#criarReceitaDespesa').exists()).toBe(false)
    expect(wrapper.get('#lancamentoEfetivadoTotal').attributes('disabled')).toBeDefined()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(LancamentosRepository.save).toHaveBeenCalledWith(expect.objectContaining({contasFinanceiroId:9,cartaoCreditoId:17,tipo:'DESPESA',lancamentoEfetivado:false,valorEntrada:0,periodoParcelamento:'MENSAL'}))
  })
  it('trocar e remover o cartão preserva a conta; despesa a crédito pode ser salva sem cartão', async () => {
    const { wrapper, store } = setup()
    store.form.tipo = 'DESPESA'
    await flushPromises()
    const card = wrapper.findAllComponents({ name: 'Select2Ajax' }).find(c => c.attributes('id') === 'cartaoCreditoLancamento')!
    for (const id of [17, 18, null]) {
      card.vm.$emit('update:modelValue', id)
      await flushPromises()
      expect(store.form.contasFinanceiroId).toBe(9)
    }
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    const payload = vi.mocked(LancamentosRepository.save).mock.calls[0][0]
    expect(payload).toMatchObject({ contasFinanceiroId: 9, tipo: 'DESPESA', formaPagamento: 'CREDITO' })
    expect(payload).not.toHaveProperty('cartaoCreditoId')
  })
  it('continua exigindo conta mesmo com cartão e não oferece vínculo para receitas', async () => {
    const { wrapper, store } = setup()
    store.form.tipo = 'DESPESA'
    await flushPromises()
    const card = wrapper.findAllComponents({ name: 'Select2Ajax' }).find(c => c.attributes('id') === 'cartaoCreditoLancamento')!
    card.vm.$emit('update:modelValue', 17)
    await flushPromises()
    store.form.contasFinanceiroId = null
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(LancamentosRepository.save).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('A conta financeira é obrigatória.')
    store.form.tipo = 'RECEITA'
    await flushPromises()
    expect(wrapper.findAllComponents({ name: 'Select2Ajax' }).some(c => c.attributes('id') === 'cartaoCreditoLancamento')).toBe(false)
  })
})

const limiteWarning = {
  response: { data: { error: { code: 'CARTAO_LIMITE_EXCEDIDO', details: {
    cartaoId: 7, cartaoNome: 'Cartão QA', limite: 100, utilizado: 80, disponivel: 20,
    valorDespesa: 200, excedente: 180, totalFaturasPendentes: 1, faturasAtrasadas: 1,
    faturasPendentes: [{ id: 1, referencia: '2026-12', vencimento: '2026-12-01', saldoDevedor: 80 }],
    confirmacao: 'a'.repeat(64),
  } } } },
}
const dialogButton = (label: string) => new DOMWrapper(document.body.querySelector('[role="alertdialog"]')!).findAll('button').find(b => b.text() === label)!

it.each([true, false])('confirma despesa nova acima do limite sem perder o formulário ao cancelar (%s)', async (confirmar) => {
  const { wrapper, store } = setup()
  store.form.tipo = 'DESPESA'
  await flushPromises()
  const card = wrapper.findAllComponents({ name: 'Select2Ajax' }).find(c => c.attributes('id') === 'cartaoCreditoLancamento')!
  card.vm.$emit('update:modelValue', 17)
  await flushPromises()
  vi.mocked(LancamentosRepository.save).mockRejectedValueOnce(limiteWarning).mockResolvedValueOnce(undefined)
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(LancamentosRepository.save).toHaveBeenCalledOnce()
  await dialogButton(confirmar ? 'Lançar mesmo assim' : 'Voltar e ajustar').trigger('click')
  await flushPromises()
  if (confirmar) {
    expect(LancamentosRepository.save).toHaveBeenLastCalledWith(expect.objectContaining({ cartaoCreditoId: 17, confirmacaoLimiteCartao: 'a'.repeat(64) }))
    expect(store.openModal).toBe(false)
  } else {
    expect(LancamentosRepository.save).toHaveBeenCalledOnce()
    expect(store.openModal).toBe(true)
    expect(store.form.descricao).toBe('Empréstimo QA')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
  }
})
