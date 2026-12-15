import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import Modal from './FaturaDetalhesModal.vue'
import { csvDaFatura } from '../faturaPresentation'
enableAutoUnmount(afterEach)
const invoice = {
  id: 1,
  cartaoId: 2,
  referencia: '2026-12',
  fechamento: '2026-12-01',
  vencimento: '2026-12-08',
  valor: 300,
  valorPago: 100,
  saldoDevedor: 200,
  paga: false,
  pagaEm: null,
}
const card = {
  id: 2,
  nome: 'Sicoob QA',
  bandeira: 'Mastercard',
  final: '1234',
  cor: '#2563eb',
  ativo: true,
  limite: 2000,
  utilizado: 900,
  disponivel: 1100,
  diaFechamento: 1,
  diaVencimento: 8,
  diasLembrete: 3,
  lembrarVencimento: true,
  contaPagamentoId: 4,
  faturas: [invoice],
}
const detail = {
  ...invoice,
  cartao: card,
  parcelas: [
    {
      id: 10,
      parcelaId: 20,
      lancamentoId: 30,
      descricao: 'Computador',
      categoria: 'Equipamentos',
      dataLancamento: '2026-12-04',
      totalParcelas: 3,
      parcelasPagas: 1,
      numero: 1,
      valor: 200,
      pago: false,
      podeDesvincular: true,
    },
    {
      id: 11,
      parcelaId: 21,
      lancamentoId: 31,
      descricao: 'Internet',
      categoria: 'Serviços',
      dataLancamento: '2026-12-04',
      totalParcelas: 1,
      parcelasPagas: 1,
      numero: 1,
      valor: 100,
      pago: true,
      pagoIndividualmente: true,
      podeDesvincular: false,
    },
  ],
  historico: [
    {
      id: 'pay-1',
      tipo: 'PAGAMENTO_INDIVIDUAL',
      data: '2026-12-08',
      valor: 100,
      descricao: 'Pagamento da parcela 1',
      conta: 'Banco QA',
    },
  ],
}
const modal = {
  props: ['open', 'title', 'description'],
  template:
    '<section v-if="open"><h2>{{title}}</h2><p>{{description}}</p><slot /><slot name="footer" /></section>',
}
function render(extra = {}) {
  return mount(Modal, {
    props: {
      open: true,
      detail,
      cartao: card,
      faturaId: 1,
      loading: false,
      error: '',
      busy: false,
      invoices: {
        items: [
          { ...invoice, id: 3, referencia: '2027-02' },
          invoice,
          { ...invoice, id: 2, referencia: '2027-01' },
        ],
        page: 1,
        totalPages: 2,
        total: 15,
      },
      invoicesLoading: false,
      invoicesError: '',
      ...extra,
    },
    global: { stubs: { ModalView: modal, RouterLink: { template: '<a><slot /></a>' } } },
  })
}
describe('Controle de faturas', () => {
  it('ordena os meses e mantém o saldo real ao filtrar os lançamentos', async () => {
    const w = render()
    expect(w.findAll('button[aria-pressed]').map((b) => b.attributes('aria-label'))).toEqual([
      'Fatura dezembro de 2026',
      'Fatura janeiro de 2027',
      'Fatura fevereiro de 2027',
    ])
    expect(w.text()).toContain('01/12/2026')
    expect(w.text()).toContain('08/12/2026')
    expect(w.findAll('tbody tr')).toHaveLength(2)
    expect(w.findAll('tbody tr')[0].text()).toContain('1/3')
    expect(w.findAll('tbody tr')[1].text()).toContain('À vista')
    await w.get('input[aria-label="Buscar lançamento na fatura"]').setValue('equipamentos')
    expect(w.findAll('tbody tr')).toHaveLength(1)
    expect(w.get('tbody').text()).toContain('Computador')
    expect(w.get('tbody').text()).toContain('1/3')
    expect(w.get('tbody').text()).not.toContain('À vista')
    expect(w.text().replace(/\s/g, ' ')).toContain('Saldo da faturaR$ 200,00')
    await w.get('button[aria-label="Fatura janeiro de 2027"]').trigger('click')
    expect(w.emitted('select')).toEqual([[2]])
    await w.get('button[aria-label="Próximas faturas"]').trigger('click')
    expect(w.emitted('page')).toEqual([[2]])
  })
  it('mostra parcelamentos e pagamentos reais em abas separadas', async () => {
    const w = render()
    const tab = (name: string) => w.findAll('[role="tab"]').find((t) => t.text() === name)!
    await tab('Parcelamentos').trigger('mousedown', { button: 0, ctrlKey: false })
    await flushPromises()
    expect(w.text()).toContain('3 parcelas no lançamento')
    await tab('Histórico').trigger('mousedown', { button: 0, ctrlKey: false })
    await flushPromises()
    expect(w.text()).toContain('Pagamento da parcela 1')
    expect(w.text()).toContain('Banco QA')
  })
  it('preserva ações de pagamento e não permite desvincular itens pagos', async () => {
    const w = render()
    expect(w.find('button[aria-label="Desvincular Computador"]').exists()).toBe(true)
    expect(w.find('button[aria-label="Desvincular Internet"]').exists()).toBe(false)
    await w
      .findAll('button')
      .find((b) => b.text() === 'Pagar fatura')!
      .trigger('click')
    expect(w.emitted('pay')?.[0]).toEqual([detail])
    await w.setProps({ detail: { ...detail, paga: true, saldoDevedor: 0 } })
    expect(w.findAll('button').some((b) => b.text() === 'Pagar fatura')).toBe(false)
    expect(w.text()).toContain('Efetivar lançamentos desta fatura')
  })
  it('mostra skeleton e bloqueia pagamento durante a troca de fatura', async () => {
    const w = render({ loading: true })
    expect(w.find('tbody').exists()).toBe(false)
    expect(
      w
        .findAll('button')
        .find((b) => b.text() === 'Pagar fatura')!
        .attributes('disabled'),
    ).toBeDefined()
    await w.setProps({ loading: false, error: 'Falha ao carregar' })
    expect(w.get('[role="alert"]').text()).toContain('Falha ao carregar')
    await w
      .findAll('button')
      .find((b) => b.text() === 'Tentar novamente')!
      .trigger('click')
    expect(w.emitted('retry')).toHaveLength(1)
  })
  it('exporta categorias e centavos sem executar fórmulas da descrição', () => {
    const csv = csvDaFatura([{ ...detail.parcelas[0], descricao: '=HYPERLINK("x")' }])
    expect(csv).toContain('"04/12/2026"')
    expect(csv).toContain('"Equipamentos"')
    expect(csv).toContain('"200,00"')
    expect(csv).toContain("'=HYPERLINK")
    expect(csv).toContain('"1/3"')
    expect(csv).not.toContain('À vista')
    expect(csvDaFatura([detail.parcelas[1]])).toContain('"À vista"')
    expect(csvDaFatura([{ ...detail.parcelas[1], numero: 0 }])).toContain('"Entrada"')
  })
})
