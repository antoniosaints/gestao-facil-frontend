import { reactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DataTable from './DataTable.vue'
import http from '@/utils/axios'

vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('vue-router', () => ({ useRoute: () => ({ path: '/produtos' }) }))
const response = (nome: string) => ({ data: { data: [{ id: 1, nome }], page: 1, pageSize: 10, total: 1, totalPages: 1 } })
beforeEach(() => { localStorage.clear(); vi.mocked(http.get).mockReset() })
afterEach(() => vi.restoreAllMocks())

describe('Feedback sutil da tabela de Produtos', () => {
  it('mostra skeleton ao carregar, anuncia o status sem ocupar espaço e preserva os dados após falha', async () => {
    let first: (value: any) => void = () => {}
    let failRefresh: (error: Error) => void = () => {}
    vi.mocked(http.get)
      .mockImplementationOnce(() => new Promise(resolve => { first = resolve }))
      .mockImplementationOnce(() => new Promise((_resolve, reject) => { failRefresh = reject }))
      .mockResolvedValueOnce(response('Produto atualizado') as any)
    const filters = reactive({ update: false })
    const wrapper = mount(DataTable, {
      attachTo: document.body,
      props: { api: '/produtos', columns: [{ accessorKey: 'nome', header: 'Nome' }], feedback: 'subtle', filters },
    })
    expect(wrapper.findAll('tbody tr[aria-hidden="true"]')).toHaveLength(10)
    expect(wrapper.find('.table-frame').attributes('aria-busy')).toBe('true')
    expect(wrapper.find('img[src*="spinner"]').exists()).toBe(false)
    first(response('Produto original'))
    await flushPromises()
    const search = wrapper.find('input[type="search"]')
    ;(search.element as HTMLInputElement).focus()
    filters.update = true
    await flushPromises()
    expect(wrapper.find('[role="status"]').classes()).toContain('sr-only')
    expect(wrapper.findAll('tbody tr[aria-hidden="true"]')).toHaveLength(10)
    expect(document.activeElement).toBe(search.element)
    failRefresh(new Error('Falha temporária'))
    await flushPromises()
    expect(wrapper.find('tbody').text()).toContain('Produto original')
    expect(wrapper.find('[role="alert"]').text()).toContain('Não foi possível carregar')
    await wrapper.findAll('button').find(button => button.text() === 'Tentar novamente')!.trigger('click')
    await flushPromises()
    expect(wrapper.find('tbody').text()).toContain('Produto atualizado')
    expect(wrapper.find('.table-frame').attributes('aria-busy')).toBe('false')
    wrapper.unmount()
  })
})
