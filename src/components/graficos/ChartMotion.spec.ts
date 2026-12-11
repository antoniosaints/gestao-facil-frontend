import { ref, nextTick } from 'vue'
import { shallowMount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
const control = vi.hoisted(() => ({ motion: null as any }))
vi.mock('@vueuse/core', async original => ({ ...await original<typeof import('@vueuse/core')>(), usePreferredReducedMotion: () => control.motion }))
vi.mock('vue-chartjs', () => ({
  Line: { name: 'ChartRenderer', props: ['data', 'options'], template: '<div />' },
  Bar: { name: 'ChartRenderer', props: ['data', 'options'], template: '<div />' },
  Pie: { name: 'ChartRenderer', props: ['data', 'options'], template: '<div />' },
}))
beforeEach(() => { control.motion = ref('reduce') })
for (const [name, load] of [
  ['Linha', () => import('./LineChart.vue')],
  ['Barras', () => import('./BarChart.vue')],
  ['Pizza', () => import('./PieChart.vue')],
] as const) describe(`Movimento do gráfico ${name}`, () => {
  it('respeita movimento reduzido e mantém as opções fornecidas', async () => {
    const wrapper = shallowMount((await load()).default, { props: { data: { labels: [], datasets: [] }, options: { plugins: { legend: { display: false } } } } })
    const renderer = wrapper.findComponent({ name: 'ChartRenderer' })
    expect(renderer.props('options').animation).toBe(false)
    expect(renderer.props('options').plugins.legend.display).toBe(false)
    control.motion.value = 'no-preference'
    await nextTick()
    expect(renderer.props('options').animation).toEqual({ duration: 180 })
    await wrapper.setProps({ options: { animation: false } })
    expect(renderer.props('options').animation).toBe(false)
    wrapper.unmount()
  })
})
