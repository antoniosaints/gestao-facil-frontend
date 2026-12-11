import { ref } from 'vue'
import { beforeAll, describe, expect, it, vi } from 'vitest'
const control = vi.hoisted(() => ({ mode: null as any, dark: null as any }))
vi.mock('@/utils/theme', () => ({ colorTheme: control.mode }))
vi.mock('@vueuse/core', () => ({ usePreferredDark: () => control.dark }))
let useChartTheme: typeof import('./useChartTheme')['useChartTheme']
let optionsChartLine: typeof import('./useChartOptions')['optionsChartLine']
beforeAll(async () => {
  control.mode = ref('auto'); control.dark = ref(true)
  ;({ useChartTheme } = await import('./useChartTheme'))
  ;({ optionsChartLine } = await import('./useChartOptions'))
}, 30000)
describe('Contraste dos gráficos no tema automático', () => {
  it('acompanha o sistema e prioriza a escolha explícita do usuário', async () => {
    const theme = useChartTheme()
    expect(theme.tickColor.value).toBe('#cbd5e1')
    expect(optionsChartLine.value.scales.y.ticks.color).toBe('#ffffff')
    control.dark.value = false
    expect(theme.tickColor.value).toBe('#475569')
    expect(optionsChartLine.value.scales.y.ticks.color).toBe('#000000')
    control.mode.value = 'dark'
    expect(theme.tickColor.value).toBe('#cbd5e1')
    control.mode.value = 'light'; control.dark.value = true
    expect(theme.tickColor.value).toBe('#475569')
  })
})
