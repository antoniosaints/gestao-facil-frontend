import { reactive } from 'vue'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import http from '@/utils/axios'

const state = vi.hoisted(() => ({ store: null as any }))
vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn(), success: vi.fn() }) }))
vi.mock('@/stores/servicos/useServicos', () => ({ useServicoStore: () => state.store }))
vi.mock('@/stores/servicos/useOrdensServicos', () => ({ useOrdemServicoStore: () => state.store }))
vi.mock('@/stores/assinaturas/useAssinaturas', () => ({ useAssinaturasStore: () => state.store }))
vi.mock('@/stores/usuarios/useUsuarios', () => ({ useUsuarioStore: () => state.store }))
vi.mock('@/stores/vendas/useVenda', () => ({ useVendasStore: () => state.store }))
vi.mock('@/stores/lancamentos/useLancamentos', () => ({ useLancamentosStore: () => state.store }))
vi.mock('@/stores/lancamentos/useCobrancas', () => ({ useCobrancasFinanceirasStore: () => ({}) }))
vi.mock('@/stores/ui/uiStore', () => ({ useUiStore: () => ({ hasActiveModule: () => false, canCreateCharge: false }) }))
vi.mock('@/pages/vendas/ActionsVendas', () => ({ deletarVenda: vi.fn(), emitirNotaFiscalVenda: vi.fn(), enviarComprovanteVenda: vi.fn(), estornarVenda: vi.fn(), gerarCupomVenda: vi.fn(), openModalFaturarVenda: vi.fn() }))
vi.mock('@/pages/vendas/saleFiscalConfig', () => ({ loadSaleFiscalConfig: async () => null }))
const response = (name: string) => ({ data: { data: [{ id: 1, Uid: name, nome: name, descricao: name, nomeContrato: name, resumo: { itens: 1, assinaturasVinculadas: 0 }, assinatura: { id: 1, nomeContrato: name, cliente: name }, produto: { nome: name }, status: 'ABERTA', preco: 12, valor: 12, data: '2026-12-01', dataLancamento: '2026-12-01', parcelas: [], ItensOrdensServico: [] }], pagination: { page: 1, totalPages: 2 } } })
const modules = [
  ['Serviços', () => import('@/pages/servicos/tabela/Mobile.vue')],
  ['Ordens de serviço', () => import('@/pages/servicos/os/tabela/Mobile.vue')],
  ['Vendas', () => import('@/pages/vendas/Home/MobileVendas.vue')],
  ['Usuários', () => import('@/pages/usuarios/tabela/Mobile.vue')],
  ['Contratos', () => import('@/pages/assinaturas/components/AssinaturasMobile.vue')],
  ['Planos', () => import('@/pages/assinaturas/components/PlanosMobile.vue')],
  ['Cobranças', () => import('@/pages/assinaturas/components/CobrancasMobile.vue')],
  ['Comodatos', () => import('@/pages/assinaturas/components/ComodatosMobile.vue')],
  ['Lançamentos', () => import('@/pages/financeiro/lancamentos/tabela/Mobile.vue')],
] as const
beforeEach(() => {
  vi.mocked(http.get).mockReset()
  const filters = reactive({ update: 0 })
  state.store = reactive({ filters, planosFilters: filters, assinaturasFilters: filters, cobrancasFilters: filters, comodatosFilters: filters, tableSearch: '', selectedIds: [], form: {}, updateTable: vi.fn(), setTableSearch: vi.fn(), clearSearchToken: 0 })
})
for (const [name, load] of modules) describe(name, () => {
  it('preserva registros durante atualização/erro e permite tentar novamente', async () => {
    let fail!: (error: Error) => void
    vi.mocked(http.get).mockResolvedValueOnce(response('Registro visível'))
      .mockImplementationOnce(() => new Promise((_yes, no) => { fail = no }))
      .mockResolvedValueOnce(response('Registro atualizado'))
    const Component = (await load()).default
    const wrapper = shallowMount(Component, { global: { renderStubDefaultSlot: true, stubs: { MobileBottomBar: false, RefreshFeedback: false, ListLoadingState: false, RouterLink: { template: '<a><slot /></a>' }, EntityLink: { props: ['label'], template: '<span>{{ label }}</span>' } } } })
    await flushPromises()
    expect(wrapper.text()).toContain('Registro visível')
    if (['Serviços', 'Ordens de serviço', 'Vendas', 'Lançamentos'].includes(name)) {
      expect(wrapper.emitted('loading-change')).toEqual([[true], [false]])
    }
    state.store.filters.update++
    await flushPromises()
    expect(wrapper.text()).toContain('Registro visível')
    expect(wrapper.text()).toContain('Atualizando dados')
    fail(new Error('Offline'))
    await flushPromises()
    expect(wrapper.text()).toContain('Registro visível')
    expect(wrapper.text()).toContain('última consulta')
    expect(wrapper.text()).not.toContain('Nenhum item encontrado')
    await wrapper.findAllComponents({ name: 'Button' }).find(button => button.text() === 'Tentar novamente')!.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Registro atualizado')
    wrapper.unmount()
  }, 20000)
})

for (const [name, load] of modules) describe(`${name} — navegação mobile`, () => {
  it('pagina nos dois sentidos, reaplica filtros na primeira página e preserva parâmetros', async () => {
    vi.mocked(http.get).mockImplementation(async (_url, config) => {
      const result = response('Registro navegável')
      result.data.pagination.page = Number(config?.params?.page || 1)
      return result as any
    })
    state.store.filters.modalidade = 'PARCELADOS'
    state.store.filters.status = 'PENDENTE'
    const Component = (await load()).default
    const wrapper = shallowMount(Component, { global: { renderStubDefaultSlot: true, stubs: {
      MobileBottomBar: false, RouterLink: { template: '<a><slot /></a>' },
      EntityLink: { props: ['label'], template: '<span>{{ label }}</span>' },
    } } })
    await flushPromises()
    const nav = wrapper.get('nav[aria-label="Ações desta página"]')
    const next = nav.findAll('button').find(button => button.text().includes('Próximo'))!
    const previous = nav.findAll('button').find(button => button.text().includes('Anterior'))!
    expect(previous.attributes('disabled')).toBeDefined()
    await next.trigger('click')
    await flushPromises()
    expect(vi.mocked(http.get).mock.lastCall?.[1]?.params.page).toBe(2)
    expect(next.attributes('disabled')).toBeDefined()
    await previous.trigger('click')
    await flushPromises()
    expect(vi.mocked(http.get).mock.lastCall?.[1]?.params.page).toBe(1)
    await next.trigger('click')
    await flushPromises()
    state.store.filters.update++
    await flushPromises()
    expect(vi.mocked(http.get).mock.lastCall?.[1]?.params.page).toBe(1)
    if (name === 'Lançamentos') expect(vi.mocked(http.get).mock.lastCall?.[1]?.params.modalidade).toBe('PARCELADOS')
    if (name === 'Vendas') expect(vi.mocked(http.get).mock.lastCall?.[1]?.params.status).toBe('PENDENTE')
    wrapper.unmount()
  }, 20000)
})
