import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUiStore } from '@/stores/ui/uiStore'
import http from '@/utils/axios'
import ListingOverviewCards from './ListingOverviewCards.vue'
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn(), success: vi.fn() }) }))
vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
const payload = {
  total: 1200,
  groups: [
    { key: 'ORCAMENTO', count: 30 },
    { key: 'PENDENTE', count: 20 },
  ],
  values: { faturamento: '1234.56', ticketMedio: '100' },
}
beforeEach(() => {
  setActivePinia(createPinia())
  const ui = useUiStore()
  ui.contaInfo = { id: 23 } as any
  ui.permissoes.vendas.visualizar = true
  ui.permissoes.financeiro.visualizar = true
  vi.mocked(http.get).mockReset().mockResolvedValue({ data: payload })
})
function render() {
  const filters = reactive({ update: false, status: '', clienteId: 7, categoriaId: 9 })
  const wrapper = mount(ListingOverviewCards, {
    props: {
      domain: 'vendas',
      clienteId: 7,
      filters,
      onFilterChange: () => {
        filters.update = !filters.update
      },
    },
  })
  return { wrapper, filters }
}
describe('Indicadores compartilhados das listagens', () => {
  it('renderiza os gráficos com todas as vendas faturadas e os preserva ao atualizar para uma base vazia', async () => {
    vi.mocked(http.get).mockResolvedValueOnce({
      data: {
        total: 4,
        groups: [{ key: 'FATURADO', count: 4 }],
      },
    })
    const { wrapper, filters } = render()
    await flushPromises()
    expect(wrapper.findAll('svg.metric-chart')).toHaveLength(4)
    expect(wrapper.get('[aria-label="Vendas cadastradas"] .metric-value').text()).toBe('4')
    expect(
      wrapper.get('button[aria-label="Pendentes"] .metric-chart').attributes('aria-label'),
    ).toContain('Pendentes: 0')
    vi.mocked(http.get).mockResolvedValueOnce({ data: { total: 0, groups: [] } })
    filters.update = !filters.update
    await flushPromises()
    expect(wrapper.findAll('svg.metric-chart')).toHaveLength(4)
    expect(wrapper.get('[aria-label="Vendas cadastradas"] .metric-value').text()).toBe('0')
    wrapper.unmount()
  })
  it('clientes combinam tipo e status, alternam o card e atualizam os totais após uma alteração', async () => {
    const ui = useUiStore()
    ui.permissoes.clientes.visualizar = true
    vi.mocked(http.get).mockResolvedValue({
      data: {
        total: 7,
        groups: [
          { key: 'CLIENTE', count: 5 },
          { key: 'FORNECEDOR', count: 2 },
          { key: 'INATIVO', count: 1 },
        ],
      },
    })
    const filters = reactive({ update: false, tipo: '', status: '' })
    const wrapper = mount(ListingOverviewCards, {
      props: {
        domain: 'clientes',
        filters,
        onFilterChange: () => {
          filters.update = !filters.update
        },
      },
    })
    await flushPromises()
    expect(http.get).toHaveBeenCalledWith('/clientes/indicadores/listagem', expect.anything())
    const suppliers = wrapper.get('button[aria-label="Fornecedores"]')
    const inactive = wrapper.get('button[aria-label="Inativos"]')
    await suppliers.trigger('click')
    await inactive.trigger('click')
    expect(filters).toMatchObject({ tipo: 'FORNECEDOR', status: 'INATIVO' })
    await suppliers.trigger('click')
    expect(filters).toMatchObject({ tipo: '', status: 'INATIVO' })
    expect(http.get).toHaveBeenCalledTimes(1)
    filters.update = !filters.update
    await flushPromises()
    expect(http.get).toHaveBeenCalledTimes(2)
    ui.permissoes.clientes.visualizar = false
    await flushPromises()
    expect(wrapper.find('section').exists()).toBe(false)
    wrapper.unmount()
  })
  it('consulta o cliente correto, aplica e limpa o status sem modificar os demais filtros', async () => {
    const { wrapper, filters } = render()
    await flushPromises()
    expect(http.get).toHaveBeenCalledWith(
      '/vendas/indicadores/listagem',
      expect.objectContaining({ params: { clienteId: 7 } }),
    )
    const card = wrapper.find('button[aria-label="Orçamentos"]')
    await card.trigger('click')
    await flushPromises()
    expect(filters).toMatchObject({ status: 'ORCAMENTO', clienteId: 7, categoriaId: 9 })
    expect(card.attributes('aria-pressed')).toBe('true')
    await card.trigger('click')
    await flushPromises()
    expect(filters.status).toBe('')
    expect(http.get).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
  it('descarta respostas antigas quando troca de cliente', async () => {
    let resolveFirst!: (value: any) => void
    vi.mocked(http.get).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve
        }),
    )
    const { wrapper } = render()
    await flushPromises()
    const signal = vi.mocked(http.get).mock.calls[0][1]?.signal
    await wrapper.setProps({ clienteId: 8 })
    await flushPromises()
    expect(signal?.aborted).toBe(true)
    resolveFirst({ data: { ...payload, total: 99999 } })
    await flushPromises()
    expect(wrapper.find('.metric-value').text()).toBe('1.200')
    expect(http.get).toHaveBeenLastCalledWith(
      '/vendas/indicadores/listagem',
      expect.objectContaining({ params: { clienteId: 8 } }),
    )
    wrapper.unmount()
  })
  it('mantém os valores após falha e recarrega quando o usuário tenta novamente', async () => {
    const { wrapper, filters } = render()
    await flushPromises()
    vi.mocked(http.get).mockRejectedValueOnce(new Error('offline'))
    filters.update = !filters.update
    await flushPromises()
    expect(wrapper.text()).toContain('1.200')
    expect(wrapper.text()).toContain('Não foi possível atualizar')
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Tentar novamente')!
      .trigger('click')
    await flushPromises()
    expect(wrapper.text()).not.toContain('Não foi possível atualizar')
    wrapper.unmount()
  })
  it('oculta os indicadores financeiros sem permissão e cancela ao revogar o acesso à listagem', async () => {
    const { wrapper } = render()
    await flushPromises()
    const ui = useUiStore()
    ui.permissoes.financeiro.visualizar = false
    await flushPromises()
    expect(wrapper.find('[aria-label="Faturamento"]').exists()).toBe(false)
    const signal = vi.mocked(http.get).mock.calls[0][1]?.signal
    ui.permissoes.vendas.visualizar = false
    await flushPromises()
    expect(wrapper.find('section').exists()).toBe(false)
    expect(signal?.aborted).toBe(true)
    wrapper.unmount()
  })
})
