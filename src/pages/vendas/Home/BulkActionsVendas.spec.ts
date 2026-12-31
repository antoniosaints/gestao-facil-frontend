import { createPinia, setActivePinia } from 'pinia'
import { useUiStore } from '@/stores/ui/uiStore'
import { afterEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, shallowMount } from '@vue/test-utils'
const reverse = vi.hoisted(() => vi.fn())
vi.mock('@/pages/vendas/ActionsVendas', () => ({
  estornarVendasEmMassa: reverse,
  excluirVendasEmMassa: vi.fn(), faturarVendasEmMassa: vi.fn(),
  gerarCupomPdfVendasEmMassa: vi.fn(), imprimirVendasEmMassa: vi.fn(),
}))
import BulkActionsVendas from './BulkActionsVendas.vue'
enableAutoUnmount(afterEach)
it('bloqueia clique duplicado enquanto confirma e só limpa a seleção quando o lote foi executado', async () => {
  setActivePinia(createPinia())
  useUiStore().usuarioLogged = { permissao: 'root' } as any
  let decidir!: (value: boolean) => void
  reverse.mockImplementationOnce(() => new Promise<boolean>((resolve) => { decidir = resolve }))
  const reset = vi.fn()
  const wrapper = shallowMount(BulkActionsVendas, { props: { table: {
    getSelectedRowModel: () => ({ rows: [{ original: { id: 1, status: 'FATURADO' } }] }),
    resetRowSelection: reset,
  } as any } })
  const pending = (wrapper.vm as any).executar(reverse)
  await (wrapper.vm as any).executar(reverse)
  expect(reverse).toHaveBeenCalledTimes(1)
  expect(reset).not.toHaveBeenCalled()
  decidir(false)
  await pending
  expect(reset).not.toHaveBeenCalled()
  reverse.mockResolvedValueOnce(true)
  await (wrapper.vm as any).executar(reverse)
  expect(reset).toHaveBeenCalledTimes(1)
})
