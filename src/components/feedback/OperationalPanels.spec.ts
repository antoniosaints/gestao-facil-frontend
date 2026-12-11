import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { salesPanel, servicePanel, financePanel } from './__fixtures__/panels'
const mocks = vi.hoisted(() => ({ sales: vi.fn(), services: vi.fn(), finance: vi.fn() }))
vi.mock('@/router', () => ({ default: { push: vi.fn(), go: vi.fn() } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ info: vi.fn(), error: vi.fn(), warning: vi.fn() }) }))
vi.mock('@/repositories/venda-repository', () => ({ VendaRepository: { painel: mocks.sales } }))
vi.mock('@/repositories/os-repository', () => ({ OrdensServicoRepository: { getPainel: mocks.services, getEventos: async () => ({ data: [] }) } }))
vi.mock('@/repositories/lancamento-repository', () => ({ LancamentosRepository: { getDashboardVisaoGeral: mocks.finance, listarContas: async () => ({ data: [] }), listarCategorias: async () => ({ data: [] }) } }))
vi.mock('@/components/graficos/LineChart.vue', () => ({ default: { name: 'LineChart', props: ['data', 'options'], template: '<div class="qa-line-chart" />' } }))
const modules = [
  ['Vendas', () => import('@/pages/vendas/dashboard/DashboardVendas.vue'), mocks.sales, salesPanel],
  ['Serviços', () => import('@/pages/servicos/Dashboard.vue'), mocks.services, servicePanel],
  ['Financeiro', () => import('@/pages/financeiro/lancamentos/Dashboard.vue'), mocks.finance, financePanel],
] as const
beforeEach(() => { setActivePinia(createPinia()); vi.clearAllMocks() })
for (const [name, load, fetch, panel] of modules) describe(`Painel ${name}`, () => {
  const mountPanel = async () => shallowMount((await load()).default, { global: { renderStubDefaultSlot: true, directives: { tooltip: {} }, stubs: { RefreshFeedback: false, LineChart: false, ModalView: true, RouterLink: true } } })
  it('preserva o mesmo gráfico ao atualizar e falhar, com recuperação', async () => {
    let reject!: (error: Error) => void
    fetch.mockResolvedValueOnce(panel).mockImplementationOnce(() => new Promise((_yes, no) => { reject = no })).mockResolvedValueOnce(panel)
    const wrapper = await mountPanel()
    await flushPromises()
    const chart = wrapper.find('.qa-line-chart').element
    expect(wrapper.text()).toContain('1.250,00')
    const button = wrapper.findAllComponents({ name: 'Button' }).find(b => b.attributes('aria-label') === 'Atualizar painel')!
    await button.trigger('click')
    await flushPromises()
    expect(wrapper.find('.qa-line-chart').element).toBe(chart)
    reject(new Error('Offline'))
    await flushPromises()
    expect(wrapper.find('.qa-line-chart').element).toBe(chart)
    expect(wrapper.text()).toContain('última consulta')
    await wrapper.findAllComponents({ name: 'Button' }).find(b => b.text() === 'Tentar novamente')!.trigger('click')
    await flushPromises()
    expect(wrapper.find('.qa-line-chart').element).toBe(chart)
    expect(wrapper.text()).not.toContain('última consulta')
    wrapper.unmount()
  }, 20000)
  it('mostra falha inicial sem simular indicadores zerados', async () => {
    fetch.mockRejectedValue(new Error('Offline'))
    const wrapper = await mountPanel()
    await flushPromises()
    expect(wrapper.text()).toContain('Não foi possível carregar os dados')
    expect(wrapper.find('.qa-line-chart').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('R$ 0,00')
    wrapper.unmount()
  }, 20000)
})
