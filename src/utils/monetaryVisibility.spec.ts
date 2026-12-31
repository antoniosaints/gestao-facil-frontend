import { afterEach, expect, it } from 'vitest'
import { formatCurrencyBR, formatToNumberValue } from './formatters'
import { formatPrivateCurrency, maskMonetaryText, useMonetaryVisibility } from './monetaryVisibility'
import { monetaryChartPrivacy } from './monetaryChartPrivacy'

afterEach(() => useMonetaryVisibility().setHidden(false))

it('oculta valores positivos, negativos e compactos sem modificar percentuais, quantidades ou formatação usada pelos dados', () => {
  const source = 'Receita R$ 1.234,56; saldo -R$ 90,00; R$ 3 mil; 12 vendas; 112.5%'
  useMonetaryVisibility().setHidden(true)
  expect(maskMonetaryText(source)).toBe('Receita R$ ••••; saldo R$ ••••; R$ ••••; 12 vendas; 112.5%')
  expect(maskMonetaryText('R$ 1,00 batida')).toBe('R$ •••• batida')
  expect(formatPrivateCurrency(1234.56)).toBe('R$ ••••')
  expect(formatCurrencyBR(1234.56)).toMatch(/1.234,56/)
  expect(formatToNumberValue('1.234,56')).toBe(1234.56)
  useMonetaryVisibility().setHidden(false)
  expect(maskMonetaryText(source)).toBe(source)
  expect(formatPrivateCurrency(1234.56)).toBe(formatCurrencyBR(1234.56))
})

it('oculta eixo e tooltip monetários e preserva o eixo de quantidade em gráficos mistos, sem alterar as opções originais', () => {
  const original = {
    scales: { y1: { ticks: { callback: (n: number) => n } }, y2: { ticks: { callback: (n: number) => n } } },
    plugins: { tooltip: { callbacks: { label: (c: any) => `${c.dataset.label}: ${c.formattedValue}` } } },
  }
  useMonetaryVisibility().setHidden(true)
  const options = monetaryChartPrivacy(original, ['y1'])
  expect(options.scales.y1.ticks.callback(1200)).toBe('R$ ••••')
  expect(options.scales.y2.ticks.callback(12)).toBe(12)
  expect(options.plugins.tooltip.callbacks.label({ dataset: { label: 'Receita', yAxisID: 'y1' }, formattedValue: '1.200' })).toBe('Receita: R$ ••••')
  expect(options.plugins.tooltip.callbacks.label({ dataset: { label: 'Vendas', yAxisID: 'y2' }, formattedValue: '12' })).toBe('Vendas: 12')
  expect(original.scales.y1.ticks.callback(1200)).toBe(1200)
  useMonetaryVisibility().setHidden(false)
  expect(monetaryChartPrivacy(original, ['y1'])).toBe(original)
})

it('oculta dicas de moeda já formatadas e preserva callbacks e tooltips desativados', () => {
  const original = { scales: { y: { ticks: { callback: (n: number) => `R$ ${n}` } } }, plugins: { tooltip: { callbacks: { label: () => ['Valor R$ 50,00', 'Margem 10%'] } } } }
  useMonetaryVisibility().setHidden(true)
  const options = monetaryChartPrivacy(original)
  expect(options.scales.y.ticks.callback(50)).toBe('R$ ••••')
  expect(options.plugins.tooltip.callbacks.label()).toEqual(['Valor R$ ••••', 'Margem 10%'])
  expect(monetaryChartPrivacy({ plugins: { tooltip: false } }, true).plugins.tooltip).toBe(false)
})
