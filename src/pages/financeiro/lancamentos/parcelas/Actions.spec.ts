import { useUiStore } from '@/stores/ui/uiStore'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { useCobrancasFinanceirasStore } from '@/stores/lancamentos/useCobrancas'
import { financialDatePayload } from '@/utils/financialDate'
import { LancamentosRepository as repo } from '@/repositories/lancamento-repository'
import Actions from './Actions.vue'
import type { ParcelaListing } from './columns'
import ExportarComprovanteQuitacao from '../modais/ExportarComprovanteQuitacao.vue'

const mocks = vi.hoisted(() => ({ confirm: vi.fn(), success: vi.fn(), error: vi.fn() }))
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm: mocks.confirm }) }))
vi.mock('vue-toastification', () => ({
  useToast: () => ({ success: mocks.success, error: mocks.error, info: vi.fn() }),
}))
vi.mock('../modais/ExportarComprovanteQuitacao.vue', () => ({ default: { props: ['open', 'lancamentoId', 'parcelaId', 'descricao'], template: '<div data-comprovante />' } }))
vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: {
    estornarParcela: vi.fn(),
    deletarParcela: vi.fn(),
    atualizarIgnoradoParcela: vi.fn(),
  },
}))
enableAutoUnmount(afterEach)
beforeEach(() => {
  setActivePinia(createPinia())
  useUiStore().usuarioLogged = { permissao: 'root' } as any
  vi.clearAllMocks()
  mocks.confirm.mockResolvedValue(true)
})
const row: ParcelaListing = {
  modalidade: 'PARCELADO',
  id: 81,
  lancamentoId: 12,
  descricao: 'Contrato',
  descricaoParcela: null,
  numero: 3,
  totalParcelas: 10,
  valor: 50,
  tipo: 'RECEITA',
  status: 'PENDENTE',
  pago: false,
  vencimento: '2026-12-25T03:00:00Z',
  dataPagamento: null,
  categoriaId: 1,
  categoria: { id: 1, nome: 'Serviços' },
  ignorado: false,
  ignoradoParcela: false,
  contaFinanceira: null,
  contasFinanceiroId: 9,
  clienteId: 18,
  CobrancasFinanceiras: [],
}
function render(extra: Partial<ParcelaListing> = {}) {
  return mount(Actions, {
    attachTo: document.body,
    props: { data: { ...row, ...extra } },
    global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
  })
}
async function openMenu(wrapper: ReturnType<typeof render>) {
  await wrapper.get('button[aria-haspopup="menu"]').trigger('keydown', { key: 'Enter' })
  await flushPromises()
}
const items = () => Array.from(document.querySelectorAll('[role="menuitem"]'))
async function select(label: string) {
  const item = items().find((node) => node.textContent?.trim() === label)
  expect(item, label).toBeDefined()
  await new DOMWrapper(item!).trigger('click')
  await flushPromises()
}

it('abre efetivação pelo ID da parcela com conta e vínculo do cartão', async () => {
  const fatura = { referencia: '2026-12', paga: false }
  const wrapper = render({ cartaoVinculo: { fatura } })
  await openMenu(wrapper)
  const labels = items().map((node) => node.textContent?.trim())
  expect(labels).toEqual(
    expect.arrayContaining([
      'Efetivar parcela',
      'Editar parcela',
      'Excluir parcela',
      'Gerar cobrança',
      'Gerenciar lançamento',
    ]),
  )
  expect(labels).not.toContain('Estornar parcela')
  expect(labels).not.toContain('Exportar comprovante de quitação')
  await select('Efetivar parcela')
  expect(useLancamentosStore()).toMatchObject({
    idMutation: 81,
    openModalEfetivar: true,
    valorParcelaEfetivar: 50,
    contaFinanceiraParcelaEfetivar: 9,
    cartaoParcelaEfetivar: fatura,
  })
})

it('oferece comprovante somente para parcela quitada e mantém a identificação após fechar o menu', async () => {
  const wrapper = render({ pago: true, status: 'PAGO' })
  await openMenu(wrapper)
  await select('Exportar comprovante de quitação')
  expect(wrapper.findComponent(ExportarComprovanteQuitacao).props()).toMatchObject({
    open: true, lancamentoId: 12, parcelaId: 81, descricao: 'Contrato',
  })
})

it('edita somente a parcela atual, com o dia e o flag individual preservados', async () => {
  const wrapper = render({ ignorado: true, ignoradoParcela: false })
  await openMenu(wrapper)
  await select('Editar parcela')
  const store = useLancamentosStore()
  expect(store.idMutation).toBe(81)
  expect(store.openModalParcela).toBe(true)
  expect(store.formParcela).toMatchObject({
    valor: 50,
    numero: 3,
    pago: false,
    ignorado: false,
    escopo: 'ATUAL',
  })
  expect(financialDatePayload(store.formParcela.vencimento)).toBe('2026-12-25')
})

it('oferece estorno nas pagas e atualiza a listagem pela parcela', async () => {
  const wrapper = render({ pago: true, status: 'PAGO' })
  const store = useLancamentosStore()
  const before = store.filters.update
  await openMenu(wrapper)
  const labels = items().map((node) => node.textContent?.trim())
  expect(labels).toContain('Estornar parcela')
  for (const label of ['Efetivar parcela', 'Editar parcela', 'Excluir parcela'])
    expect(labels).not.toContain(label)
  await select('Estornar parcela')
  expect(repo.estornarParcela).toHaveBeenCalledExactlyOnceWith(81)
  expect(store.filters.update).not.toBe(before)
})

it('exclui e reativa somente a parcela selecionada', async () => {
  const wrapper = render({ contaFinanceira: 7, contasFinanceiroId: 9 })
  await (wrapper.vm as any).executar('excluir')
  expect(mocks.confirm).toHaveBeenCalledWith(expect.objectContaining({ variant: 'alert-dialog' }))
  expect(repo.deletarParcela).toHaveBeenCalledExactlyOnceWith(81)
  await wrapper.setProps({ data: { ...row, ignorado: true, ignoradoParcela: true } })
  await (wrapper.vm as any).executar('ignorar')
  expect(repo.atualizarIgnoradoParcela).toHaveBeenCalledExactlyOnceWith(81, false)
})

it('cancelar a exclusão individual mantém a parcela e libera a ação', async () => {
  const wrapper = render()
  mocks.confirm.mockResolvedValueOnce(false)
  await (wrapper.vm as any).executar('excluir')
  expect(mocks.confirm).toHaveBeenCalledWith(expect.objectContaining({ variant: 'alert-dialog' }))
  expect(repo.deletarParcela).not.toHaveBeenCalled()
  expect((wrapper.vm as any).busy).toBe(false)
})

it('cancelamento e rejeição do servidor não atualizam a listagem', async () => {
  const wrapper = render({ pago: true, status: 'PAGO' })
  const store = useLancamentosStore()
  const before = store.filters.update
  mocks.confirm.mockResolvedValueOnce(false)
  await (wrapper.vm as any).executar('estornar')
  expect(mocks.confirm).toHaveBeenCalledWith(expect.objectContaining({ variant: 'alert-dialog' }))
  expect(repo.estornarParcela).not.toHaveBeenCalled()
  vi.mocked(repo.estornarParcela).mockRejectedValueOnce({
    isAxiosError: true,
    response: { data: { message: 'Estorno bloqueado pelo cartão' } },
  })
  await (wrapper.vm as any).executar('estornar')
  expect(mocks.error).toHaveBeenCalledWith('Estorno bloqueado pelo cartão')
  expect(store.filters.update).toBe(before)
  expect((wrapper.vm as any).busy).toBe(false)
})

it('gera cobrança vinculada à parcela com o cliente correspondente', async () => {
  const wrapper = render()
  await openMenu(wrapper)
  await select('Gerar cobrança')
  expect(useCobrancasFinanceirasStore()).toMatchObject({
    openModal: true,
    vinculoCobranca: { id: 81, tipo: 'parcela', valor: 50 },
    form: { clienteId: 18 },
  })
})

it('mostra a cobrança existente e impede gerar outra', async () => {
  const wrapper = render({
    CobrancasFinanceiras: [{ id: 91, externalLink: 'https://example.com/cobranca' }],
  })
  await openMenu(wrapper)
  expect(items().map((node) => node.textContent?.trim())).toContain('Abrir cobrança')
  expect(items().map((node) => node.textContent?.trim())).not.toContain('Gerar cobrança')
  expect(
    document.querySelector('a[href="https://example.com/cobranca"]')?.getAttribute('rel'),
  ).toBe('noopener noreferrer')
})

it('perfil de consulta não oferece alteração, quitação, estorno ou exclusão', async () => {
  useUiStore().usuarioLogged = { permissao: 'admin', perfilPersonalizado: true, permissoesEfetivas: ['financeiro:visualizar'] } as any
  const wrapper=render()
  await openMenu(wrapper)
  const labels=items().map(node=>node.textContent?.trim())
  expect(labels).toEqual(['Gerenciar lançamento'])
  ;(wrapper.vm as any).efetivar()
  ;(wrapper.vm as any).editar()
  await (wrapper.vm as any).executar('excluir')
  expect(useLancamentosStore().openModalEfetivar).toBe(false)
  expect(repo.deletarParcela).not.toHaveBeenCalled()
})
