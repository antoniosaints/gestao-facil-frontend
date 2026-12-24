import { mount } from '@vue/test-utils'
import { reactive, nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import DetalhesVenda from './DetalhesVenda.vue'

const store = reactive({
  openModalDetalhes: true,
  venda: {
    id: 42,
    Uid: 'VEN_42',
    status: 'FATURADO',
    data: '2026-12-13T03:00:00',
    cliente: { nome: 'Ana' },
    vendedor: { nome: 'Bruno' },
    PagamentoVendas: { metodo: 'PIX', detalhes: [] as { metodo: string }[] },
    ItensVendas: [{ id: 1, quantidade: 3, valor: 240, itemName: 'SSD 240GB' }],
    desconto: 0,
    garantia: 10,
    observacoes: 'Retirada na loja',
    NotaFiscals: [{ id: 71 }],
    CobrancasFinanceiras: [{ id: 8, valor: 720, gateway: 'Banco', status: 'PAGO' }],
    LancamentoFinanceiro: [
      {
        id: 2,
        descricao: 'Venda VEN_42',
        valorTotal: 720,
        parcelas: [
          { id: 3, numero: 1, valor: 720, vencimento: '2026-12-14T12:00:00', pago: false },
        ],
      },
    ],
  },
})
const original = JSON.stringify(store.venda)
vi.mock('@/stores/vendas/useVenda', () => ({ useVendasStore: () => store }))
vi.mock('@/stores/ui/uiStore', () => ({
  useUiStore: () => ({ canCreateCharge: true, hasActiveModule: () => true }),
}))
vi.mock('@/stores/lancamentos/useCobrancas', () => ({
  useCobrancasFinanceirasStore: () => ({ filters: {} }),
}))
vi.mock('@/stores/lancamentos/useLancamentos', () => ({ useLancamentosStore: () => ({}) }))
vi.mock('@/repositories/lancamento-repository', () => ({ LancamentosRepository: {} }))
vi.mock('@/repositories/venda-repository', () => ({ VendaRepository: {} }))
vi.mock('../ActionsVendas', () => ({ gerarCupomVenda: vi.fn() }))
vi.mock('@/pages/financeiro/lancamentos/modais/FormularioEfertivar.vue', () => ({
  default: { render: () => null },
}))
vi.mock('@/pages/notas-fiscais/FiscalDocumentDetails.vue', () => ({
  default: { render: () => null },
}))
vi.mock('./VendaNotasFiscais.vue', () => ({
  default: { props: ['notes'], template: '<div>Nota {{ notes[0].id }}</div>' },
}))
vi.mock('vue-toastification', () => ({ useToast: () => ({}) }))

function montar() {
  store.venda = JSON.parse(original)
  const slot = { template: '<div><slot /></div>' }
  return mount(DetalhesVenda, {
    attachTo: document.body,
    props: { acoesHost: ['editar', 'cobranca', 'comprovante', 'faturar'] },
    global: {
      directives: { tooltip: () => {} },
      stubs: {
        ModalView: {
          template:
            '<div><slot name="title"/><slot name="description"/><slot/><slot name="footer"/></div>',
        },
        EntityLink: { props: ['label'], template: '<span>{{ label }}</span>' },
        DropdownMenu: slot,
        DropdownMenuTrigger: slot,
        DropdownMenuContent: slot,
        DropdownMenuItem: slot,
        DropdownMenuSeparator: true,
      },
    },
  })
}

describe('Detalhes da venda', () => {
  it('mantém identificação, garantia, itens, subtotal e desconto zerado', () => {
    const w = montar()
    const texto = w.text().replace(/\s+/g, ' ')
    for (const valor of [
      'VEN_42',
      'Faturado',
      '13/12/2026',
      '03:00:00',
      'Ana',
      'Bruno',
      'PIX',
      '23/12/2026',
      'SSD 240GB',
      '1 produto · 3 unidades',
      '240,00',
      'Subtotal',
      '720,00',
      'Desconto',
      'R$ 0,00',
      'Retirada na loja',
      'Nota 71',
      'Estornar venda',
      'Enviar comprovante',
      'Imprimir cupom',
    ])
      expect(texto).toContain(valor)
    expect(texto).not.toContain('Editar venda')
    expect(texto).not.toContain('Gerar cobrança')
    w.unmount()
  })
  it('mostra pagamento dividido, desconto percentual e total líquido da venda pendente', async () => {
    const w = montar()
    store.venda.status = 'PENDENTE'
    store.venda.desconto = 72
    store.venda.PagamentoVendas.detalhes = [{ metodo: 'PIX' }, { metodo: 'DINHEIRO' }]
    await nextTick()
    for (const valor of [
      'PIX + Dinheiro',
      '10,0%',
      '72,00',
      '648,00',
      'Aguardando faturamento',
      'Editar venda',
      'Faturar',
      'Gerar cobrança',
    ])
      expect(w.text()).toContain(valor)
    expect(w.text()).not.toContain('Estornar venda')
    store.venda.status = 'CANCELADO'
    await nextTick()
    expect(w.text()).not.toContain('Aguardando faturamento')
    w.unmount()
  })
  it('exibe cobranças, lançamentos e vencimento no Financeiro e volta ao resumo ao trocar de venda', async () => {
    const w = montar()
    const abas = w.findAll('button[aria-pressed]')
    const financeiro = w
      .findAll('section')
      .find((s) => s.text().includes('Lançamentos financeiros'))!
    expect(financeiro.isVisible()).toBe(false)
    await abas[1].trigger('click')
    expect(financeiro.isVisible()).toBe(true)
    expect(w.text()).toContain('Banco • PAGO')
    for (const valor of ['Venda VEN_42', 'À vista', '14/12/2026', '720,00', 'Receber'])
      expect(financeiro.text()).toContain(valor)
    store.venda.id++
    await nextTick()
    expect(financeiro.isVisible()).toBe(false)
    w.unmount()
  })
})
