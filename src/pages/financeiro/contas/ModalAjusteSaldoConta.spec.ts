import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ModalAjusteSaldoConta from './ModalAjusteSaldoConta.vue'
import { LancamentosRepository } from '@/repositories/lancamento-repository'

vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: {
    getContaFinanceiraSaldoAtual: vi.fn(),
    ajustarSaldoContaFinanceira: vi.fn().mockResolvedValue({}),
  },
}))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))
enableAutoUnmount(afterEach)
beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  vi.mocked(LancamentosRepository.getContaFinanceiraSaldoAtual).mockResolvedValue({
    data: { resumo: { saldoAtual: 1234.56, entradasRealizadas: 1234.56, saidasRealizadas: 0 } },
  } as any)
})

async function setup() {
  const wrapper = mount(ModalAjusteSaldoConta, {
    props: { open: false, conta: { id: 7, nome: 'Banco' } as any },
    global: { stubs: {
      ModalView: { template: '<div><slot /></div>' },
      Calendarpicker: true,
    } },
  })
  await wrapper.setProps({ open: true })
  await flushPromises()
  return wrapper
}

describe('Máscara monetária do ajuste de saldo', () => {
  it('carrega o saldo com milhares, centavos e rótulo de moeda', async () => {
    const wrapper = await setup()
    expect(wrapper.get('#saldo-real-informado').element).toHaveProperty('value', '1.234,56')
    expect(wrapper.text()).toContain('R$')
  })

  it.each([
    ['2345,67', '2.345,67', 2345.67],
    ['2345', '2.345', 2345],
    ['0,01', '0,01', 0.01],
    ['0', '0', 0],
    ['1234,567', '1.234,56', 1234.56],
  ])('formata %s e envia o valor numérico correto', async (typed, displayed, numeric) => {
    const wrapper = await setup()
    const input = wrapper.get('#saldo-real-informado')
    await input.setValue(typed)
    await flushPromises()
    expect(input.element).toHaveProperty('value', displayed)
    if (numeric === 1234.56) {
      // Sem diferença de saldo, nenhum ajuste deve ser enviado.
      await wrapper.findAll('button').find(b => b.text() === 'Confirmar ajuste')!.trigger('click')
      expect(LancamentosRepository.ajustarSaldoContaFinanceira).not.toHaveBeenCalled()
      return
    }
    await wrapper.findAll('button').find(b => b.text() === 'Confirmar ajuste')!.trigger('click')
    expect(LancamentosRepository.ajustarSaldoContaFinanceira).toHaveBeenCalledWith(
      expect.objectContaining({ contaFinanceiraId: 7, saldoInformado: numeric }),
    )
  })
})
