import { afterEach, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import CartaoVinculadoIndicador from './CartaoVinculadoIndicador.vue'

enableAutoUnmount(afterEach)
const vinculo = (referencia = '2026-12', nome = 'Nubank', final = '1234') => ({
  cartaoVinculo: { fatura: { referencia, paga: false, cartao: { nome, final } } },
})

it('mostra o cartão e a competência somente quando há uma fatura vinculada', async () => {
  const wrapper = mount(CartaoVinculadoIndicador, { props: { parcelas: [vinculo()] } })
  const icon = wrapper.get('[data-credit-card-indicator]')
  expect(icon.attributes('role')).toBe('img')
  expect(icon.attributes('aria-label')).toBe('Vinculado a cartão de crédito: Nubank •••• 1234 · Fatura 12/2026')
  expect(icon.attributes('title')).toBeUndefined()
  expect(icon.attributes('tabindex')).toBe('0')
  expect(icon.find('svg').exists()).toBe(true)
  await wrapper.setProps({ parcelas: [] })
  expect(wrapper.find('[data-credit-card-indicator]').exists()).toBe(false)
})

it('não confunde forma de pagamento crédito com vínculo real nem marca parcelas sem fatura', () => {
  const parcelas = [
    { formaPagamento: 'CREDITO', cartaoVinculo: null },
    { cartaoVinculo: { fatura: null } },
    {},
  ]
  const wrapper = mount(CartaoVinculadoIndicador, { props: { parcelas } })
  expect(wrapper.find('[data-credit-card-indicator]').exists()).toBe(false)
})

it('deduplica parcelas da mesma fatura e reconhece o vínculo em qualquer parcela do lançamento', () => {
  const wrapper = mount(CartaoVinculadoIndicador, { props: { parcelas: [
    {}, vinculo(), vinculo(), vinculo('2027-01'), vinculo('2026-12', 'Inter', '5678'),
  ] } })
  const label = wrapper.get('[data-credit-card-indicator]').attributes('aria-label')!
  expect(label.match(/Nubank •••• 1234 · Fatura 12\/2026/g)).toHaveLength(1)
  expect(label).toContain('Nubank •••• 1234 · Fatura 01/2027')
  expect(label).toContain('Inter •••• 5678 · Fatura 12/2026')
})

it('preserva o indicador histórico após quitação e limita a identificação do cartão aos quatro dígitos finais', () => {
  const parcela = { ...vinculo('2026-12', 'Cartão', '1234567890123456'), pago: true }
  parcela.cartaoVinculo.fatura.paga = true
  const wrapper = mount(CartaoVinculadoIndicador, { props: { parcelas: [parcela] } })
  const label = wrapper.get('[data-credit-card-indicator]').attributes('aria-label')!
  expect(label).toContain('•••• 3456')
  expect(label).not.toContain('1234567890123456')
})

it('apresenta uma descrição genérica quando metadados antigos do cartão ou competência estão ausentes', () => {
  const wrapper = mount(CartaoVinculadoIndicador, { props: { parcelas: [{ cartaoVinculo: { fatura: {} } }] } })
  expect(wrapper.get('[data-credit-card-indicator]').attributes('aria-label')).toContain('Cartão de crédito · Fatura vinculada')
})
