import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { ref } from 'vue'
import { Select } from '@/components/ui/select'
import FinanceiroCalendario from './FinanceiroCalendario.vue'

const viewport = vi.hoisted(() => ({ mobile: true }))
vi.mock('@vueuse/core', async (original) => ({
  ...await original<typeof import('@vueuse/core')>(),
  useMediaQuery: () => ref(viewport.mobile),
}))
enableAutoUnmount(afterEach)
const event = (id: string, extra: Record<string, unknown> = {}) => ({
  id, data: '2026-12-05', descricao: `Lançamento ${id}`, valor: 120,
  tipo: 'DESPESA' as const, status: 'PENDENTE' as const,
  ...extra,
})
function calendar(events = [event('1')], date = new Date(2026, 11, 1)) {
  return mount(FinanceiroCalendario, {
    props: { eventos: events, selectedDate: date, title: 'Calendário financeiro' },
  })
}
beforeEach(() => { viewport.mobile = true })

describe('Calendário financeiro mensal', () => {
  it('mantém o mês visível e mostra todos os lançamentos ao selecionar um dia no mobile', async () => {
    const events = Array.from({ length: 8 }, (_, index) => event(String(index + 1)))
    const wrapper = calendar(events)
    const day = wrapper.get('button[data-date="2026-12-05"]')
    expect(day.attributes('aria-label')).toContain('8 lançamentos')
    expect(day.findAll('button')).toHaveLength(0)
    await day.trigger('click')
    expect(wrapper.getComponent(Select).props('modelValue')).toBe('mes')
    expect(day.attributes('aria-pressed')).toBe('true')
    expect(wrapper.findAll('.calendar-agenda-event')).toHaveLength(8)
    expect(wrapper.get('section h3').text()).toContain('05 de dezembro')
    const selected = wrapper.emitted('update:selectedDate')!.at(-1)![0] as Date
    expect([selected.getFullYear(), selected.getMonth(), selected.getDate()]).toEqual([2026, 11, 5])
    await wrapper.findAll('.calendar-agenda-event')[7].trigger('click')
    expect(wrapper.emitted('event-click')!.at(-1)).toEqual([events[7]])
  })

  it('agrupa o vencimento pelo dia financeiro de Brasília e atualiza a lista sem mudar a seleção', async () => {
    const wrapper = calendar([event('1', { data: '2026-12-06T01:00:00Z' })])
    expect(wrapper.get('[data-date="2026-12-05"]').attributes('aria-label')).toContain('1 lançamento')
    expect(wrapper.get('[data-date="2026-12-06"]').attributes('aria-label')).toContain('0 lançamentos')
    await wrapper.get('[data-date="2026-12-05"]').trigger('click')
    await wrapper.setProps({ eventos: [event('2', { tipo: 'RECEITA', status: 'PAGO', ignorado: true })] })
    expect(wrapper.get('[data-date="2026-12-05"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('.calendar-agenda-event').text()).toContain('RECEBIDO')
    expect(wrapper.find('.calendar-agenda-event .line-through').exists()).toBe(true)
  })

  it('permite navegar entre meses e selecionar um dia sem lançamentos', async () => {
    const wrapper = calendar([], new Date(2026, 11, 31))
    await wrapper.get('button[aria-label="Próximo mês"]').trigger('click')
    expect(wrapper.text()).toContain('Janeiro 2027')
    await wrapper.get('button[aria-label="Mês anterior"]').trigger('click')
    expect(wrapper.text()).toContain('Dezembro 2026')
    await wrapper.get('[data-date="2026-12-12"]').trigger('click')
    expect(wrapper.text()).toContain('Sem lançamentos neste dia.')
    expect(wrapper.findAll('.calendar-month-day').length).toBe(35)
  })

  it('preserva o atalho de abrir o dia no desktop e elimina botões aninhados', async () => {
    viewport.mobile = false
    const events = [event('1')]
    const wrapper = calendar(events)
    expect(wrapper.find('button button').exists()).toBe(false)
    const day = wrapper.findAll('button').find(button => button.attributes('aria-label')?.startsWith('5 de dezembro de 2026'))!
    await day.trigger('click')
    expect(wrapper.getComponent(Select).props('modelValue')).toBe('dia')
    expect(wrapper.text()).toContain('05/12/2026')
    const item = wrapper.findAll('button').find(button => button.text().includes('Lançamento 1'))!
    await item.trigger('click')
    expect(wrapper.emitted('event-click')!.at(-1)).toEqual([events[0]])
  })
})
