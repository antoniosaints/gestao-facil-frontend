import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, shallowMount } from '@vue/test-utils'
const mocks = vi.hoisted(() => ({
  confirm: vi.fn(),
  estornar: vi.fn(),
  remove: vi.fn(),
  update: vi.fn(),
  success: vi.fn(),
  info: vi.fn(),
  error: vi.fn(),
  selectedIds: [1, 2, 3],
}))
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm: mocks.confirm }) }))
vi.mock('@/repositories/os-repository', () => ({
  OrdensServicoRepository: { estornar: mocks.estornar, remove: mocks.remove },
}))
vi.mock('@/stores/servicos/useOrdensServicos', () => ({
  useOrdemServicoStore: () => ({ selectedIds: mocks.selectedIds, updateTable: mocks.update }),
}))
vi.mock('vue-toastification', () => ({ useToast: () => mocks }))
import BulkActionsOs from './BulkActionsOs.vue'
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.clearAllMocks()
  mocks.confirm.mockResolvedValue(false)
  mocks.estornar.mockResolvedValue({})
})

it('exclusão em lote confirma apenas as OS permitidas e cancelar não remove nenhuma', async () => {
  const { wrapper } = render()
  await (wrapper.vm as any).excluir()
  expect(mocks.confirm).toHaveBeenCalledWith(expect.objectContaining({
    variant: 'alert-dialog', message: expect.stringContaining('2 faturada(s) serão ignoradas'),
  }))
  expect(mocks.remove).not.toHaveBeenCalled()
  expect(mocks.update).not.toHaveBeenCalled()
})

it('exclusão em lote não duplica e usa a OS revisada mesmo após atualização da tabela', async () => {
  const { wrapper, rows } = render()
  let decidir!: (value: boolean) => void
  mocks.confirm.mockImplementationOnce(() => new Promise<boolean>((resolve) => { decidir = resolve }))
  const pending = (wrapper.vm as any).excluir()
  await (wrapper.vm as any).excluir()
  expect(mocks.confirm).toHaveBeenCalledTimes(1)
  expect(mocks.remove).not.toHaveBeenCalled()
  rows[2].id = 90
  decidir(true)
  await pending
  expect(mocks.remove).toHaveBeenCalledExactlyOnceWith(3)
})
function render() {
  const rows = [
    { id: 1, status: 'FATURADA' },
    { id: 2, status: 'FATURADA' },
    { id: 3, status: 'ABERTA' },
  ]
  const wrapper = shallowMount(BulkActionsOs, {
    props: {
      table: { getRowModel: () => ({ rows: rows.map((original) => ({ original })) }) } as any,
    },
  })
  return { rows, wrapper }
}
it('cancela o lote sem estornar nem atualizar a seleção', async () => {
  const { wrapper } = render()
  await (wrapper.vm as any).estornar()
  expect(mocks.confirm).toHaveBeenCalledWith(
    expect.objectContaining({
      variant: 'alert-dialog',
      message: expect.stringContaining('2 OS faturada(s)'),
    }),
  )
  expect(mocks.estornar).not.toHaveBeenCalled()
  expect(mocks.update).not.toHaveBeenCalled()
})
it('aguarda confirmação, bloqueia duplicação e usa o snapshot das OS elegíveis', async () => {
  const { wrapper, rows } = render()
  let decidir!: (value: boolean) => void
  mocks.confirm.mockImplementationOnce(
    () =>
      new Promise<boolean>((resolve) => {
        decidir = resolve
      }),
  )
  const pending = (wrapper.vm as any).estornar()
  await (wrapper.vm as any).estornar()
  expect(mocks.confirm).toHaveBeenCalledTimes(1)
  expect(mocks.estornar).not.toHaveBeenCalled()
  rows[0].id = 90
  decidir(true)
  await pending
  expect(mocks.estornar.mock.calls.map(([id]) => id)).toEqual([1, 2])
  expect(mocks.update).toHaveBeenCalledTimes(1)
})
