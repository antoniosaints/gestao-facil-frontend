import { beforeEach, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({
  confirm: vi.fn(),
  estornar: vi.fn(),
  remove: vi.fn(),
  update: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}))
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm: mocks.confirm }) }))
vi.mock('@/repositories/venda-repository', () => ({
  VendaRepository: { estornar: mocks.estornar, remove: mocks.remove },
}))
vi.mock('@/stores/vendas/useVenda', () => ({
  useVendasStore: () => ({ updateTable: mocks.update }),
}))
vi.mock('vue-toastification', () => ({ useToast: () => mocks }))
import { estornarVenda, estornarVendasEmMassa, excluirVendasEmMassa } from './ActionsVendas'
beforeEach(() => {
  vi.clearAllMocks()
  mocks.confirm.mockResolvedValue(false)
  mocks.estornar.mockResolvedValue({})
})

it('exclusão em massa cancela sem remover e mantém os IDs das vendas elegíveis após confirmar', async () => {
  const rows = [{ id: 21, status: 'PENDENTE' }, { id: 22, status: 'FATURADO' }]
  expect(await excluirVendasEmMassa(rows as any)).toBe(false)
  expect(mocks.confirm).toHaveBeenCalledWith(expect.objectContaining({
    variant: 'alert-dialog', message: expect.stringContaining('1 venda(s) faturada(s) serão ignoradas'),
  }))
  expect(mocks.remove).not.toHaveBeenCalled()
  let decidir!: (value: boolean) => void
  mocks.confirm.mockImplementationOnce(() => new Promise<boolean>((resolve) => { decidir = resolve }))
  const pending = excluirVendasEmMassa(rows as any)
  rows[0].id = 99
  decidir(true)
  expect(await pending).toBe(true)
  expect(mocks.remove).toHaveBeenCalledExactlyOnceWith(21)
})

it('o estorno individual só envia depois de confirmar o AlertDialog e bloqueia duplicação', async () => {
  await estornarVenda(1)
  expect(mocks.confirm).toHaveBeenCalledWith(expect.objectContaining({ variant: 'alert-dialog' }))
  expect(mocks.estornar).not.toHaveBeenCalled()
  let decidir!: (value: boolean) => void
  mocks.confirm.mockImplementationOnce(
    () =>
      new Promise<boolean>((resolve) => {
        decidir = resolve
      }),
  )
  const pending = estornarVenda(1)
  await estornarVenda(1)
  expect(mocks.confirm).toHaveBeenCalledTimes(2)
  decidir(true)
  await pending
  expect(mocks.estornar).toHaveBeenCalledExactlyOnceWith(1)
})

it('o lote confirma elegíveis e ignoradas, mantém os IDs aprovados e preserva resultados parciais', async () => {
  const rows = [
    { id: 11, status: 'FATURADO' },
    { id: 12, status: 'FATURADO' },
    { id: 13, status: 'PENDENTE' },
  ]
  expect(await estornarVendasEmMassa(rows as any)).toBe(false)
  expect(mocks.confirm).toHaveBeenCalledWith(
    expect.objectContaining({
      variant: 'alert-dialog',
      message: expect.stringContaining('2 venda(s) faturada(s)'),
    }),
  )
  expect(mocks.estornar).not.toHaveBeenCalled()
  expect(mocks.update).not.toHaveBeenCalled()
  let decidir!: (value: boolean) => void
  mocks.confirm.mockImplementationOnce(
    () =>
      new Promise<boolean>((resolve) => {
        decidir = resolve
      }),
  )
  mocks.estornar.mockRejectedValueOnce(new Error('Venda protegida'))
  const pending = estornarVendasEmMassa(rows as any)
  rows[0].id = 99
  decidir(true)
  expect(await pending).toBe(true)
  expect(mocks.estornar.mock.calls.map(([id]) => id)).toEqual([11, 12])
  expect(mocks.update).toHaveBeenCalledTimes(1)
  expect(mocks.success).toHaveBeenCalledWith(expect.stringContaining('1 venda'))
})
