import { shallowMount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ContaFinanceiraResumo from './ContaFinanceiraResumo.vue'
import BarChart from '@/components/graficos/BarChart.vue'
import PieChart from '@/components/graficos/PieChart.vue'

const resumo = {
  saldoAtual: 1234,
  saldoPrevisto: 1500,
  saldoInicial: 100,
  entradasPrevistas: 1800,
  saidasPrevistas: 400,
  entradasRealizadas: 1500,
  saidasRealizadas: 366,
  pendenteReceber: 300,
  pendentePagar: 34,
  atrasadoReceber: 100,
  atrasadoPagar: 0,
  totalMovimentacoes: 6,
  pagos: 3,
  pendentes: 2,
  atrasados: 1,
}
describe('Resumo da conta no padrão de perfil', () => {
  it('usa os agregados da API sem confundir saldo global com valores do período', () => {
    const wrapper = shallowMount(ContaFinanceiraResumo, {
      props: { resumo, periodo: 'Dezembro de 2026' },
      global: { renderStubDefaultSlot: true },
    })
    expect(wrapper.text()).toContain('Saldo de toda a conta')
    expect(wrapper.text()).toContain('Dezembro de 2026')
    expect(
      wrapper
        .getComponent(BarChart)
        .props('data')
        .datasets.map((set: any) => set.data),
    ).toEqual([
      [1800, 400],
      [1500, 366],
    ])
    expect(wrapper.getComponent(PieChart).props('data').datasets[0].data).toEqual([3, 2, 1])
    wrapper.unmount()
  })
  it('apresenta a base vazia e preserva os eixos do comparativo sem criar histórico', () => {
    const empty = Object.fromEntries(Object.keys(resumo).map((key) => [key, 0])) as typeof resumo
    const wrapper = shallowMount(ContaFinanceiraResumo, {
      props: { resumo: empty, periodo: 'Período filtrado' },
      global: { renderStubDefaultSlot: true },
    })
    expect(wrapper.findComponent(BarChart).exists()).toBe(true)
    expect(wrapper.findComponent(PieChart).exists()).toBe(false)
    expect(wrapper.text()).toContain('Nenhuma movimentação para os filtros atuais.')
    wrapper.unmount()
  })
})
