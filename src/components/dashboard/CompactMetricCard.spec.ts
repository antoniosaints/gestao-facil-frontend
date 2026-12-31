import { afterEach, beforeEach, expect, it } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import CompactMetricCard from './CompactMetricCard.vue'
import { MASKED_MONEY, useMonetaryVisibility } from '@/utils/monetaryVisibility'

const visibility = useMonetaryVisibility()
enableAutoUnmount(afterEach)
beforeEach(() => visibility.setHidden(false))
afterEach(() => visibility.setHidden(false))
const props = {
  label: 'Faturamento total da empresa', value: 'R$ 1.234,56',
  description: 'Total de vendas faturadas em todo o período',
  chart: { type: 'line' as const, values: [500, 1234.56], labels: ['Ontem', 'Hoje'], description: 'Evolução do faturamento', tone: 'blue' as const },
}
const tooltip = () => document.querySelector('[role="tooltip"]')
it('exibe o tooltip padrão pelo foco com as informações completas, sem title nativo', async () => {
  const wrapper=mount(CompactMetricCard,{props,attachTo:document.body})
  const card=wrapper.get('.compact-metric')
  expect(card.attributes('tabindex')).toBe('0')
  expect(wrapper.find('[title]').exists()).toBe(false)
  expect(wrapper.find('svg title').exists()).toBe(false)
  ;(card.element as HTMLElement).focus();await flushPromises()
  expect(tooltip()?.textContent).toContain(props.label)
  expect(tooltip()?.textContent).toContain(props.value)
  expect(tooltip()?.textContent).toContain(props.description)
  expect(tooltip()?.textContent).toContain('Evolução do faturamento')
  expect(card.attributes('aria-describedby')).toBe(tooltip()?.id)
  expect(document.querySelector('[data-app-tooltip]')).not.toBeNull()
})
it('preserva o botão e a seleção do filtro sem criar controles aninhados', async () => {
  const wrapper=mount(CompactMetricCard,{props:{...props,interactive:true,active:true},attachTo:document.body})
  const card=wrapper.get('button')
  expect(wrapper.findAll('button')).toHaveLength(1)
  expect(card.attributes('aria-pressed')).toBe('true')
  card.element.focus();await flushPromises()
  expect(tooltip()).not.toBeNull()
  await card.trigger('click')
  expect(wrapper.emitted('select')).toHaveLength(1)
  expect(wrapper.find('button button').exists()).toBe(false)
})
it('oculta valores monetários também no tooltip já aberto e nos dados do minigráfico', async () => {
  const wrapper=mount(CompactMetricCard,{props,attachTo:document.body})
  ;(wrapper.get('.compact-metric').element as HTMLElement).focus();await flushPromises()
  expect(tooltip()?.textContent).toContain('1.234,56')
  visibility.setHidden(true);await flushPromises()
  expect(wrapper.get('.metric-value').text()).toBe(MASKED_MONEY)
  expect(document.querySelector('[data-app-tooltip]')?.textContent).toContain(MASKED_MONEY)
  expect(tooltip()?.textContent).toContain(MASKED_MONEY)
  expect(tooltip()?.textContent).not.toContain('1.234,56')
  expect(tooltip()?.textContent).not.toContain('500')
  expect(wrapper.find('svg').exists()).toBe(false)
  visibility.setHidden(false);await flushPromises()
  expect(tooltip()?.textContent).toContain('1.234,56')
})
it('remove o tooltip com dados anteriores durante o carregamento e bloqueia o filtro', async () => {
  const wrapper=mount(CompactMetricCard,{props:{...props,interactive:true},attachTo:document.body})
  wrapper.get('button').element.focus();await flushPromises()
  expect(tooltip()).not.toBeNull()
  await wrapper.setProps({loading:true});await flushPromises()
  expect(tooltip()).toBeNull()
  expect(wrapper.get('button').attributes('disabled')).toBeDefined()
  expect(wrapper.find('[title]').exists()).toBe(false)
})
