import { DOMWrapper, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Vinculo from './VinculoCartaoLancamento.vue'
import { PlanejamentoFinanceiroRepository as repo } from '@/repositories/planejamento-financeiro-repository'
vi.mock('@/repositories/planejamento-financeiro-repository', () => ({
  PlanejamentoFinanceiroRepository: {
    vinculo: vi.fn(),
    cartoes: vi.fn(),
    vincular: vi.fn(),
    desvincular: vi.fn(),
    recalcularVinculo: vi.fn(),
  },
}))
vi.mock('@/stores/ui/uiStore', () => ({
  useUiStore: () => ({
    permissoes: { financeiro: { visualizar: true, painel: true } },
    visibleMenuKeys: null,
    hiddenSubmenuKeys: [],
    appModules: {},
  }),
}))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn() }) }))
const info = {
  id: 42,
  descricao: 'Compra única',
  valorTotal: 75.22,
  dataLancamento: '2026-12-01',
  numeroParcelas: 1,
  podeVincular: true,
  motivo: null,
  cartao: null,
  faturas: [],
  podeDesvincular: false,
}
const card = {
  id: 7,
  nome: 'Sicoob',
  bandeira: 'Mastercard',
  final: '1234',
  cor: '#008060',
  ativo: true,
  limite: 1000,
  utilizado: 75.22,
  disponivel: 924.78,
  diaFechamento: 5,
  diaVencimento: 12,
  diasLembrete: 3,
  lembrarVencimento: true,
  contaPagamentoId: 1,
  faturas: [],
}
const modal = {
  props: ['open'],
  template: '<section v-if="open" data-modal><slot /><slot name="footer" /></section>',
}
const wrappers: ReturnType<typeof mount>[] = []
function render(tipo = 'DESPESA') {
  const w = mount(Vinculo, {
    props: { lancamento: { id: 42, tipo: tipo as any, origemSistema: 'MANUAL', parcelas: [] } },
    global: { stubs: { ModalView: modal } },
  })
  wrappers.push(w)
  return w
}
const button = (w: ReturnType<typeof mount>, label: string) =>
  w.findAll('button').find((b) => b.text() === label)!
beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(repo.vinculo).mockResolvedValue(info)
  vi.mocked(repo.cartoes).mockResolvedValue([card])
  vi.mocked(repo.vincular).mockResolvedValue(undefined)
  vi.mocked(repo.desvincular).mockResolvedValue({} as any)
})
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))
describe('Vínculo rápido de cartão', () => {
  it('consulta somente ao abrir, permite buscar o cartão e vincula a compra única', async () => {
    const w = render()
    expect(repo.vinculo).not.toHaveBeenCalled()
    expect(repo.cartoes).not.toHaveBeenCalled()
    await button(w, 'Vincular cartão').trigger('click')
    await flushPromises()
    expect(repo.vinculo).toHaveBeenCalledWith(42)
    expect(w.text()).toContain('Compra única')
    await w.get('#buscar-cartao-vinculo').setValue('inexistente')
    expect(w.text()).toContain('Nenhum cartão encontrado')
    await w.get('#buscar-cartao-vinculo').setValue('1234')
    await w.get('button[aria-pressed="false"]').trigger('click')
    await button(w, 'Vincular à fatura').trigger('click')
    await flushPromises()
    expect(repo.vincular).toHaveBeenCalledWith(42, 7)
    expect(w.emitted('updated')).toHaveLength(1)
    expect(w.find('[data-modal]').exists()).toBe(false)
  })
  it('mostra o vínculo atual e desvincula sem criar outro pagamento', async () => {
    vi.mocked(repo.vinculo).mockResolvedValue({
      ...info,
      podeVincular: false,
      cartao: card,
      podeDesvincular: true,
      faturas: [{ id: 3, referencia: '2026-12', vencimento: '2026-12-12', paga: false }],
    })
    const w = render()
    await button(w, 'Vincular cartão').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('Sicoob')
    await button(w, 'Desvincular').trigger('click')
    await flushPromises()
    expect(repo.desvincular).toHaveBeenCalledWith(42)
    expect(repo.vincular).not.toHaveBeenCalled()
    expect(w.emitted('updated')).toHaveLength(1)
  })
  it('recalcula um vínculo antigo e atualiza a listagem sem registrar pagamento', async () => {
    vi.mocked(repo.vinculo).mockResolvedValue({
      ...info,
      podeVincular: false,
      cartao: card,
      podeDesvincular: true,
    })
    vi.mocked(repo.recalcularVinculo).mockResolvedValue(undefined)
    const w = render()
    await button(w, 'Vincular cartão').trigger('click')
    await flushPromises()
    await button(w, 'Recalcular faturas').trigger('click')
    await flushPromises()
    expect(repo.recalcularVinculo).toHaveBeenCalledWith(42)
    expect(w.emitted('updated')).toHaveLength(1)
    expect(repo.desvincular).not.toHaveBeenCalled()
  })
  it('explica o impedimento de uma compra paga e não oferece um novo vínculo', async () => {
    vi.mocked(repo.vinculo).mockResolvedValue({
      ...info,
      podeVincular: false,
      motivo: 'Esta despesa já está totalmente paga.',
    })
    const w = render()
    await button(w, 'Vincular cartão').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('totalmente paga')
    expect(button(w, 'Vincular à fatura')).toBeUndefined()
    expect(repo.vincular).not.toHaveBeenCalled()
  })
  it('permite vincular o saldo de um parcelamento já parcialmente pago', async () => {
    vi.mocked(repo.vinculo).mockResolvedValue({ ...info, numeroParcelas: 3, parcelasPendentes: 2, valorTotal: 300, valorPendente: 200 })
    const w = render()
    await button(w, 'Vincular cartão').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('2 pendentes de 3 parcelas')
    expect(w.text()).toContain('200,00')
    expect(w.text()).toContain('parcelas já pagas são preservadas')
    await w.get('button[aria-pressed="false"]').trigger('click')
    await button(w, 'Vincular à fatura').trigger('click')
    await flushPromises()
    expect(repo.vincular).toHaveBeenCalledWith(42, 7)
  })
  it('preserva seleção e erro para repetir após falha e impede envios simultâneos', async () => {
    let reject!: (e: unknown) => void
    vi.mocked(repo.vincular).mockImplementationOnce(
      () =>
        new Promise((_r, no) => {
          reject = no
        }),
    )
    const w = render()
    await button(w, 'Vincular cartão').trigger('click')
    await flushPromises()
    await w.get('button[aria-pressed="false"]').trigger('click')
    await button(w, 'Vincular à fatura').trigger('click')
    await button(w, 'Vinculando…').trigger('click')
    expect(repo.vincular).toHaveBeenCalledOnce()
    reject({ response: { data: { message: 'Falha de conexão' } } })
    await flushPromises()
    expect(w.get('[role="alert"]').text()).toContain('Falha de conexão')
    expect(w.get('button[aria-pressed="true"]').text()).toContain('Sicoob')
    await button(w, 'Vincular à fatura').trigger('click')
    await flushPromises()
    expect(repo.vincular).toHaveBeenCalledTimes(2)
  })
  it('não monta controles em receitas ou registros gerenciados por caixinhas', async () => {
    const w = render('RECEITA')
    expect(w.find('button').exists()).toBe(false)
    await w.setProps({
      lancamento: { id: 42, tipo: 'DESPESA', origemSistema: 'CAIXINHA', parcelas: [] },
    })
    expect(w.find('button').exists()).toBe(false)
    expect(repo.vinculo).not.toHaveBeenCalled()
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

it.each([true, false])('exige a decisão no aviso de limite e só repete o vínculo ao confirmar (%s)', async (confirmar) => {
  vi.mocked(repo.vincular).mockRejectedValueOnce(limiteWarning).mockResolvedValueOnce({})
  const w = render()
  await button(w, 'Vincular cartão').trigger('click')
  await flushPromises()
  await w.get('button[aria-pressed="false"]').trigger('click')
  await button(w, 'Vincular à fatura').trigger('click')
  await flushPromises()
  expect(repo.vincular).toHaveBeenCalledOnce()
  expect(document.body.querySelector('[role="alertdialog"]')?.textContent).toContain('Limite do cartão excedido')
  await dialogButton(confirmar ? 'Lançar mesmo assim' : 'Voltar e ajustar').trigger('click')
  await flushPromises()
  if (confirmar) {
    expect(repo.vincular).toHaveBeenLastCalledWith(42, 7, 'a'.repeat(64))
    expect(w.emitted('updated')).toHaveLength(1)
  } else {
    expect(repo.vincular).toHaveBeenCalledOnce()
    expect(w.emitted('updated')).toBeUndefined()
    expect(button(w, 'Vincular à fatura').attributes('disabled')).toBeUndefined()
  }
})
