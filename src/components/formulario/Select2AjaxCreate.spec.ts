import { mount, flushPromises } from '@vue/test-utils'
import { describe, it, expect, vi, afterEach } from 'vitest'
import Select2AjaxCreate from './Select2AjaxCreate.vue'
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))
vi.mock('@/utils/axios', () => ({ default: http }))
const stubs = {
  Select: { template: '<div><slot /></div>' },
  SelectTrigger: { template: '<button><slot /></button>' },
  SelectValue: { template: '<span><slot /></span>' },
  SelectContent: { template: '<div><slot /></div>' },
  SelectGroup: { template: '<div><slot /></div>' },
  SelectItem: { props: ['value'], template: '<button><slot /></button>' },
}
afterEach(() => {
  vi.clearAllMocks()
  vi.useRealTimers()
})
describe('Busca no seletor com criação', () => {
  it.each([
    ['Feijão', 'feijao'],
    ['Feijao', 'feijão'],
    ['Açúcar', 'ACUCAR'],
    ['Acucar', 'AÇÚCAR'],
  ])('reconhece %s ao pesquisar %s e não oferece criação duplicada', async (label, search) => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    http.get.mockResolvedValue({ data: { results: [{ id: 7, label }] } })
    const wrapper = mount(Select2AjaxCreate, {
      props: { url: '/clientes/select2', createUrl: '/clientes' },
      global: { stubs },
    })
    try {
      await flushPromises()
      await wrapper.get('input').setValue(search)
      expect(wrapper.text()).not.toContain('Criar cliente')
      await vi.advanceTimersByTimeAsync(300)
      await flushPromises()
      expect(wrapper.text()).toContain(label)
      expect(wrapper.text()).not.toContain('Criar cliente')
      expect(http.post).not.toHaveBeenCalled()
    } finally {
      wrapper.unmount()
    }
  })
  it('preserva os acentos do nome novo ao criar e normaliza sua composição Unicode', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    http.get.mockResolvedValue({ data: { results: [] } })
    http.post.mockResolvedValue({ data: { id: 8, nome: 'Feijão' } })
    const wrapper = mount(Select2AjaxCreate, {
      props: { url: '/clientes/select2', createUrl: '/clientes' },
      global: { stubs },
    })
    try {
      await flushPromises()
      await wrapper.get('input').setValue('  Feija\u0303o  ')
      await vi.advanceTimersByTimeAsync(300)
      await flushPromises()
      const button = wrapper.findAll('button').find((b) => b.text().includes('Criar cliente'))!
      await button.trigger('click')
      await flushPromises()
      expect(http.post).toHaveBeenCalledWith('/clientes', { nome: 'Feijão' })
      expect(wrapper.emitted('created')).toEqual([[{ id: 8, label: 'Feijão' }]])
    } finally {
      wrapper.unmount()
    }
  })
})
