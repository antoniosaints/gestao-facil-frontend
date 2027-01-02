import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { LancamentosRepository as repo } from '@/repositories/lancamento-repository'
import { provideParcelasLote } from './useParcelasLote'
import type { ParcelaListing } from './columns'
const mocks = vi.hoisted(() => ({
  confirm: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
}))
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm: mocks.confirm }) }))
vi.mock('vue-toastification', () => ({ useToast: () => mocks }))
vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: {
    deletarMultiplasParcelas: vi.fn(),
    estornarMultiplasParcelas: vi.fn(),
    atualizarIgnoradoMultiplasParcelas: vi.fn(),
  },
}))
enableAutoUnmount(afterEach)
beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  mocks.confirm.mockResolvedValue(true)
})
function setup() {
  let lote!: ReturnType<typeof provideParcelasLote>
  mount(
    defineComponent({
      setup() {
        lote = provideParcelasLote()
        return () => h('div')
      },
    }),
  )
  return lote
}
const row = (id: number, extra: Partial<ParcelaListing> = {}): ParcelaListing => ({
  modalidade: 'PARCELADO',
  id,
  lancamentoId: 12,
  descricao: 'Contrato',
  descricaoParcela: null,
  numero: id - 80,
  totalParcelas: 10,
  tipo: 'RECEITA',
  status: 'PENDENTE',
  pago: false,
  valor: 50,
  vencimento: '2026-12-10',
  dataPagamento: null,
  ignorado: false,
  categoriaId: 1,
  categoria: { id: 1, nome: 'Serviços' },
  ...extra,
})

it('mantém seleção de parcelas entre páginas sem usar IDs dos lançamentos', () => {
  const lote = setup()
  useLancamentosStore().addSelectedId(12)
  lote.marcarPagina([row(81), row(82)], true)
  lote.atualizarVisiveis([row(83)])
  lote.marcar(row(83), true)
  expect(lote.total.value).toBe(3)
  expect(lote.valor.value).toBe(150)
  lote.marcarPagina([row(81), row(82)], false)
  expect(lote.selecionadas.value.map((row) => row.id)).toEqual([83])
  expect(useLancamentosStore().selectedIds).toEqual([12])
})

it('envia o lote completo para o backend e mostra motivo e descrição das parcelas puladas', async () => {
  const lote = setup()
  lote.marcarPagina([row(81), row(82), row(83, { pago: true })], true)
  vi.mocked(repo.deletarMultiplasParcelas).mockResolvedValue({
    status: 200,
    message: 'Processado',
    data: {
      excluidas: 1,
      ignoradas: [
        { id: 81, motivo: 'O lançamento deve manter ao menos uma parcela.' },
        { id: 83, motivo: 'Parcela paga.' },
      ],
    },
  })
  const before = useLancamentosStore().filters.update
  await lote.executar('excluir')
  expect(mocks.confirm).toHaveBeenCalledWith(expect.objectContaining({ variant: 'alert-dialog' }))
  expect(repo.deletarMultiplasParcelas).toHaveBeenCalledExactlyOnceWith([81, 82, 83])
  expect(lote.resultado.value).toMatchObject({
    atualizadas: 1,
    ignoradas: [
      { id: 81, descricao: 'Contrato · Parcela 1' },
      { id: 83, descricao: 'Contrato · Parcela 3' },
    ],
  })
  expect(lote.total.value).toBe(0)
  expect(useLancamentosStore().filters.update).not.toBe(before)
  expect(mocks.warning).toHaveBeenCalled()
})

it('cancelar a exclusão em lote preserva todas as parcelas selecionadas', async () => {
  const lote = setup()
  lote.marcarPagina([row(81), row(82)], true)
  mocks.confirm.mockResolvedValueOnce(false)
  await lote.executar('excluir')
  expect(mocks.confirm).toHaveBeenCalledWith(expect.objectContaining({ variant: 'alert-dialog' }))
  expect(repo.deletarMultiplasParcelas).not.toHaveBeenCalled()
  expect(lote.selecionadas.value.map((row) => row.id)).toEqual([81, 82])
  expect(lote.processando.value).toBe(false)
})

it('erro global mantém a seleção; cancelar não envia o lote', async () => {
  const lote = setup()
  lote.marcar(row(81), true)
  mocks.confirm.mockResolvedValueOnce(false)
  await lote.executar('ignorar')
  expect(repo.atualizarIgnoradoMultiplasParcelas).not.toHaveBeenCalled()
  vi.mocked(repo.atualizarIgnoradoMultiplasParcelas).mockRejectedValueOnce({
    isAxiosError: true,
    response: { data: { message: 'Falha na validação' } },
  })
  await lote.executar('ignorar')
  expect(lote.total.value).toBe(1)
  expect(lote.processando.value).toBe(false)
  expect(mocks.error).toHaveBeenCalledWith('Falha na validação')
})

it('congela as parcelas do formulário e atualiza seleção com resultados da efetivação', () => {
  const lote = setup()
  lote.marcarPagina(
    [row(81, { contaFinanceira: 7, contasFinanceiroId: 9 }), row(82, { pago: true, contaFinanceira: 7, contasFinanceiroId: 9 })],
    true,
  )
  lote.abrirEfetivar()
  expect(lote.idsEfetivar.value).toEqual([81, 82])
  expect(lote.contaPadrao.value).toBe(9)
  expect(lote.processando.value).toBe(true)
  lote.marcar(row(83), true)
  expect(lote.total.value).toBe(2)
  lote.efetivadas({ efetivadas: 1, ignoradas: [{ id: 82, motivo: 'Já paga' }] })
  expect(lote.resultado.value?.atualizadas).toBe(1)
  expect(lote.resultado.value?.ignoradas[0].id).toBe(82)
  expect(lote.total.value).toBe(0)
})

it('atualiza snapshots visíveis e impede duas operações simultâneas', async () => {
  const lote = setup()
  lote.marcar(row(81), true)
  lote.atualizarVisiveis([row(81, { pago: true, valor: 80 })])
  expect(lote.pagas.value).toBe(1)
  expect(lote.valor.value).toBe(80)
  let resolve: (value: boolean) => void = () => {}
  mocks.confirm.mockImplementationOnce(
    () =>
      new Promise((done) => {
        resolve = done
      }),
  )
  vi.mocked(repo.estornarMultiplasParcelas).mockResolvedValue({
    status: 200,
    message: 'OK',
    data: { estornadas: 1, ignoradas: [] },
  })
  const pending = lote.executar('estornar')
  await lote.executar('estornar')
  expect(mocks.confirm).toHaveBeenCalledTimes(1)
  expect(mocks.confirm).toHaveBeenCalledWith(expect.objectContaining({ variant: 'alert-dialog', message: expect.stringContaining('1 parcelas selecionadas') }))
  expect(repo.estornarMultiplasParcelas).not.toHaveBeenCalled()
  resolve(true)
  await pending
  expect(repo.estornarMultiplasParcelas).toHaveBeenCalledExactlyOnceWith([81])
})

it('um lote inteiro pulado mostra zero alterações e mantém os motivos disponíveis', async () => {
  const lote = setup()
  lote.marcar(row(81), true)
  vi.mocked(repo.atualizarIgnoradoMultiplasParcelas).mockResolvedValue({
    message: 'Processado',
    data: {
      atualizadas: 0,
      ignorado: true,
      ignoradas: [{ id: 81, motivo: 'Movimentação protegida.' }],
    },
  })
  await lote.executar('ignorar')
  expect(repo.atualizarIgnoradoMultiplasParcelas).toHaveBeenCalledExactlyOnceWith([81], true)
  expect(lote.resultado.value).toMatchObject({
    atualizadas: 0,
    ignoradas: [{ id: 81, motivo: 'Movimentação protegida.' }],
  })
  expect(mocks.success).not.toHaveBeenCalled()
})
