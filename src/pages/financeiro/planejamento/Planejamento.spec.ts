import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import { DOMWrapper, mount, flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Caixinhas from './Caixinhas.vue'
import Cartoes from './Cartoes.vue'
import FaturaDetalhesModal from './components/FaturaDetalhesModal.vue'
import { PlanejamentoFinanceiroRepository as repo } from '@/repositories/planejamento-financeiro-repository'
vi.mock('@/composables/useSocketEvent', () => ({ useSocketEvent: () => {} }))
const access = vi.hoisted(() => ({ user: { permissao: 'root' } as any, confirm: vi.fn() }))
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm: access.confirm }) }))
vi.mock('@/stores/ui/uiStore', () => ({ useUiStore: () => ({ usuarioLogged: access.user }) }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))
vi.mock('@/repositories/planejamento-financeiro-repository', () => ({
  PlanejamentoFinanceiroRepository: {
    caixinhas: vi.fn(),
    excluirCaixinha: vi.fn(),
    excluirCartao: vi.fn(),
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
  props: ['open', 'title', 'description'],
  template:
    '<section v-if="open" data-modal><h2>{{title}}</h2><p>{{description}}</p><slot /><slot name="footer" /></section>',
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
  access.user = { permissao: 'root' }
  access.confirm.mockResolvedValue(true)
  vi.mocked(repo.excluirCartao).mockResolvedValue({} as any)
  vi.mocked(repo.excluirCaixinha).mockResolvedValue({} as any)
  vi.mocked(repo.caixinhas).mockResolvedValue([box])
  vi.mocked(repo.cartoes).mockResolvedValue([card])
  vi.mocked(repo.salvarCaixinha).mockResolvedValue(box)
  vi.mocked(repo.movimentar).mockResolvedValue(undefined)
  vi.mocked(repo.pagar).mockResolvedValue({ jaPaga: false })
  vi.mocked(repo.faturas).mockResolvedValue({ items: [invoice], page: 1, totalPages: 1, total: 1 })
  vi.mocked(repo.fatura).mockResolvedValue({ ...invoice, cartao: card, parcelas: [] })
})
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))
describe('Indicadores e switches de arquivados', () => {
  const metricText = (w: ReturnType<typeof mount>, label: string) =>
    w.get(`[aria-label="${label}"]`).text().replace(/\s+/g, ' ')

  it('preserva o saldo e os indicadores ao buscar ou mostrar caixinhas arquivadas', async () => {
    vi.mocked(repo.caixinhas).mockResolvedValue([
      box,
      { ...box, id: 2, nome: 'Objetivo concluído', saldo: 500, metaValor: 500, lembrete: null },
      { ...box, id: 3, nome: 'Reserva arquivada', ativa: false, saldo: 50 },
    ])
    const w = render(Caixinhas)
    await flushPromises()
    expect(metricText(w, 'Total guardado')).toContain('R$ 650,00')
    expect(metricText(w, 'Caixinhas ativas')).toContain('2')
    expect(metricText(w, 'Metas alcançadas')).toContain('1')
    expect(metricText(w, 'Lembretes pendentes')).toContain('1')
    const toggle = w.get('button[role="switch"]')
    expect(w.get(`label[for="${toggle.attributes('id')}"]`).text()).toBe('Mostrar arquivadas')
    expect(toggle.attributes('aria-checked')).toBe('false')
    expect(w.text()).not.toContain('Reserva arquivada')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-checked')).toBe('true')
    expect(w.text()).toContain('Reserva arquivada')
    await w.get('input[aria-label="Buscar caixinha"]').setValue('Reserva arquivada')
    expect(w.findAll('.operation-card')).toHaveLength(1)
    expect(metricText(w, 'Total guardado')).toContain('R$ 650,00')
    expect(repo.caixinhas).toHaveBeenCalledTimes(1)
    expect(repo.movimentar).not.toHaveBeenCalled()
  })

  it('mantém faturas vigentes e limites dos ativos ao mostrar cartões arquivados', async () => {
    vi.mocked(repo.cartoes).mockResolvedValue([
      card,
      {
        ...card,
        id: 4,
        nome: 'Segundo cartão',
        limite: 500,
        utilizado: 100,
        disponivel: 400,
        faturas: [
          { ...invoice, id: 4, referencia: '2027-02', vencimento: '2027-02-12', valor: 900 },
          {
            ...invoice,
            id: 5,
            referencia: '2027-01',
            vencimento: '2027-01-12',
            valor: 200,
            saldoDevedor: 60,
          },
          {
            ...invoice,
            id: 6,
            referencia: '2026-11',
            vencimento: '2026-11-12',
            valor: 400,
            paga: true,
          },
        ],
      },
      {
        ...card,
        id: 7,
        nome: 'Cartão arquivado',
        ativo: false,
        limite: 9999,
        disponivel: 8999,
        faturas: [{ ...invoice, valor: 1000 }],
      },
    ])
    const w = render(Cartoes)
    await flushPromises()
    expect(metricText(w, 'Faturas vigentes')).toContain('R$ 160,00')
    expect(metricText(w, 'Cartões ativos')).toContain('2')
    expect(metricText(w, 'Limite total')).toContain('R$ 1.500,00')
    expect(metricText(w, 'Limite disponível')).toContain('R$ 1.300,00')
    const toggle = w.get('button[role="switch"]')
    expect(w.get(`label[for="${toggle.attributes('id')}"]`).text()).toBe('Mostrar arquivados')
    expect(w.text()).not.toContain('Cartão arquivado')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-checked')).toBe('true')
    expect(w.text()).toContain('Cartão arquivado')
    await w.get('input[aria-label="Buscar cartão"]').setValue('Cartão arquivado')
    expect(w.findAll('.operation-card')).toHaveLength(1)
    expect(metricText(w, 'Faturas vigentes')).toContain('R$ 160,00')
    expect(metricText(w, 'Limite disponível')).toContain('R$ 1.300,00')
    expect(repo.cartoes).toHaveBeenCalledTimes(1)
    expect(repo.pagar).not.toHaveBeenCalled()
  })

  it.each([
    [Caixinhas, repo.caixinhas, 'Total guardado'],
    [Cartoes, repo.cartoes, 'Faturas vigentes'],
  ] as const)(
    'distingue carregamento, erro e lista vazia no resumo de %s',
    async (component, fetch, label) => {
      let resolve!: (value: never[]) => void
      vi.mocked(fetch).mockReturnValueOnce(
        new Promise<never[]>((done) => {
          resolve = done
        }),
      )
      const w = render(component)
      expect(w.get(`[aria-label="${label}"]`).attributes('aria-busy')).toBe('true')
      resolve([])
      await flushPromises()
      expect(metricText(w, label)).toContain('R$ 0,00')
      expect(w.get(`[aria-label="${label}"]`).attributes('aria-busy')).toBe('false')
      vi.mocked(fetch).mockRejectedValueOnce(new Error('indisponível'))
      const failed = render(component)
      await flushPromises()
      expect(metricText(failed, label)).toContain('—')
      expect(failed.get('[role="alert"]').text()).toContain('Não foi possível carregar')
    },
  )
})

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
  it.each(['Depositar', 'Sacar'])(
    '%s diretamente altera só a caixinha e não solicita categoria',
    async (acao) => {
      vi.mocked(repo.caixinhas).mockResolvedValue([{ ...box, contaSaidaId: null }])
      const w = render(Caixinhas)
      await flushPromises()
      await button(w, acao).trigger('click')
      expect(w.text()).toContain(
        'Altera apenas o saldo da caixinha, sem gerar lançamento financeiro.',
      )
      expect(w.find('input[aria-label="Categoria da movimentação"]').exists()).toBe(false)
      expect(w.find('input[aria-label="Conta financeira da movimentação"]').exists()).toBe(false)
      await w.get('#movimento-valor').setValue('20,00')
      await w.get('[data-modal] form').trigger('submit')
      await flushPromises()
      expect(repo.movimentar).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          tipo: acao === 'Depositar' ? 'DEPOSITO' : 'SAQUE',
          valor: 20,
          contaFinanceiraId: null,
        }),
      )
      expect((vi.mocked(repo.movimentar).mock.calls[0][1] as any).categoriaId).toBeUndefined()
    },
  )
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
  it('pagamento efetiva os itens sem opção de criar outro lançamento', async () => {
    const w = render(Cartoes)
    await flushPromises()
    await button(w, 'Ver faturas').trigger('click')
    await flushPromises()
    await button(w, 'Pagar fatura').trigger('click')
    expect(w.find('[data-modal] input[type="checkbox"]').exists()).toBe(false)
    expect(w.text()).toContain('sem criar uma nova despesa')
    await w.get('[data-modal] form').trigger('submit')
    await flushPromises()
    expect(repo.pagar).toHaveBeenCalledWith(
      3,
      expect.objectContaining({
        contaFinanceiraId: 12,
        efetivarLancamentos: true,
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
  expect(repo.fatura).toHaveBeenCalledWith(3, expect.any(AbortSignal))
  expect(w.text()).toContain('Controle de faturas')
})

it('mostra abatimentos individuais e cobra apenas o saldo restante da fatura', async () => {
  const parcial = { ...invoice, valor: 200, valorPago: 60, saldoDevedor: 140 }
  vi.mocked(repo.faturas).mockResolvedValue({ items: [parcial], page: 1, totalPages: 1, total: 1 })
  vi.mocked(repo.fatura).mockResolvedValue({ ...parcial, cartao: card, parcelas: [] })
  const w = render(Cartoes)
  await flushPromises()
  await button(w, 'Ver faturas').trigger('click')
  await flushPromises()
  expect(w.text()).toContain('Parcialmente paga')
  expect(w.text().replace(/\s/g, ' ')).toContain('R$ 200,00')
  expect(w.text().replace(/\s/g, ' ')).toContain('R$ 60,00')
  await button(w, 'Pagar fatura').trigger('click')
  expect(w.text()).toContain('Saldo restante da fatura')
  expect(w.get('[data-modal] form').text().replace(/\s/g, ' ')).toContain('R$ 140,00')
  expect(w.get('[data-modal] form').text().replace(/\s/g, ' ')).not.toContain('R$ 200,00')
})

it('mantém a última fatura selecionada quando a resposta do mês anterior chega atrasada', async () => {
  const janeiro = { ...invoice, id: 4, referencia: '2027-01', vencimento: '2027-01-12' }
  const fevereiro = { ...invoice, id: 5, referencia: '2027-02', vencimento: '2027-02-12' }
  vi.mocked(repo.faturas).mockResolvedValue({
    items: [invoice, janeiro, fevereiro],
    page: 1,
    totalPages: 1,
    total: 3,
  })
  let finish: (value: any) => void = () => {}
  vi.mocked(repo.fatura).mockImplementation(async (id) => {
    if (id === 4)
      return new Promise((resolve) => {
        finish = resolve
      })
    return { ...(id === 5 ? fevereiro : invoice), cartao: card, parcelas: [] }
  })
  const w = render(Cartoes)
  await flushPromises()
  await button(w, 'Ver faturas').trigger('click')
  await flushPromises()
  await w.get('button[aria-label="Fatura janeiro de 2027"]').trigger('click')
  await w.get('button[aria-label="Fatura fevereiro de 2027"]').trigger('click')
  await flushPromises()
  finish({ ...janeiro, cartao: card, parcelas: [] })
  await flushPromises()
  expect(w.getComponent(FaturaDetalhesModal).props('detail')?.referencia).toBe('2027-02')
  expect(w.get('button[aria-label="Fatura fevereiro de 2027"]').attributes('aria-pressed')).toBe(
    'true',
  )
})

const limiteWarning = {
  response: {
    data: {
      error: {
        code: 'CARTAO_LIMITE_EXCEDIDO',
        details: {
          cartaoId: 7,
          cartaoNome: 'Cartão QA',
          limite: 100,
          utilizado: 80,
          disponivel: 20,
          valorDespesa: 200,
          excedente: 180,
          totalFaturasPendentes: 1,
          faturasAtrasadas: 1,
          faturasPendentes: [
            { id: 1, referencia: '2026-12', vencimento: '2026-12-01', saldoDevedor: 80 },
          ],
          confirmacao: 'a'.repeat(64),
        },
      },
    },
  },
}
const dialogButton = (label: string) =>
  new DOMWrapper(document.body.querySelector('[role="alertdialog"]')!)
    .findAll('button')
    .find((b) => b.text() === label)!

it('a lista de despesas disponíveis usa o mesmo aviso e só vincula após confirmar', async () => {
  vi.mocked(repo.disponiveis).mockResolvedValue({
    items: [
      {
        id: 55,
        Uid: 'FIN55',
        descricao: 'Compra QA',
        valorTotal: 200,
        dataLancamento: '2026-12-01',
        _count: { parcelas: 1 },
        podeVincular: true,
        motivo: null,
      },
    ],
    total: 1,
    page: 1,
    totalPages: 1,
  })
  vi.mocked(repo.vincular).mockRejectedValueOnce(limiteWarning).mockResolvedValueOnce({})
  const w = render(Cartoes)
  await flushPromises()
  await button(w, 'Vincular despesa').trigger('click')
  await flushPromises()
  await button(w, 'Vincular').trigger('click')
  await flushPromises()
  expect(repo.vincular).toHaveBeenCalledOnce()
  await dialogButton('Lançar mesmo assim').trigger('click')
  await flushPromises()
  expect(repo.vincular).toHaveBeenLastCalledWith(55, card.id, 'a'.repeat(64))
})

it('o card mostra só o saldo da fatura vigente e mantém o limite comprometido por todas as parcelas', async () => {
  const vigente = { ...invoice, valor: 100, valorPago: 60, saldoDevedor: 40 }
  const futura = {
    ...invoice,
    id: 4,
    referencia: '2027-01',
    vencimento: '2027-01-12',
    valor: 260,
    saldoDevedor: 260,
  }
  vi.mocked(repo.cartoes).mockResolvedValue([
    { ...card, final: '7454', utilizado: 300, disponivel: 700, faturas: [futura, vigente] },
  ])
  const w = render(Cartoes)
  await flushPromises()
  const resumo = w.get('.operation-card')
  const total = w.get('header').element.nextElementSibling!
  expect(total.textContent).toContain('Faturas vigentes')
  expect(total.textContent).toContain('40,00')
  expect(total.textContent).not.toContain('300,00')
  expect(resumo.text()).toContain('Fatura vigente')
  expect(resumo.text()).toContain('40,00')
  expect(resumo.text()).not.toContain('300,00')
  expect(resumo.text()).toContain('dezembro de 2026')
  expect(resumo.text().replace(/\u00a0/g, ' ')).toContain('Disponível R$ 700,00')
  expect(resumo.get('[aria-label="Final 7454"]').text()).toBe('•••• •••• •••• 7454')
  expect(resumo.text()).toContain('12/12/2026')
})

it('desconsidera faturas pagas ou sem saldo ao escolher a vigente', async () => {
  const proxima = {
    ...invoice,
    id: 5,
    referencia: '2027-02',
    vencimento: '2027-02-12',
    valor: 90,
    saldoDevedor: 90,
  }
  vi.mocked(repo.cartoes).mockResolvedValue([
    {
      ...card,
      faturas: [{ ...invoice, paga: true }, { ...invoice, id: 4, saldoDevedor: 0 }, proxima],
      utilizado: 90,
    },
  ])
  const w = render(Cartoes)
  await flushPromises()
  expect(w.get('.operation-card').text()).toContain('90,00')
  expect(w.get('.operation-card').text()).toContain('fevereiro de 2027')
  expect(w.get('.operation-card').text()).toContain('12/02/2027')
})

describe('Exclusão de cartões e caixinhas', () => {
  it('confirma exclusão de cartão livre, remove da lista e atualiza os indicadores', async () => {
    vi.mocked(repo.cartoes).mockResolvedValue([{ ...card, possuiParcelasVinculadas: false }])
    const w = render(Cartoes)
    await flushPromises()
    vi.mocked(repo.cartoes).mockResolvedValue([])
    await w.get('[aria-label="Excluir cartão Cartão da empresa"]').trigger('click')
    await flushPromises()
    expect(access.confirm).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Excluir cartão' }),
    )
    expect(repo.excluirCartao).toHaveBeenCalledWith(2)
    expect(w.findAll('.operation-card')).toHaveLength(0)
  })
  it('bloqueia a lixeira quando há parcelas, mesmo sem fatura vigente', async () => {
    vi.mocked(repo.cartoes).mockResolvedValue([
      { ...card, faturas: [], possuiParcelasVinculadas: true },
    ])
    const w = render(Cartoes)
    await flushPromises()
    const remove = w.get('button[aria-label="Excluir cartão Cartão da empresa"]')
    expect(remove.attributes('disabled')).toBeDefined()
    await remove.trigger('click')
    expect(repo.excluirCartao).not.toHaveBeenCalled()
    expect(access.confirm).not.toHaveBeenCalled()
  })
  it('cancelar a confirmação não exclui o cartão', async () => {
    access.confirm.mockResolvedValue(false)
    vi.mocked(repo.cartoes).mockResolvedValue([{ ...card, possuiParcelasVinculadas: false }])
    const w = render(Cartoes)
    await flushPromises()
    await w.get('[aria-label="Excluir cartão Cartão da empresa"]').trigger('click')
    await flushPromises()
    expect(repo.excluirCartao).not.toHaveBeenCalled()
    expect(w.findAll('.operation-card')).toHaveLength(1)
  })
  it('exige saldo zerado para excluir uma caixinha', async () => {
    const w = render(Caixinhas)
    await flushPromises()
    expect(
      w.get('button[aria-label="Excluir caixinha Reserva"]').attributes('disabled'),
    ).toBeDefined()
    expect(repo.excluirCaixinha).not.toHaveBeenCalled()
    w.unmount()
    vi.mocked(repo.caixinhas).mockResolvedValue([{ ...box, saldo: 0 }])
    const empty = render(Caixinhas)
    await flushPromises()
    vi.mocked(repo.caixinhas).mockResolvedValue([])
    await empty.get('[aria-label="Excluir caixinha Reserva"]').trigger('click')
    await flushPromises()
    expect(repo.excluirCaixinha).toHaveBeenCalledWith(1)
    expect(empty.findAll('.operation-card')).toHaveLength(0)
  })
  it('esconde as ações de exclusão para perfis sem a permissão', async () => {
    access.user = {
      permissao: 'root',
      perfilPersonalizado: true,
      permissoesEfetivas: ['cartoes:visualizar', 'caixinhas:visualizar'],
    }
    const cards = render(Cartoes),
      boxes = render(Caixinhas)
    await flushPromises()
    expect(cards.find('button[aria-label^="Excluir cartão"]').exists()).toBe(false)
    expect(boxes.find('button[aria-label^="Excluir caixinha"]').exists()).toBe(false)
  })
})
