import { afterEach, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import ParcelaBadge from './ParcelaBadge.vue'

enableAutoUnmount(afterEach)
const cases: {
  kind: 'tipo' | 'status'
  tipo: 'RECEITA' | 'DESPESA'
  status: 'PAGO' | 'PENDENTE' | 'ATRASADO' | 'PARCIAL'
  label: string
}[] = [
  { kind: 'tipo', tipo: 'RECEITA', status: 'PAGO', label: 'Receita' },
  { kind: 'tipo', tipo: 'DESPESA', status: 'PENDENTE', label: 'Despesa' },
  { kind: 'status', tipo: 'RECEITA', status: 'PAGO', label: 'Recebido' },
  { kind: 'status', tipo: 'DESPESA', status: 'PAGO', label: 'Pago' },
  { kind: 'status', tipo: 'RECEITA', status: 'PENDENTE', label: 'Pendente' },
  { kind: 'status', tipo: 'DESPESA', status: 'ATRASADO', label: 'Em atraso' },
  { kind: 'status', tipo: 'RECEITA', status: 'PARCIAL', label: 'Parcial' },
]
it.each(cases)('identifica $kind de $tipo/$status como $label', ({ label, ...props }) => {
  const wrapper = mount(ParcelaBadge, { props })
  expect(wrapper.text()).toBe(label)
  expect(wrapper.find('svg[aria-hidden="true"]').exists()).toBe(true)
})

it('exibe o progresso do lançamento junto da badge sem perder o status', () => {
  const wrapper = mount(ParcelaBadge, {
    props: { kind: 'status', tipo: 'RECEITA', status: 'PARCIAL', detail: '(3/24 · 13%)' },
  })
  expect(wrapper.text()).toBe('Parcial (3/24 · 13%)')
})
