import { createPinia, setActivePinia } from 'pinia'
import { ref, nextTick } from 'vue'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { useMonetaryVisibility } from '@/utils/monetaryVisibility'

afterEach(() => useMonetaryVisibility().setHidden(false))
import { ProdutoRepository } from '@/repositories/produto-repository'

const control = vi.hoisted(() => ({ motion: null as any }))
vi.mock('@vueuse/core', async original => ({ ...await original<typeof import('@vueuse/core')>(), usePreferredReducedMotion: () => control.motion }))
vi.mock('@/repositories/produto-repository', () => ({ ProdutoRepository: { getPainel: vi.fn() }, ProdutoVarianteRepository: {}, ProdutoCategoriaRepository: {} }))
vi.mock('@/router', () => ({ default: { push: vi.fn(), go: vi.fn() } }))
vi.mock('@/components/graficos/LineChart.vue', () => ({ default: { name: 'LineChart', props: ['data', 'options'], template: '<div />' } }))
vi.mock('@/components/graficos/PieChart.vue', () => ({ default: { name: 'PieChart', props: ['data', 'options'], template: '<div />' } }))
const metric = { atual: 100, anterior: 90, delta: 10 }
const painel = {
  kpis: { receita: metric, lucro: metric, ticketMedio: metric, itensVendidos: metric, custoReposicoes: metric, valorEstoque: metric, estoqueBaixo: metric, semEstoque: metric, totalProdutosBase: 4, totalVariantes: 8, totalCategorias: 1, produtosNoPdv: 4, materiasPrimas: 0 },
  serieReceita: { labels: ['01/12'], data: [100] }, distribuicaoCategorias: { labels: [], data: [] }, saudeEstoque: { labels: [], data: [] }, topReceita: [], topLucro: [], maisRepostos: [], estoqueCritico: [],
}
let Dashboard: typeof import('./DashboardProdutos.vue')['default']
beforeAll(async () => { setActivePinia(createPinia()); Dashboard = (await import('./DashboardProdutos.vue')).default }, 20000)
beforeEach(() => { setActivePinia(createPinia()); control.motion = ref('reduce'); vi.mocked(ProdutoRepository.getPainel).mockReset() })
const mountDashboard = () => shallowMount(Dashboard, { global: { renderStubDefaultSlot: true, directives: { tooltip: {} } } })

describe('Continuidade do painel de Produtos', () => {
  it('compartilha a ocultação dos valores de receita, lucro e estoque e preserva as quantidades', async () => {
    vi.mocked(ProdutoRepository.getPainel).mockResolvedValueOnce(painel)
    const wrapper = mountDashboard()
    await flushPromises()
    expect(wrapper.text()).toMatch(/R\$\s*100,00/)
    useMonetaryVisibility().setHidden(true)
    await nextTick()
    expect(wrapper.text()).not.toMatch(/R\$\s*\d/)
    expect(wrapper.text()).toContain('R$ ••••')
    expect(wrapper.text()).toContain('4 base')
    useMonetaryVisibility().setHidden(false)
    await nextTick()
    expect(wrapper.text()).toMatch(/R\$\s*100,00/)
    wrapper.unmount()
  })
  it('distingue uma falha inicial de indicadores zerados e oferece nova tentativa', async () => {
    vi.mocked(ProdutoRepository.getPainel).mockRejectedValue(new Error('Offline'))
    const wrapper = mountDashboard()
    await flushPromises()
    expect(wrapper.find('[role="alert"]').text()).toContain('Não foi possível carregar')
    expect(wrapper.text()).not.toContain('Receita vendida')
    expect(wrapper.findComponent({ name: 'LineChart' }).exists()).toBe(false)
    expect(wrapper.text()).toContain('Tentar novamente')
    wrapper.unmount()
  })
  it('mantém o gráfico e os indicadores durante atualização/falha e respeita movimento reduzido', async () => {
    let reject: (error: Error) => void = () => {}
    vi.mocked(ProdutoRepository.getPainel).mockResolvedValueOnce(painel)
      .mockImplementationOnce(() => new Promise((_resolve, fail) => { reject = fail }))
    const wrapper = mountDashboard()
    await flushPromises()
    const chart = wrapper.findComponent({ name: 'LineChart' })
    const originalElement = chart.element
    expect(chart.props('options').animation).toBe(false)
    await wrapper.findAllComponents({ name: 'Button' }).find(button => button.attributes('aria-label') === 'Atualizar painel de produtos')!.trigger('click')
    await flushPromises()
    expect(wrapper.findComponent({ name: 'LineChart' }).element).toBe(originalElement)
    expect(wrapper.text()).toContain('Receita vendida')
    reject(new Error('Offline'))
    await flushPromises()
    expect(wrapper.findComponent({ name: 'LineChart' }).element).toBe(originalElement)
    expect(wrapper.find('[role="alert"]').text()).toContain('Os dados exibidos são de')
    wrapper.unmount()
  })
})
