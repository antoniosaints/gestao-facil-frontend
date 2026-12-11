import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Mobile from './Mobile.vue'
import { useProdutoStore } from '@/stores/produtos/useProduto'
import http from '@/utils/axios'

vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn(), success: vi.fn() }) }))
vi.mock('@/components/formulario/ModalView.vue', () => ({ default: { props: ['open'], template: '<div v-if="open"><slot /></div>' } }))
const response = (nome: string) => ({ data: { data: [{ id: 1, nome, status: 'ATIVO', preco: 12, codigo: 'SKU-1', variantePadraoId: 1 }], page: 1, pageSize: 10, total: 1, totalPages: 1 } })
beforeEach(() => { setActivePinia(createPinia()); vi.mocked(http.get).mockReset(); vi.spyOn(console, 'error').mockImplementation(() => {}) })

describe('Listagem mobile de Produtos', () => {
  it('preserva os cards na atualização e em falhas, com nova tentativa em vez de falso vazio', async () => {
    let reject: (error: Error) => void = () => {}
    vi.mocked(http.get).mockResolvedValueOnce(response('Camiseta') as any)
      .mockImplementationOnce(() => new Promise((_resolve, fail) => { reject = fail }))
      .mockResolvedValueOnce(response('Camiseta atualizada') as any)
    const wrapper = mount(Mobile)
    await flushPromises()
    useProdutoStore().updateTable()
    await flushPromises()
    expect(wrapper.find('article').text()).toContain('Camiseta')
    expect(wrapper.text()).toContain('Atualizando produtos')
    reject(new Error('Offline'))
    await flushPromises()
    expect(wrapper.find('article').text()).toContain('Camiseta')
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('Nenhum produto encontrado')
    await wrapper.findAll('button').find(button => button.text() === 'Tentar novamente')!.trigger('click')
    await flushPromises()
    expect(wrapper.find('article').text()).toContain('Camiseta atualizada')
    expect(wrapper.find('button[aria-label="Repor estoque"]').exists()).toBe(true)
    wrapper.unmount()
  })
  it('descarta respostas fora de ordem e cancela a consulta ao sair da listagem', async () => {
    const pending: Array<(value: any) => void> = []
    vi.mocked(http.get).mockImplementation(() => new Promise(resolve => { pending.push(resolve) }))
    const wrapper = mount(Mobile)
    const firstSignal = vi.mocked(http.get).mock.calls[0][1]!.signal as AbortSignal
    useProdutoStore().updateTable()
    await flushPromises()
    expect(firstSignal.aborted).toBe(true)
    pending[1](response('Resultado novo'))
    await flushPromises()
    pending[0](response('Resultado antigo'))
    await flushPromises()
    expect(wrapper.text()).toContain('Resultado novo')
    expect(wrapper.text()).not.toContain('Resultado antigo')
    useProdutoStore().updateTable()
    await flushPromises()
    const lastSignal = vi.mocked(http.get).mock.calls.at(-1)![1]!.signal as AbortSignal
    wrapper.unmount()
    expect(lastSignal.aborted).toBe(true)
  })
})

it('usa o mesmo endpoint e a mesma paginação do desktop, sem exigir pagination', async () => {
  useProdutoStore().setTableSearch('Camiseta')
  vi.mocked(http.get).mockResolvedValue({ data: { ...response('Camiseta').data, page: 2, total: 30, totalPages: 3 } })
  const wrapper = mount(Mobile)
  await flushPromises()
  expect(http.get).toHaveBeenCalledWith('/produtos', expect.objectContaining({
    signal: expect.any(AbortSignal),
    params: expect.objectContaining({ pageSize: 10, page: 1, search: 'Camiseta', listingMode: 'base', sortBy: 'id', order: 'asc' }),
  }))
  expect(wrapper.find('article').text()).toContain('Camiseta')
  expect(wrapper.text()).toContain('Página 2 de 3')
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  wrapper.unmount()
})

it('uma resposta inválida não derruba a tela nem apaga os registros; a nova tentativa recupera', async () => {
  vi.mocked(http.get).mockResolvedValueOnce(response('Produto visível'))
    .mockResolvedValueOnce({ data: '<html>Resposta inesperada</html>' })
    .mockResolvedValueOnce(response('Produto recuperado'))
  const wrapper = mount(Mobile)
  await flushPromises()
  useProdutoStore().updateTable()
  await flushPromises()
  expect(wrapper.find('article').text()).toContain('Produto visível')
  expect(wrapper.find('[role="alert"]').exists()).toBe(true)
  await wrapper.findAll('button').find(button => button.text() === 'Tentar novamente')!.trigger('click')
  await flushPromises()
  expect(wrapper.find('article').text()).toContain('Produto recuperado')
  wrapper.unmount()
})
