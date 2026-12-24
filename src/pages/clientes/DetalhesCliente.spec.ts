import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import DetalhesCliente from './DetalhesCliente.vue'
import ClientePerfilSidebar from './partials/ClientePerfilSidebar.vue'
import ClienteFinanceiroResumo from './partials/ClienteFinanceiroResumo.vue'
import { Button } from '@/components/ui/button'
import { ClienteRepository } from '@/repositories/cliente-repository'
import { useClientesStore } from '@/stores/clientes/useClientes'
import { useUiStore } from '@/stores/ui/uiStore'

vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('vue-toastification', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }),
}))
vi.mock('@/repositories/cliente-repository', () => ({
  ClienteRepository: { getStats: vi.fn(), get: vi.fn() },
}))
const stats = {
  cliente: { id: 28, nome: 'Cliente de teste', tipo: 'CLIENTE', status: 'ATIVO' },
  vendas: { total: 1800, quantidade: 3, lucroEstimado: 400 },
  os: { total: 200, quantidade: 1 },
  financeiro: { pendenteReceber: 100, pendentePagar: 20 },
  score: { valor: 72, faixa: 'BOM' },
}
const wrappers: ReturnType<typeof shallowMount>[] = []
beforeEach(() => {
  vi.mocked(ClienteRepository.getStats).mockReset().mockResolvedValue(stats)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.restoreAllMocks()
})
async function render(path = '/clientes/28') {
  const pinia = createPinia()
  setActivePinia(pinia)
  const ui = useUiStore()
  vi.spyOn(ui, 'loadAppModules').mockResolvedValue({})
  const edit = vi.spyOn(useClientesStore(), 'openUpdate').mockResolvedValue()
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/clientes/:id', name: 'clientes-detalhes', component: { render: () => null } },
    ],
  })
  await router.push(path)
  const wrapper = shallowMount(DetalhesCliente, {
    global: { plugins: [pinia, router], renderStubDefaultSlot: true },
  })
  wrappers.push(wrapper)
  await flushPromises()
  return { wrapper, edit, ui, router }
}

it('carrega o cliente e fornece os mesmos dados ao painel financeiro e à lateral', async () => {
  const { wrapper } = await render()
  expect(ClienteRepository.getStats).toHaveBeenCalledWith(28)
  expect(wrapper.text()).toContain('Cliente de teste')
  expect(wrapper.findComponent(ClientePerfilSidebar).props()).toMatchObject({
    cliente: stats.cliente,
    vendas: stats.vendas,
    ordens: stats.os,
    financeiro: stats.financeiro,
  })
  expect(wrapper.findComponent(ClienteFinanceiroResumo).props()).toMatchObject({
    financeiro: stats.financeiro,
    score: stats.score,
  })
})

it('o botão de edição na lateral abre o cadastro do cliente atual', async () => {
  const { wrapper, edit } = await render()
  wrapper.findComponent(ClientePerfilSidebar).vm.$emit('editar')
  await flushPromises()
  expect(edit).toHaveBeenCalledWith(28)
})

it('oferece nova tentativa quando falha o carregamento do cliente', async () => {
  vi.mocked(ClienteRepository.getStats).mockRejectedValueOnce(new Error('Offline'))
  const { wrapper } = await render()
  expect(wrapper.text()).toContain('Falha ao carregar estatisticas')
  await wrapper
    .findAllComponents(Button)
    .find((button) => button.text() === 'Tentar novamente')!
    .trigger('click')
  await flushPromises()
  expect(ClienteRepository.getStats).toHaveBeenCalledTimes(2)
  expect(wrapper.findComponent(ClientePerfilSidebar).exists()).toBe(true)
})

it.each(['vendas', 'lancamentos', 'ordens'] as const)(
  'abre a aba %s indicada pelo link e mantém o cliente da listagem',
  async (tab) => {
    const { wrapper } = await render(`/clientes/28?tab=${tab}`)
    expect((wrapper.vm as any).displayTab).toBe(tab)
    expect(wrapper.html()).toContain('cliente-id="28"')
  },
)

it('sincroniza a troca de abas com a URL, preserva outros parâmetros e aceita voltar ao resumo', async () => {
  const { wrapper, router } = await render('/clientes/28?tab=vendas&origem=lista')
  ;(wrapper.vm as any).displayTab = 'lancamentos'
  await flushPromises()
  expect(router.currentRoute.value.query).toEqual({ tab: 'lancamentos', origem: 'lista' })
  await router.replace('/clientes/28?tab=ordens')
  await flushPromises()
  expect((wrapper.vm as any).displayTab).toBe('ordens')
  await router.push('/clientes/29')
  await flushPromises()
  expect((wrapper.vm as any).displayTab).toBe('resumo')
})

it.each(['tab=inexistente', 'tab=vendas&tab=ordens'])(
  'usa o resumo para parâmetro inválido: %s',
  async (query) => {
    const { wrapper } = await render(`/clientes/28?${query}`)
    expect((wrapper.vm as any).displayTab).toBe('resumo')
  },
)
