import { beforeEach, describe, expect, it, vi } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useCobrancasFinanceirasStore } from '@/stores/lancamentos/useCobrancas'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import GerarCobranca from './GerarCobranca.vue'
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('vue-toastification', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }),
}))
vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: { gerarCobranca: vi.fn() },
}))
vi.mock('@/composables/useMercadoPagoAccess', async () => {
  const { ref } = await import('vue')
  return {
    useMercadoPagoAccess: () => ({
      ready: ref(true),
      loading: ref(false),
      failed: ref(false),
      refresh: vi.fn(),
    }),
  }
})
beforeEach(() => {
  setActivePinia(createPinia())
  vi.mocked(LancamentosRepository.gerarCobranca)
    .mockReset()
    .mockResolvedValue({ data: { paymentLink: 'https://example.invalid/qa' } })
})
describe('Cobrança do cliente enviada ao gateway', () => {
  it.each(['PIX', 'LINK', 'BOLETO'] as const)(
    'envia o cliente do perfil e o valor monetário correto em %s',
    async (tipo) => {
      const pinia = createPinia()
      setActivePinia(pinia)
      const wrapper = shallowMount(GerarCobranca, {
        global: { plugins: [pinia], renderStubDefaultSlot: true },
      })
      const store = useCobrancasFinanceirasStore()
      store.openSave(undefined, 28)
      await flushPromises()
      store.form.tipo = tipo
      store.form.valor = '1.250,50'
      store.form.vencimento = new Date(Date.now() + 72 * 60 * 60 * 1000)
      await (wrapper.vm as any).gerarCobrancaLancamento()
      expect(LancamentosRepository.gerarCobranca).toHaveBeenCalledWith(
        tipo,
        1250.5,
        'mercadopago',
        28,
        undefined,
      )
      expect(store.form.linkExists).toBe(true)
      ;(wrapper.vm as any).gerarOutra()
      expect(store.form.clienteId).toBe(28)
      expect(store.form.gateway).toBe('mercadopago')
      store.form.valor = '79,90'
      store.form.vencimento = new Date(Date.now() + 72 * 60 * 60 * 1000)
      await (wrapper.vm as any).gerarCobrancaLancamento()
      expect(LancamentosRepository.gerarCobranca).toHaveBeenLastCalledWith(
        'PIX',
        79.9,
        'mercadopago',
        28,
        undefined,
      )
      wrapper.unmount()
    },
  )
})
