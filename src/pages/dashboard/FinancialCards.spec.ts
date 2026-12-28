import { afterEach, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import SaldoMensalCard from './SaldoMensalCard.vue'
import ParticipacaoContasCard from './ParticipacaoContasCard.vue'
import BarChart from '@/components/graficos/BarChart.vue'
import type { ComposicaoSaldoAtual, SaldoMensalAnalise } from '@/types/dashboardFinanceiro'
import { monthlyResultLabels, participacaoContas } from './financialInsights'

enableAutoUnmount(afterEach)
const month = { referencia: '2026-12', label: 'dez/2026', receitas: 2450, despesas: 28271.23, saldo: -25821.23, parcelasReceita: 3, parcelasDespesa: 7 }
const analise: SaldoMensalAnalise = {
  base: 'PAGAS_POR_VENCIMENTO', inicio: '2026-12-01', fim: '2026-12-31', meses: [month], total: month,
  comparacao: { inicio: '2026-11-01', fim: '2026-11-30', meses: [{ ...month, referencia: '2026-11', label: 'nov/2026', receitas: 0, despesas: 2000, saldo: -2000 }], total: { receitas: 0, despesas: 2000, saldo: -2000 }, variacao: -23821.23 },
}
const composicao = (values: number[], total = values.reduce((sum, value) => sum + value, 0)): ComposicaoSaldoAtual => ({
  base: 'SALDO_OPERACIONAL_ATUAL', referencia: '2026-12-22', saldoAtualCentavos: total,
  contas: values.map((value, i) => ({ id: i + 1, nome: `Conta ${i + 1}`, icone: null, corDestaque: null, tipo: 'CONTA', saldoAtualCentavos: value })),
})

it('mantém o card mensal apenas com gráfico compacto, composição e comparação sem grandes blocos de texto', () => {
  const wrapper = mount(SaldoMensalCard, { props: { data: analise }, global: { stubs: { BarChart: true } } })
  const chart = wrapper.getComponent(BarChart)
  expect(chart.props('data').labels).toEqual(['nov/2026', 'dez/2026'])
  expect(chart.props('data').datasets.map((dataset: any) => dataset.type)).toEqual(['bar', 'bar', 'line'])
  expect(chart.props('data').datasets[2].data).toEqual([-2000, -25821.23])
  expect(chart.props('plugins')).toHaveLength(1)
  expect(wrapper.find('details').exists()).toBe(false)
  expect(wrapper.find('dl').exists()).toBe(false)
  expect(wrapper.get('[role="img"]').attributes('aria-label')).toMatch(/25.821,23/)
  expect(wrapper.get('table').element.parentElement?.classList.contains('sr-only')).toBe(true)
  expect(wrapper.text()).toContain('sem saldo inicial')
})

it('escreve os saldos nos pontos sem depender do tooltip, mantendo os rótulos dentro do gráfico', () => {
  const drawn: { text: string; x: number; y: number }[] = []
  const ctx: any = { save() {}, restore() {}, measureText: () => ({ width: 90 }), strokeText() {}, fillText(text: string, x: number, y: number) { drawn.push({ text, x, y }) } }
  const plugin = monthlyResultLabels(() => '#475569')
  const chart: any = { ctx, options: { font: {} }, data: { datasets: [{}, {}, { data: [-2000, -25821.23] }] },
    isDatasetVisible: () => true, chartArea: { left: 0, right: 300, top: 0, bottom: 200 },
    getDatasetMeta: () => ({ data: [{ getProps: () => ({ x: 20, y: 100 }) }, { getProps: () => ({ x: 290, y: 200 }) }] }),
  }
  plugin.afterDatasetsDraw!(chart, {} as any, {} as any, false)
  expect(drawn.map(value => value.text.replace(/\s+/g, ' '))).toEqual(['-R$ 2.000,00', '-R$ 25.821,23'])
  expect(drawn.every(value => value.x >= 45 && value.x <= 255 && value.y >= 14 && value.y <= 194)).toBe(true)
  chart.isDatasetVisible = () => false
  plugin.afterDatasetsDraw!(chart, {} as any, {} as any, false)
  expect(drawn).toHaveLength(2)
})

it('concilia participações positivas em centavos e preserva a soma das contas', () => {
  const view = participacaoContas(composicao([10000, 30000, 0]))
  expect(view.reconciliado).toBe(true)
  expect(view.contas.map(conta => conta.percentual)).toEqual([75, 25, 0])
  expect(view.soma).toBe(40000)
})

it('saldo líquido zero por compensação usa pesos absolutos e barras com sinais', () => {
  const data = composicao([10000, -10000, 0])
  const view = participacaoContas(data)
  expect(view.absoluto).toBe(20000)
  expect(view.contas.map(conta => conta.percentual)).toEqual([50, 50, 0])
  const wrapper = mount(ParticipacaoContasCard, { props: { data }, global: { stubs: { EntityLink: { props: ['label'], template: '<a>{{label}}</a>' } } } })
  expect(wrapper.text()).toContain('zero por compensação')
  expect(wrapper.text()).toContain('soma absoluta')
  expect(wrapper.get('.bg-rose-500').attributes('style')).toContain('left: 0%')
  expect(wrapper.get('[data-account-total]').text()).toMatch(/R\$\s*0,00/)
})

it('todos os saldos zerados não geram porcentagem fictícia e saldos todos negativos não invertem o sentido', () => {
  const zero = participacaoContas(composicao([0, 0]))
  expect(zero.contas.every(conta => conta.percentual === null && conta.largura === 0)).toBe(true)
  const negative = participacaoContas(composicao([-10000, -30000]))
  expect(negative.negativos).toBe(-40000)
  expect(negative.positivos).toBe(0)
  expect(negative.contas.map(conta => conta.percentual)).toEqual([75, 25])
  expect(negative.contas.every(conta => conta.largura <= 50)).toBe(true)
})

it('divergência entre soma e saldo bloqueia percentuais e barras até conciliar', () => {
  const view = participacaoContas(composicao([1000], 900))
  expect(view.reconciliado).toBe(false)
  expect(view.contas[0].percentual).toBeNull()
  expect(view.contas[0].largura).toBe(0)
})
