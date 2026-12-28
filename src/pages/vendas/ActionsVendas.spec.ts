import { beforeEach, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({
  confirm: vi.fn(),
  estornar: vi.fn(),
  update: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}))
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm: mocks.confirm }) }))
vi.mock('@/repositories/venda-repository', () => ({
  VendaRepository: { estornar: mocks.estornar },
}))
vi.mock('@/stores/vendas/useVenda', () => ({
  useVendasStore: () => ({ updateTable: mocks.update }),
}))
vi.mock('vue-toastification', () => ({ useToast: () => mocks }))
import { estornarVenda, estornarVendasEmMassa } from './ActionsVendas'
beforeEach(() => {
  vi.clearAllMocks()
  mocks.confirm.mockResolvedValue(false)
  mocks.estornar.mockResolvedValue({})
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
