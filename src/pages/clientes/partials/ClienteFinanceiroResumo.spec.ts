import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import ClienteFinanceiroResumo from './ClienteFinanceiroResumo.vue'
import ClienteScore from './ClienteScore.vue'
import type { ClienteFinanceiro, ClienteScore as Score } from '@/types/clienteFinanceiro'

enableAutoUnmount(afterEach)
afterEach(() => vi.unstubAllGlobals())
const score: Score = {
  valor: 72,
  faixa: 'BOM',
  totalReceber: 1500,
  totalVencido: 200,
  maiorAtrasoDias: 10,
  parcelasVencidas: 1,
  pagamentosAvaliados: 10,
  pagamentosEmAtraso: 2,
  mesesComAtraso: 2,
  pontualidade: 80,
  atualizadoEm: '2026-12-21T12:00:00Z',
}
const financeiro: ClienteFinanceiro = {
  recebido: 2000,
  pago: 300,
  pendenteReceber: 1500,
  pendentePagar: 500,
  mes: { referencia: '2026-12', receber: 1200, pagar: 400 },
  evolucao: [
    { mes: '2026-12', previstoReceber: 2000, previstoPagar: 700, recebido: 800, pago: 300 },
  ],
  proximosVencimentos: [
    {
      id: 1,
      descricao: 'Mensalidade atrasada',
      tipo: 'RECEITA',
      valor: 200,
      vencimento: '2026-12-11',
      atrasada: true,
    },
  ],
}
const stubs = {
  BarChart: true,
  LineChart: true,
  Tooltip: { template: '<div><slot /></div>' },
  TooltipProvider: { template: '<div><slot /></div>' },
  TooltipTrigger: { template: '<div><slot /></div>' },
  TooltipContent: { template: '<div><slot /></div>' },
}

describe('Resumo financeiro do cliente', () => {
  it('mostra saldos do mês e expande o histórico e os vencimentos sob demanda', async () => {
    const wrapper = mount(ClienteFinanceiroResumo, {
      props: { financeiro, score },
      global: { stubs },
    })
    expect(wrapper.text()).toContain('dezembro de 2026')
    expect(wrapper.text()).toMatch(/1\.200,00/)
    expect(wrapper.text()).toMatch(/400,00/)
    expect(wrapper.findAll('[role="img"]')).toHaveLength(1)
    const history = wrapper
      .findAll('details')
      .find((details) => details.text().includes('Pagamentos e próximos vencimentos'))!
    ;(history.element as HTMLDetailsElement).open = true
    await history.trigger('toggle')
    expect(wrapper.text()).toContain('11/12/2026')
    expect(wrapper.text()).toContain('Mensalidade atrasada')
    const forecast = wrapper.findComponent({ name: 'BarChart' })
    expect(forecast.attributes('data')).toBeDefined()
    expect(wrapper.findAll('[role="img"]')).toHaveLength(2)
  })

  it('tem estados vazios explícitos e navega aos lançamentos pelo botão', async () => {
    const wrapper = mount(ClienteFinanceiroResumo, { global: { stubs } })
    expect(wrapper.text()).toContain('Sem compromissos nos últimos seis meses')
    const history = wrapper
      .findAll('details')
      .find((details) => details.text().includes('Pagamentos e próximos vencimentos'))!
    ;(history.element as HTMLDetailsElement).open = true
    await history.trigger('toggle')
    expect(wrapper.text()).toContain('Nenhum pagamento registrado neste período')
    expect(wrapper.text()).toContain('Nenhuma pendência financeira')
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('verLancamentos')).toHaveLength(1)
  })

  it('score é um medidor somente leitura, com total a receber e atraso no tooltip', () => {
    const wrapper = mount(ClienteScore, { props: { score }, global: { stubs } })
    expect(wrapper.get('[role="meter"]').attributes('aria-valuenow')).toBe('72')
    expect(wrapper.get('button').attributes('aria-label')).toContain('72 de 100')
    expect(wrapper.text()).toContain('Total a receber:')
    expect(wrapper.text()).toMatch(/1\.500,00/)
    expect(wrapper.text()).toMatch(/200,00/)
    expect(wrapper.find('[role="slider"]').exists()).toBe(false)
  })

  it('diferencia histórico inexistente de score indisponível', () => {
    const neutral = mount(ClienteScore, {
      props: { score: { ...score, valor: 50, faixa: 'SEM_HISTORICO' } },
      global: { stubs },
    })
    expect(neutral.text()).toContain('Sem histórico')
    expect(neutral.text()).toContain('Pontuação inicial neutra')
    const unavailable = mount(ClienteScore, { global: { stubs } })
    expect(unavailable.text()).toContain('Indisponível')
    expect(unavailable.find('[role="meter"]').exists()).toBe(false)
  })

  it('mantém o tooltip real aberto ao tocar no medidor', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
    const wrapper = mount(ClienteScore, { props: { score }, attachTo: document.body })
    await wrapper.get('button').trigger('pointerdown')
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.get('button').attributes('data-state')).not.toBe('closed')
    expect(document.body.textContent).toContain('Score 72/100 · Bom')
    expect(document.body.textContent).toMatch(/1\.500,00/)
  })
})
