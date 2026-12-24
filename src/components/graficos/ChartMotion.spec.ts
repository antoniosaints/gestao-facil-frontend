import { ref, nextTick } from 'vue'
import { shallowMount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
const control = vi.hoisted(() => ({ motion: null as any }))
vi.mock('@vueuse/core', async (original) => ({
  ...(await original<typeof import('@vueuse/core')>()),
  usePreferredReducedMotion: () => control.motion,
}))
vi.mock('vue-chartjs', () => ({
  Line: { name: 'ChartRenderer', props: ['data', 'options'], template: '<div />' },
  Bar: { name: 'ChartRenderer', props: ['data', 'options'], template: '<div />' },
  Pie: { name: 'ChartRenderer', props: ['data', 'options'], template: '<div />' },
}))
beforeEach(() => {
  control.motion = ref('reduce')
})
for (const [name, load] of [
  ['Linha', () => import('./LineChart.vue')],
  ['Barras', () => import('./BarChart.vue')],
  ['Pizza', () => import('./PieChart.vue')],
] as const)
  describe(`Movimento do gráfico ${name}`, () => {
    it('respeita movimento reduzido e mantém as opções fornecidas', async () => {
      const wrapper = shallowMount((await load()).default, {
        props: {
          data: { labels: [], datasets: [] },
          options: { plugins: { legend: { display: false } } },
        },
      })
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

describe('Troca reversível do modo baixa cor', () => {
  it.each([
    ['linha', () => import('./LineChart.vue')],
    ['barras', () => import('./BarChart.vue')],
    ['pizza', () => import('./PieChart.vue')],
  ] as const)(
    'recria o gráfico de %s e restaura dados e estilos ao desativar',
    async (_name, load) => {
      const { activeThemeCustomization } = await import('@/utils/theme')
      const { DEFAULT_THEME_CUSTOMIZATION } = await import('@/utils/themeCustomization')
      activeThemeCustomization.value = { ...DEFAULT_THEME_CUSTOMIZATION }
      const original = {
        labels: ['A', 'B'],
        datasets: [
          { label: 'Receitas', data: [10, 20], backgroundColor: '#10b981', borderColor: '#10b981' },
        ],
      }
      const wrapper = shallowMount((await load()).default, { props: { data: original } })
      const first = wrapper.findComponent({ name: 'ChartRenderer' }).element
      activeThemeCustomization.value = { ...DEFAULT_THEME_CUSTOMIZATION, baixaCor: true }
      await nextTick()
      const neutral = wrapper.findComponent({ name: 'ChartRenderer' })
      expect(neutral.element).not.toBe(first)
      expect(neutral.props('data').datasets[0].borderColor).not.toBe('#10b981')
      activeThemeCustomization.value = { ...DEFAULT_THEME_CUSTOMIZATION }
      await nextTick()
      const restored = wrapper.findComponent({ name: 'ChartRenderer' })
      expect(restored.element).not.toBe(neutral.element)
      expect(restored.props('data').datasets[0]).toEqual(original.datasets[0])
      expect(original.datasets[0].borderColor).toBe('#10b981')
      wrapper.unmount()
    },
  )
})
