import { describe, expect, it } from 'vitest'
import { lowColorChartData, lowColorChartOptions } from './lowColorChart'
import { DEFAULT_THEME_CUSTOMIZATION } from './themeCustomization'
const theme = { ...DEFAULT_THEME_CUSTOMIZATION, baixaCor: true }
const data = {
  labels: ['Dezembro', 'Janeiro'],
  datasets: [
    {
      label: 'Entradas',
      data: [100, 200],
      borderColor: '#00ff00',
      backgroundColor: '#00ff0030',
      fill: true,
    },
    { label: 'Saídas', data: [50, 80], borderColor: '#ff0000', backgroundColor: '#ff000030' },
  ],
}
describe('Gráficos no modo baixa cor', () => {
  it('diferencia séries sem cor, preserva valores e não modifica as cores originais', () => {
    const original = structuredClone(data)
    const result = lowColorChartData(data, theme, 'dark', 'line')
    expect(result.datasets[0].data).toBe(data.datasets[0].data)
    expect(result.labels).toBe(data.labels)
    expect(result.datasets[0].borderColor).not.toBe(result.datasets[1].borderColor)
    expect(result.datasets[0].borderDash).not.toEqual(result.datasets[1].borderDash)
    expect(result.datasets[0].pointStyle).not.toEqual(result.datasets[1].pointStyle)
    expect(data).toEqual(original)
    expect(lowColorChartData(data, DEFAULT_THEME_CUSTOMIZATION, 'dark', 'line')).toBe(data)
  })
  it('dá tons diferentes a fatias e muda a luminosidade junto com o tema', () => {
    const pie = {
      labels: data.labels,
      datasets: [{ data: [10, 20], backgroundColor: ['#f00', '#0f0'] }],
    }
    const light = lowColorChartData(pie, theme, 'light', 'pie')
    const dark = lowColorChartData(pie, theme, 'dark', 'pie')
    expect(new Set(light.datasets[0].backgroundColor).size).toBe(2)
    expect(light.datasets[0].backgroundColor).not.toEqual(dark.datasets[0].backgroundColor)
    expect(pie.datasets[0].backgroundColor).toEqual(['#f00', '#0f0'])
  })
  it('preserva legendas, formatação e eixos ao neutralizar a aparência', () => {
    const formatter = (n: number) => `R$ ${n}`
    const options = {
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: formatter } } },
      scales: { y: { stacked: true, ticks: { color: '#ff0000', callback: formatter } } },
    }
    const result = lowColorChartOptions(options, theme, 'dark')
    expect(result.scales.y.stacked).toBe(true)
    expect(result.scales.y.ticks.callback).toBe(formatter)
    expect(result.plugins.tooltip.callbacks.label).toBe(formatter)
    expect(result.plugins.legend.display).toBe(false)
    expect(result.scales.y.ticks.color).not.toBe('#ff0000')
    expect(options.scales.y.ticks.color).toBe('#ff0000')
    expect(lowColorChartOptions(options, DEFAULT_THEME_CUSTOMIZATION, 'light')).toBe(options)
  })
})

it('mantém plugins desativados e os estilos que identificam previsões nas séries', () => {
  expect(lowColorChartOptions({ plugins: false }, theme, 'dark').plugins).toBe(false)
  const result = lowColorChartOptions(
    { plugins: { legend: false, tooltip: false } },
    theme,
    'light',
  )
  expect(result.plugins.legend).toBe(false)
  expect(result.plugins.tooltip).toBe(false)
  const original = { datasets: [{ data: [1], borderDash: [8, 4], pointStyle: 'triangle' }] }
  expect(lowColorChartData(original, theme, 'dark', 'line').datasets[0]).toMatchObject({
    borderDash: [8, 4],
    pointStyle: 'triangle',
  })
})
