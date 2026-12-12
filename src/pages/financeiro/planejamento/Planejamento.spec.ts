import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import { mount, flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Caixinhas from './Caixinhas.vue'
import Cartoes from './Cartoes.vue'
import { PlanejamentoFinanceiroRepository as repo } from '@/repositories/planejamento-financeiro-repository'
vi.mock('@/composables/useSocketEvent', () => ({ useSocketEvent: () => {} }))
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm: async () => true }) }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))
vi.mock('@/repositories/planejamento-financeiro-repository', () => ({
  PlanejamentoFinanceiroRepository: {
    caixinhas: vi.fn(),
    cartoes: vi.fn(),
    salvarCaixinha: vi.fn(),
    salvarCartao: vi.fn(),
    movimentar: vi.fn(),
    imagem: vi.fn(),
    removerImagem: vi.fn(),
    movimentos: vi.fn(),
    pagar: vi.fn(),
    fatura: vi.fn(),
    faturas: vi.fn(),
    efetivar: vi.fn(),
    disponiveis: vi.fn(),
    vincular: vi.fn(),
    desvincular: vi.fn(),
  },
}))
const box = {
  id: 1,
  nome: 'Reserva',
  descricao: null,
  imagem: null,
  cor: '#2563EB',
  ativa: true,
  saldo: 100,
  metaValor: 1000,
  metaData: '2027-12-01',
  contaSaidaId: 12,
  depositoMensal: 20,
  diaDeposito: 5,
  lembrete: { competencia: '2026-12', data: '2026-12-05', valor: 20, pendente: true },
}
const invoice = {
  id: 3,
  cartaoId: 2,
  referencia: '2026-12',
  fechamento: '2026-12-05',
  vencimento: '2026-12-12',
  valor: 100,
  paga: false,
  pagaEm: null,
}
const card = {
  id: 2,
  nome: 'Cartão da empresa',
  bandeira: null,
  final: '1234',
  cor: '#2563EB',
  ativo: true,
  limite: 1000,
  utilizado: 100,
  disponivel: 900,
  diaFechamento: 5,
  diaVencimento: 12,
  diasLembrete: 3,
  lembrarVencimento: true,
  contaPagamentoId: 12,
  faturas: [invoice],
}
const slot = { template: '<div><slot /></div>' }
const modal = {
  props: ['open', 'title'],
  template:
    '<section v-if="open" data-modal><h2>{{title}}</h2><slot /><slot name="footer" /></section>',
}
const selector = {
  props: ['modelValue', 'placeholder'],
  emits: ['update:modelValue'],
  template:
    '<input :aria-label="placeholder" :value="modelValue" @input="$emit(\'update:modelValue\',$event.target.value)" />',
}
const wrappers: ReturnType<typeof mount>[] = []
function render(component: typeof Caixinhas | typeof Cartoes) {
  const wrapper = mount(component, {
    global: {
      stubs: {
        ModalView: modal,
        Select2Ajax: selector,
        Select: slot,
        SelectTrigger: slot,
        SelectContent: slot,
        SelectValue: true,
        SelectItem: slot,
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}
const button = (wrapper: ReturnType<typeof mount>, text: string) =>
  wrapper.findAll('button').find((b) => b.text() === text)!
beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(repo.caixinhas).mockResolvedValue([box])
  vi.mocked(repo.cartoes).mockResolvedValue([card])
  vi.mocked(repo.salvarCaixinha).mockResolvedValue(box)
  vi.mocked(repo.movimentar).mockResolvedValue(undefined)
  vi.mocked(repo.pagar).mockResolvedValue({ jaPaga: false })
  vi.mocked(repo.faturas).mockResolvedValue({ items: [invoice], page: 1, totalPages: 1, total: 1 })
  vi.mocked(repo.fatura).mockResolvedValue({ ...invoice, cartao: card, parcelas: [] })
})
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))
describe('Caixinhas', () => {
  it('salva meta e lembrete mensal sem executar um depósito', async () => {
    const w = render(Caixinhas)
    await flushPromises()
    await button(w, 'Nova caixinha').trigger('click')
    await w.get('#caixinha-nome').setValue('Viagem')
    await w.get('#caixinha-meta').setValue('1.000,00')
    w.findAllComponents(Calendarpicker)
      .find((c) => c.props('id') === 'caixinha-data')!
      .vm.$emit('update:modelValue', '2027-12-01')
    await flushPromises()
    const label = w
      .findAll('[data-modal] label')
      .find((l) => l.text().includes('Lembrar de depositar'))!
    await label.get('input').setValue(true)
    await w.get('#caixinha-deposito').setValue('200,00')
    await w.get('#caixinha-dia').setValue('15')
    await w.get('[data-modal] form').trigger('submit')
    await flushPromises()
    expect(repo.salvarCaixinha).toHaveBeenCalledWith(
      expect.objectContaining({
        nome: 'Viagem',
        metaValor: 1000,
        metaData: '2027-12-01',
        depositoMensal: 200,
        diaDeposito: 15,
      }),
      undefined,
    )
    expect(repo.movimentar).not.toHaveBeenCalled()
  })
  it('bloqueia envio simultâneo e preserva a chave ao tentar novamente após falha', async () => {
    let reject!: (error: Error) => void
    vi.mocked(repo.movimentar).mockImplementationOnce(
      () =>
        new Promise((_r, no) => {
          reject = no
        }),
    )
    const w = render(Caixinhas)
    await flushPromises()
    await button(w, 'Depositar').trigger('click')
    await w.get('#movimento-valor').setValue('20,00')
    await w.get('[data-modal] form').trigger('submit')
    await w.get('[data-modal] form').trigger('submit')
    expect(repo.movimentar).toHaveBeenCalledOnce()
    reject(new Error('Conexão perdida'))
    await flushPromises()
    expect(w.get('[role="alert"]').text()).toContain('Conexão perdida')
    await w.get('[data-modal] form').trigger('submit')
    await flushPromises()
    const calls = vi.mocked(repo.movimentar).mock.calls
    expect(calls).toHaveLength(2)
    expect((calls[0][1] as any).chaveOperacao).toBe((calls[1][1] as any).chaveOperacao)
    expect(calls[1][1]).toMatchObject({ tipo: 'DEPOSITO', valor: 20, contaFinanceiraId: 12 })
  })
  it('confirmar agendamento inclui a competência e usa o valor programado', async () => {
    const w = render(Caixinhas)
    await flushPromises()
    await button(w, 'Confirmar depósito do mês').trigger('click')
    await w.get('[data-modal] form').trigger('submit')
    await flushPromises()
    expect(repo.movimentar).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ competencia: '2026-12', tipo: 'DEPOSITO', valor: 20 }),
    )
  })
})
describe('Cartões de crédito', () => {
  it('consulta e vincula despesas de outras páginas e retorna à última página válida', async () => {
    const expense = {
      id: 42,
      Uid: 'FIN42',
      descricao: 'Compra pendente antiga',
      valorTotal: 250,
      dataLancamento: '2025-01-10',
      _count: { parcelas: 2 },
      podeVincular: true,
      motivo: null,
    }
    vi.mocked(repo.disponiveis).mockImplementation(async (_search, page = 1) => ({
      items: page === 2 ? [expense] : [],
      page,
      totalPages: 2,
      total: 16,
    }))
    const w = render(Cartoes)
    await flushPromises()
    expect(w.text()).not.toContain('Aberta ·')
    await button(w, 'Vincular despesa').trigger('click')
    await flushPromises()
    expect(repo.disponiveis).toHaveBeenLastCalledWith('', 1)
    await button(w, 'Próximo').trigger('click')
    await flushPromises()
    expect(w.text()).toContain(expense.descricao)
    vi.mocked(repo.disponiveis).mockResolvedValue({ items: [], page: 2, totalPages: 1, total: 15 })
    await button(w, 'Vincular').trigger('click')
    await flushPromises()
    expect(repo.vincular).toHaveBeenCalledWith(42, 2)
    expect(repo.disponiveis).toHaveBeenLastCalledWith('', 1)
  })
  it('busca despesas por descrição ou código sem espaços extras', async () => {
    vi.mocked(repo.disponiveis).mockResolvedValue({ items: [], page: 1, totalPages: 1, total: 0 })
    const w = render(Cartoes)
    await flushPromises()
    await button(w, 'Vincular despesa').trigger('click')
    await flushPromises()
    await w.get('input[aria-label="Buscar lançamento para vincular"]').setValue('  FIN123  ')
    await w.get('[data-modal] form').trigger('submit')
    await flushPromises()
    expect(repo.disponiveis).toHaveBeenLastCalledWith('FIN123', 1)
    expect(w.text()).toContain('Nenhuma despesa encontrada')
  })
  it('mostra compras únicas pendentes e pagas com o estado correto', async () => {
    vi.mocked(repo.disponiveis).mockResolvedValue({
      items: [
        {
          id: 50,
          Uid: 'FIN50',
          descricao: 'Compra única disponível',
          valorTotal: 75.22,
          dataLancamento: '2026-12-01',
          _count: { parcelas: 1 },
          podeVincular: true,
          motivo: null,
        },
        {
          id: 51,
          Uid: 'FIN51',
          descricao: 'Compra única paga',
          valorTotal: 30,
          dataLancamento: '2026-12-02',
          _count: { parcelas: 1 },
          podeVincular: false,
          motivo: 'Estorne o pagamento antes de vincular.',
        },
      ],
      page: 1,
      totalPages: 1,
      total: 2,
    })
    const w = render(Cartoes)
    await flushPromises()
    await button(w, 'Vincular despesa').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('Compra única disponível')
    expect(w.text()).toContain('Compra única paga')
    const artigos = w.findAll('[data-modal] article')
    expect(artigos[0].find('button').text()).toBe('Vincular')
    expect(artigos[1].find('button').exists()).toBe(false)
    expect(artigos[1].text()).toContain('Estorne o pagamento')
  })
  it('permite pagar sem efetivar os itens da fatura', async () => {
    const w = render(Cartoes)
    await flushPromises()
    await button(w, 'Ver faturas').trigger('click')
    await flushPromises()
    await button(w, 'Pagar fatura').trigger('click')
    await w.get('[data-modal] input[type="checkbox"]').setValue(false)
    await w.get('[data-modal] form').trigger('submit')
    await flushPromises()
    expect(repo.pagar).toHaveBeenCalledWith(
      3,
      expect.objectContaining({
        contaFinanceiraId: 12,
        efetivarLancamentos: false,
        chaveOperacao: expect.stringMatching(/^[\da-f-]{36}$/),
      }),
    )
    expect(repo.efetivar).not.toHaveBeenCalled()
  })
  it('um erro de pagamento mantém o formulário e permite repetir com a mesma chave', async () => {
    vi.mocked(repo.pagar).mockRejectedValueOnce({
      response: { data: { message: 'Erro de conexão' } },
    })
    const w = render(Cartoes)
    await flushPromises()
    await button(w, 'Ver faturas').trigger('click')
    await flushPromises()
    await button(w, 'Pagar fatura').trigger('click')
    await w.get('[data-modal] form').trigger('submit')
    await flushPromises()
    expect(w.get('[role="alert"]').text()).toBe('Erro de conexão')
    await w.get('[data-modal] form').trigger('submit')
    await flushPromises()
    const calls = vi.mocked(repo.pagar).mock.calls
    expect((calls[0][1] as any).chaveOperacao).toBe((calls[1][1] as any).chaveOperacao)
  })
})

it('apresenta mês e ano da fatura em português na lista e nos detalhes', async () => {
  const w = render(Cartoes)
  await flushPromises()
  await button(w, 'Ver faturas').trigger('click')
  await flushPromises()
  expect(w.text()).toContain('Fatura dezembro de 2026')
  expect(w.text()).not.toContain('Fatura 2026-12')
  await button(w, 'Ver detalhes').trigger('click')
  await flushPromises()
  expect(w.text()).toContain('Fatura dezembro de 2026 · Cartão da empresa')
})

it('mostra abatimentos individuais e cobra apenas o saldo restante da fatura', async () => {
  const parcial = { ...invoice, valor: 200, valorPago: 60, saldoDevedor: 140 }
  vi.mocked(repo.faturas).mockResolvedValue({ items: [parcial], page: 1, totalPages: 1, total: 1 })
  const w = render(Cartoes)
  await flushPromises()
  await button(w, 'Ver faturas').trigger('click')
  await flushPromises()
  expect(w.text()).toContain('Parcialmente paga')
  expect(w.text().replace(/\s/g, ' ')).toContain('Total R$ 200,00 · Pago R$ 60,00')
  await button(w, 'Pagar fatura').trigger('click')
  expect(w.text()).toContain('Saldo restante da fatura')
  expect(w.get('[data-modal] form').text().replace(/\s/g, ' ')).toContain('R$ 140,00')
  expect(w.get('[data-modal] form').text().replace(/\s/g, ' ')).not.toContain('R$ 200,00')
})
