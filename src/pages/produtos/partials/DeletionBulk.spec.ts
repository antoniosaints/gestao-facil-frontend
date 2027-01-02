import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, shallowMount } from '@vue/test-utils'
const mocks = vi.hoisted(() => ({
  confirm: vi.fn(), removeProduct: vi.fn(), removeCategory: vi.fn(),
  store: { selectedIds: [11, 12], selectedCategoriaIds: [21, 22], filters: { listingMode: 'base' }, updateTable: vi.fn() },
}))
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm: mocks.confirm }) }))
vi.mock('@/stores/produtos/useProduto', () => ({ useProdutoStore: () => mocks.store }))
vi.mock('@/repositories/produto-repository', () => ({
  ProdutoRepository: { remove: mocks.removeProduct },
  ProdutoCategoriaRepository: { remove: mocks.removeCategory },
}))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))
import Products from './BulkActionsProdutos.vue'
import Categories from '../categorias/tabela/BulkActionsCategorias.vue'

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.clearAllMocks()
  mocks.confirm.mockResolvedValue(false)
  mocks.store.selectedIds = [11, 12]
  mocks.store.selectedCategoriaIds = [21, 22]
})
describe.each([
  { name: 'produtos', component: Products, key: 'selectedIds' as const, remove: mocks.removeProduct, ids: [11, 12] },
  { name: 'categorias', component: Categories, key: 'selectedCategoriaIds' as const, remove: mocks.removeCategory, ids: [21, 22] },
])('exclusão de $name em lote', ({ component, key, remove, ids }) => {
  it('cancelar preserva a seleção sem excluir nem atualizar a tabela', async () => {
    const wrapper = shallowMount(component)
    await (wrapper.vm as any).excluirEmLote()
    expect(mocks.confirm).toHaveBeenCalledWith(expect.objectContaining({ variant: 'alert-dialog' }))
    expect(remove).not.toHaveBeenCalled()
    expect(mocks.store[key]).toEqual(ids)
    expect(mocks.store.updateTable).not.toHaveBeenCalled()
    expect((wrapper.vm as any).loading).toBe(false)
  })
  it('bloqueia repetição e exclui apenas os IDs informados antes de confirmar', async () => {
    let decidir!: (value: boolean) => void
    mocks.confirm.mockImplementationOnce(() => new Promise<boolean>((resolve) => { decidir = resolve }))
    const wrapper = shallowMount(component)
    const pending = (wrapper.vm as any).excluirEmLote()
    await (wrapper.vm as any).excluirEmLote()
    expect(mocks.confirm).toHaveBeenCalledTimes(1)
    expect(remove).not.toHaveBeenCalled()
    mocks.store[key] = [99]
    decidir(true)
    await pending
    expect(remove.mock.calls.map(([id]) => id)).toEqual(ids)
    expect(mocks.store.updateTable).toHaveBeenCalledOnce()
  })
})
