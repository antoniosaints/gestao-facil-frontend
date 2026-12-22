import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { shallowMount, enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import Actions from './Actions.vue'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { useCobrancasFinanceirasStore } from '@/stores/lancamentos/useCobrancas'

const mocks = vi.hoisted(() => ({ confirm: vi.fn(), success: vi.fn(), error: vi.fn() }))
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm: mocks.confirm }) }))
vi.mock('vue-toastification', () => ({
  useToast: () => ({ success: mocks.success, error: mocks.error }),
}))
vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: { deletarCobranca: vi.fn().mockResolvedValue({}) },
}))
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.clearAllMocks()
  mocks.confirm.mockResolvedValue(true)
})

function render(
  status: 'PENDENTE' | 'EFETIVADO' = 'PENDENTE',
  externalLink: string | null = 'https://example.invalid/checkout',
) {
  const pinia = createPinia()
  const wrapper = shallowMount(Actions, {
    props: {
      data: {
        id: 7,
        idCobranca: 'CCP_example',
        gateway: 'mercadopago',
        externalLink,
        valor: 200,
        status,
      },
    },
    global: { plugins: [pinia], renderStubDefaultSlot: true },
  })
  const item = wrapper
    .findAllComponents(DropdownMenuItem)
    .find((item) => item.text() === 'Excluir')!
  return { wrapper, item, store: useCobrancasFinanceirasStore(pinia) }
}
it('oferece excluir o link pendente, confirma e atualiza a tabela depois da resposta', async () => {
  const { wrapper, item, store } = render()
  expect(item.props('disabled')).toBe(false)
  expect(wrapper.text()).not.toContain('Cancelar')
  await item.trigger('click')
  await flushPromises()
  expect(mocks.confirm).toHaveBeenCalledWith(
    expect.objectContaining({ message: expect.stringContaining('não cancela o checkout') }),
  )
  expect(LancamentosRepository.deletarCobranca).toHaveBeenCalledWith(7)
  expect(store.filters.update).toBe(true)
})
it('permite excluir CCP legado sem URL, sem oferecer visualizar ou cancelar pagamento', async () => {
  const { wrapper, item, store } = render('PENDENTE', null)
  expect(item.props('disabled')).toBe(false)
  expect(wrapper.text()).not.toMatch(/Visualizar|Cancelar/)
  await item.trigger('click')
  await flushPromises()
  expect(LancamentosRepository.deletarCobranca).toHaveBeenCalledWith(7)
  expect(store.filters.update).toBe(true)
})

it('não exclui ao cancelar a confirmação nem libera cobranças efetivadas', async () => {
  mocks.confirm.mockResolvedValue(false)
  const { item } = render()
  await item.trigger('click')
  await flushPromises()
  expect(LancamentosRepository.deletarCobranca).not.toHaveBeenCalled()
  const paid = render('EFETIVADO')
  expect(paid.item.props('disabled')).toBe(true)
  await paid.item.trigger('click')
  await flushPromises()
  expect(LancamentosRepository.deletarCobranca).not.toHaveBeenCalled()
})
