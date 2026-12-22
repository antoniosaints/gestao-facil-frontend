import { afterEach, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ResumoPagina from './ResumoPagina.vue'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
enableAutoUnmount(afterEach)
it('resume somente os valores exibidos na página e acompanha a visualização de parcelas', async () => {
  const pinia = createPinia()
  setActivePinia(pinia)
  const store = useLancamentosStore()
  store.exibirValorParcelasAtuais = false
  const rows = [
    { tipo: 'RECEITA', parcelas: [{ valor: 100.1, pago: true }] },
    { tipo: 'DESPESA', parcelas: [{ valor: 30.2, pago: true }] },
  ] as any
  const wrapper = mount(ResumoPagina, { props: { rows }, global: { plugins: [pinia] } })
  expect(wrapper.text()).toMatch(/Receitas:.*100,10/)
  expect(wrapper.text()).toMatch(/Despesas:.*30,20/)
  expect(wrapper.text()).toMatch(/Saldo:.*69,90/)
  await wrapper.setProps({
    rows: [
      {
        tipo: 'RECEITA',
        parcelas: [
          { valor: 20, pago: false, vencimento: '2020-01-01' },
          { valor: 80, pago: false, vencimento: '2099-01-01' },
          { valor: 50, pago: false, vencimento: '2099-02-01' },
        ],
      },
    ] as any,
  })
  expect(wrapper.text()).toContain('150,00')
  store.exibirValorParcelasAtuais = true
  await wrapper.vm.$nextTick()
  expect(wrapper.text()).toContain('100,00')
  expect(wrapper.text()).not.toContain('150,00')
  await wrapper.setProps({ loading: true })
  expect(wrapper.text()).not.toContain('100,00')
  await wrapper.setProps({ loading: false, rows: [] })
  expect(wrapper.text()).toContain('0,00')
})
