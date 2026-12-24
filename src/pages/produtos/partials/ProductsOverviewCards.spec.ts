import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUiStore } from '@/stores/ui/uiStore'
import { useProdutoStore } from '@/stores/produtos/useProduto'
import { ProdutoRepository } from '@/repositories/produto-repository'
import ProductsOverviewCards from './ProductsOverviewCards.vue'

vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn(), success: vi.fn() }) }))
vi.mock('@/repositories/produto-repository', () => ({ ProdutoRepository: { getPainel: vi.fn() } }))

const payload = {
  kpis: {
    totalProdutosBase: 1240,
    totalVariantes: 1800,
    totalCategorias: 12,
    produtosNoPdv: 1750,
    valorEstoque: { atual: 72340.5 },
    estoqueBaixo: { atual: 24 },
    semEstoque: { atual: 18 },
    receita: { atual: 9182.8 },
  },
  distribuicaoCategorias: { labels: ['A', 'B'], data: [800, 440] },
  saudeEstoque: {
    labels: ['Saudável', 'Estoque baixo', 'Sem estoque', 'Estoque livre'],
    data: [1600, 24, 18, 158],
  },
  serieReceita: { labels: ['01/12', '02/12', '03/12'], data: [100, 240, 180] },
}
beforeEach(() => {
  setActivePinia(createPinia())
  const ui = useUiStore()
  ui.contaInfo = { id: 1 } as any
  ui.permissoes.produtos.painel = true
  ui.permissoes.financeiro.visualizar = true
  vi.mocked(ProdutoRepository.getPainel).mockReset().mockResolvedValue(payload)
})
describe('Cards acima da tabela de produtos', () => {
  it('usa os totais globais e as séries reais sem recarregar ao aplicar filtros da listagem', async () => {
    const wrapper = mount(ProductsOverviewCards)
    await flushPromises()
    expect(wrapper.findAll('.compact-metric')).toHaveLength(6)
    expect(wrapper.find('[aria-label="Produtos cadastrados"]').text()).toContain('1.240')
    expect(wrapper.find('[aria-label="Esgotados"]').text()).toContain('1% das variantes')
    expect(wrapper.find('svg[aria-label^="Receita diária"]').attributes('aria-label')).toContain(
      '02/12: 240',
    )
    expect(wrapper.findAll('svg')).toHaveLength(5)
    const store = useProdutoStore()
    store.filters.status = 'ATIVO'
    store.updateTable()
    await flushPromises()
    expect(ProdutoRepository.getPainel).toHaveBeenCalledTimes(1)
    store.updateTable()
    await flushPromises()
    expect(ProdutoRepository.getPainel).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })
  it('não fabrica gráficos quando as séries não estão disponíveis', async () => {
    vi.mocked(ProdutoRepository.getPainel).mockResolvedValue({ kpis: payload.kpis })
    const wrapper = mount(ProductsOverviewCards)
    await flushPromises()
    expect(wrapper.findAll('svg')).toHaveLength(0)
    expect(wrapper.text()).toContain('1.240')
    wrapper.unmount()
  })
  it('preserva os indicadores anteriores em falhas e permite tentar novamente', async () => {
    const wrapper = mount(ProductsOverviewCards)
    await flushPromises()
    vi.mocked(ProdutoRepository.getPainel).mockRejectedValueOnce(new Error('offline'))
    useProdutoStore().updateTable()
    await flushPromises()
    expect(wrapper.text()).toContain('1.240')
    expect(wrapper.text()).toContain('Não foi possível atualizar')
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Tentar novamente')!
      .trigger('click')
    await flushPromises()
    expect(wrapper.text()).not.toContain('Não foi possível atualizar')
    wrapper.unmount()
  })
  it('aplica os filtros exclusivos dos cards, preserva os demais critérios e permite desmarcar', async () => {
    const wrapper = mount(ProductsOverviewCards)
    await flushPromises()
    const store = useProdutoStore()
    store.filters.categoriaId = 7
    store.filters.status = 'ATIVO'
    const low = wrapper.find('button[aria-label="Estoque baixo"]')
    const empty = wrapper.find('button[aria-label="Esgotados"]')
    await low.trigger('click')
    await flushPromises()
    expect(store.filters).toMatchObject({ estoqueBaixo: 'BAIXO', categoriaId: 7, status: 'ATIVO' })
    expect(low.attributes('aria-pressed')).toBe('true')
    await empty.trigger('click')
    await flushPromises()
    expect(store.filters.estoqueBaixo).toBe('ESGOTADO')
    expect(low.attributes('aria-pressed')).toBe('false')
    expect(empty.attributes('aria-pressed')).toBe('true')
    await empty.trigger('click')
    await flushPromises()
    expect(store.filters.estoqueBaixo).toBe('TODOS')
    expect(empty.attributes('aria-pressed')).toBe('false')
    await low.trigger('click')
    store.clearAllFilters()
    await flushPromises()
    expect(low.attributes('aria-pressed')).toBe('false')
    expect(ProdutoRepository.getPainel).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
  it('respeita a permissão financeira e cancela a consulta ao revogar o acesso', async () => {
    const wrapper = mount(ProductsOverviewCards)
    await flushPromises()
    const ui = useUiStore()
    ui.permissoes.financeiro.visualizar = false
    await flushPromises()
    expect(wrapper.find('[aria-label="Valor em estoque"]').exists()).toBe(false)
    expect(wrapper.find('[aria-label="Receita em 30 dias"]').exists()).toBe(false)
    const signal = vi.mocked(ProdutoRepository.getPainel).mock.calls[0][2]
    ui.permissoes.produtos.painel = false
    await flushPromises()
    expect(wrapper.find('section').exists()).toBe(false)
    expect(signal?.aborted).toBe(true)
    wrapper.unmount()
  })
})
