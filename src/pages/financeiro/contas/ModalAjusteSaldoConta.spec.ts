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
    global: {
      stubs: {
        ModalView: { template: '<div><slot /><slot name="footer" /></div>' },
        Calendarpicker: true,
      },
    },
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
      await wrapper
        .findAll('button')
        .find((b) => b.text() === 'Confirmar ajuste')!
        .trigger('click')
      expect(LancamentosRepository.ajustarSaldoContaFinanceira).not.toHaveBeenCalled()
      return
    }
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Confirmar ajuste')!
      .trigger('click')
    expect(LancamentosRepository.ajustarSaldoContaFinanceira).toHaveBeenCalledWith(
      expect.objectContaining({ contaFinanceiraId: 7, saldoInformado: numeric }),
    )
  })
})

describe('Prévia do ajuste de saldo', () => {
  it.each([
    ['1234,57', '1.234,57', 'Receita de ajuste', '+ R$ 0,01'],
    ['880', '880,00', 'Despesa de ajuste', '− R$ 354,56'],
    ['0', '0,00', 'Despesa de ajuste', '− R$ 1.234,56'],
  ])('compara o saldo com %s antes de confirmar', async (valor, novo, efeito, diferenca) => {
    const wrapper = await setup()
    await wrapper.get('#saldo-real-informado').setValue(valor)
    await flushPromises()
    const previa = wrapper.get('[aria-label="Prévia do ajuste"]').text().replace(/\s+/g, ' ')
    for (const dado of ['R$ 1.234,56', 'R$ ' + novo, efeito, diferenca]) {
      expect(previa).toContain(dado)
    }
    expect(LancamentosRepository.ajustarSaldoContaFinanceira).not.toHaveBeenCalled()
  })

  it('distingue o campo vazio de um ajuste para zero', async () => {
    const wrapper = await setup()
    const confirmar = wrapper.findAll('button').find((b) => b.text() === 'Confirmar ajuste')!
    expect(confirmar.element.disabled).toBe(true)
    const campo = wrapper.get('#saldo-real-informado')
    await campo.setValue('')
    await flushPromises()
    expect(wrapper.text()).toContain('Informe o saldo para ver a diferença')
    expect(confirmar.element.disabled).toBe(true)
    await campo.setValue('0')
    await flushPromises()
    expect(confirmar.element.disabled).toBe(false)
  })

  it('no modo interno mostra a diferença sem gerar receita ou enviar os campos ocultos', async () => {
    const wrapper = await setup()
    await wrapper.get('#saldo-real-informado').setValue('1300')
    await wrapper.get('#descricao-ajuste').setValue('Conferência')
    await wrapper.get('input[value="AJUSTE_INTERNO"]').setValue()
    await flushPromises()
    expect(wrapper.text()).not.toContain('Receita de ajuste')
    expect(wrapper.text()).toContain('sem criar um lançamento financeiro')
    expect(wrapper.find('#descricao-ajuste').exists()).toBe(false)
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Confirmar ajuste')!
      .trigger('click')
    expect(LancamentosRepository.ajustarSaldoContaFinanceira).toHaveBeenCalledWith({
      contaFinanceiraId: 7,
      saldoInformado: 1300,
      modo: 'AJUSTE_INTERNO',
      data: undefined,
      descricao: undefined,
    })
  })

  it('não oferece ajuste com saldo desatualizado se a consulta falhar', async () => {
    const wrapper = await setup()
    vi.mocked(LancamentosRepository.getContaFinanceiraSaldoAtual).mockRejectedValueOnce(
      new Error('offline'),
    )
    await wrapper.setProps({ open: false })
    await wrapper.setProps({ open: true })
    await flushPromises()
    expect(wrapper.find('#saldo-real-informado').exists()).toBe(false)
    expect(wrapper.get('[role="alert"]').text()).toContain('Não foi possível')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Tentar novamente')!
      .trigger('click')
    await flushPromises()
    expect(wrapper.get('#saldo-real-informado').element).toHaveProperty('value', '1.234,56')
  })
})
