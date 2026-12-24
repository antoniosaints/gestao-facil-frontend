import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { useProdutoStore } from '@/stores/produtos/useProduto'
import http from '@/utils/axios'
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'

vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn(), success: vi.fn() }) }))
vi.mock('@/components/formulario/ModalView.vue', () => ({ default: { props: ['open'], template: '<div v-if="open"><slot /></div>' } }))
const options = {
  status: [{ id: 'ATIVO', label: 'Ativo' }, { id: 'INATIVO', label: 'Inativo' }, { id: 'BLOQUEADO', label: 'Bloqueado' }],
  estoqueBaixo: [{ id: 'SIM', label: 'Somente estoque baixo' }, { id: 'NAO', label: 'Sem estoque baixo' }, { id: 'BAIXO', label: 'Estoque baixo com saldo positivo' }, { id: 'ESGOTADO', label: 'Esgotados' }],
  maisVendas: [{ id: 'SIM', label: 'Mais vendas' }],
  categoria: [{ id: 7, label: 'Metal' }],
}
const wrappers: ReturnType<typeof mount>[] = []
let ModalFiltro: typeof import('./ModalFiltroProdutos.vue')['default']
beforeAll(async () => { setActivePinia(createPinia()); ModalFiltro = (await import('./ModalFiltroProdutos.vue')).default }, 30000)
beforeEach(() => {
  setActivePinia(createPinia())
  vi.mocked(http.get).mockReset()
  vi.mocked(http.get).mockImplementation(async path => {
    const url = new URL(String(path), 'http://localhost')
    const kind = url.searchParams.get('kind') as keyof typeof options | null
    const entries = options[kind || 'categoria'] || []
    const id = url.searchParams.get('id')
    return { data: { results: id ? entries.filter(item => String(item.id) === id) : entries } } as any
  })
})
afterEach(() => { wrappers.splice(0).forEach(wrapper => wrapper.unmount()) })
function render(open = ref(true)) {
  const wrapper = mount(ModalFiltro, {
    global: {
      provide: { openModalFiltroProdutos: open },
      stubs: {
        Select: { name: 'Select', props: ['modelValue', 'open'], emits: ['update:modelValue', 'update:open'], template: '<div><slot /></div>' },
        SelectTrigger: { template: '<button type="button"><slot /></button>' },
        SelectValue: { template: '<span><slot /></span>' },
        SelectContent: { template: '<div><slot /></div>' },
        SelectGroup: { template: '<div><slot /></div>' },
        SelectItem: { props: ['disabled'], template: '<button type="button" :disabled="disabled"><slot /></button>' },
      },
    },
  })
  wrappers.push(wrapper)
  return { wrapper, open }
}
const selectors = (wrapper: ReturnType<typeof mount>) => wrapper.findAllComponents(Select2Ajax)
const button = (wrapper: ReturnType<typeof mount>, text: string) => wrapper.findAll('button').find(item => item.text() === text)!

describe('Filtros de Produtos', () => {
  it('abre sem tentar recuperar TODOS como uma opção selecionada', async () => {
    const { wrapper } = render()
    await flushPromises()
    expect(selectors(wrapper)[2].props('modelValue')).toBeNull()
    expect(selectors(wrapper)[3].props('modelValue')).toBeNull()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(vi.mocked(http.get).mock.calls.some(([url]) => new URL(String(url), 'http://localhost').searchParams.get('id') === 'TODOS')).toBe(false)
  })
  it('restaura filtros reais e aplica os IDs esperados pela listagem', async () => {
    const store = useProdutoStore()
    Object.assign(store.filters, { status: 'ATIVO', categoriaId: 7, estoqueBaixo: 'NAO', maisVendas: 'SIM' })
    const { wrapper, open } = render()
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(selectors(wrapper).map(selector => selector.props('modelValue'))).toEqual(['ATIVO', 7, 'NAO', 'SIM'])
    const updated = store.filters.update
    await button(wrapper, 'Filtrar').trigger('click')
    expect(store.filters).toMatchObject({ status: 'ATIVO', categoriaId: 7, estoqueBaixo: 'NAO', maisVendas: 'SIM' })
    expect(store.filters.update).not.toBe(updated)
    expect(open.value).toBe(false)
  })
  it.each(['BAIXO', 'ESGOTADO'] as const)('restaura e aplica o filtro %s selecionado pelo card', async value => {
    const store = useProdutoStore()
    store.filters.estoqueBaixo = value
    const { wrapper } = render()
    await flushPromises()
    expect(selectors(wrapper)[2].props('modelValue')).toBe(value)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    await button(wrapper, 'Filtrar').trigger('click')
    expect(store.filters.estoqueBaixo).toBe(value)
  })
  it('limpa filtros e reabre sem seleção indisponível', async () => {
    const store = useProdutoStore()
    Object.assign(store.filters, { status: 'ATIVO', categoriaId: 7, estoqueBaixo: 'SIM', maisVendas: 'SIM' })
    const { wrapper, open } = render()
    await flushPromises()
    await button(wrapper, 'Limpar').trigger('click')
    expect(store.filters).toMatchObject({ status: '', categoriaId: null, estoqueBaixo: 'TODOS', maisVendas: 'TODOS' })
    open.value = true
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(selectors(wrapper).map(selector => selector.props('modelValue'))).toEqual([null, null, null, null])
  })
  it('ao limpar uma seleção individual, aplica o valor sem restrição na consulta', async () => {
    const store = useProdutoStore()
    Object.assign(store.filters, { estoqueBaixo: 'SIM', maisVendas: 'SIM' })
    const { wrapper } = render()
    await flushPromises()
    for (const selector of selectors(wrapper).slice(2)) await selector.get('[aria-label="Limpar seleção"]').trigger('click')
    await flushPromises()
    await button(wrapper, 'Filtrar').trigger('click')
    expect(store.filters).toMatchObject({ estoqueBaixo: 'TODOS', maisVendas: 'TODOS' })
  })
})
