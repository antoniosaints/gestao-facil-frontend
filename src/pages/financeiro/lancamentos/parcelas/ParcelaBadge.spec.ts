import { afterEach, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import ParcelaBadge from './ParcelaBadge.vue'

enableAutoUnmount(afterEach)
const cases: {
  kind: 'tipo' | 'status'
  tipo: 'RECEITA' | 'DESPESA'
  status: 'PAGO' | 'PENDENTE' | 'ATRASADO' | 'PARCIAL' | 'EM_DIA' | 'VENCENDO'
  label: string
}[] = [
  { kind: 'tipo', tipo: 'RECEITA', status: 'PAGO', label: 'Receita' },
  { kind: 'tipo', tipo: 'DESPESA', status: 'PENDENTE', label: 'Despesa' },
  { kind: 'status', tipo: 'RECEITA', status: 'PAGO', label: 'Recebido' },
  { kind: 'status', tipo: 'DESPESA', status: 'PAGO', label: 'Pago' },
  { kind: 'status', tipo: 'RECEITA', status: 'PENDENTE', label: 'Pendente' },
  { kind: 'status', tipo: 'DESPESA', status: 'ATRASADO', label: 'Em atraso' },
  { kind: 'status', tipo: 'RECEITA', status: 'PARCIAL', label: 'Em dia' },
  { kind: 'status', tipo: 'DESPESA', status: 'VENCENDO', label: 'Vencendo' },
  { kind: 'status', tipo: 'DESPESA', status: 'EM_DIA', label: 'Em dia' },
]
it.each(cases)('identifica $kind de $tipo/$status como $label', ({ label, ...props }) => {
  const wrapper = mount(ParcelaBadge, { props })
  expect(props.kind === 'tipo' ? wrapper.get('span').text() : wrapper.text()).toBe(label)
  expect(wrapper.find('svg[aria-hidden="true"]').exists()).toBe(true)
})

it.each([
  { tipo: 'RECEITA', modalidade: 'AVISTA', tipoLabel: 'Receita', formato: 'À vista' },
  { tipo: 'DESPESA', modalidade: 'AVISTA', tipoLabel: 'Despesa', formato: 'À vista' },
  { tipo: 'RECEITA', modalidade: 'PARCELADO', tipoLabel: 'Receita', formato: 'Parcelado' },
  { tipo: 'DESPESA', modalidade: 'PARCELADO', tipoLabel: 'Despesa', formato: 'Parcelado' },
  { tipo: 'RECEITA', modalidade: 'RECORRENTE', tipoLabel: 'Receita', formato: 'Recorrente' },
  { tipo: 'DESPESA', modalidade: 'RECORRENTE', tipoLabel: 'Despesa', formato: 'Recorrente' },
] as const)(
  'identifica $tipo/$modalidade separados por barra na mesma badge',
  ({ tipo, modalidade, tipoLabel, formato }) => {
    const wrapper = mount(ParcelaBadge, {
      props: { kind: 'tipo', tipo, modalidade, status: 'PENDENTE' },
    })
    const faixas = wrapper.findAll('span')
    expect(faixas).toHaveLength(3)
    expect(faixas[0].text()).toBe(tipoLabel)
    expect(faixas[1].text()).toBe('|')
    expect(faixas[2].text()).toBe(formato)
  },
)

it('exibe o progresso do lançamento junto da badge sem perder o status', () => {
  const wrapper = mount(ParcelaBadge, {
    props: { kind: 'status', tipo: 'RECEITA', status: 'ATRASADO', detail: '(3/24)' },
  })
  expect(wrapper.text()).toBe('Em atraso (3/24)')
})

it('apresenta a pontualidade da recorrência sem contagem ou percentual', () => {
  const wrapper = mount(ParcelaBadge, {
    props: { kind: 'status', tipo: 'DESPESA', status: 'EM_DIA' },
  })
  expect(wrapper.text()).toBe('Em dia')
})
