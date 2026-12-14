import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { useUiStore } from '@/stores/ui/uiStore'
import { StoreRepository, type StoreModule } from '@/repositories/store-repository'
import { ContaRepository } from '@/repositories/conta-repository'
import { filterSidebarMenuByVisibility, sidebarMenuOptions } from '@/layouts/options'
import StorePage from './StorePage.vue'

vi.mock('@/repositories/store-repository', () => ({ StoreRepository: { listar: vi.fn(), ativar: vi.fn() } }))
vi.mock('@/repositories/conta-repository', () => ({ ContaRepository: { getParametros: vi.fn(), statusMercadoPago: vi.fn() } }))
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm: async () => true }) }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }) }))

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

it('exibe o menu API imediatamente após instalar o app em uma conta com menus personalizados', async () => {
  let ativo = false
  let menus = ['dashboard', 'configuracoes']
  const modulo = { id: 1, codigo: 'api', nome: 'API', categoria: "API's e Integrações", preco: 0, ativo: false, pendenteAtivacao: false } as StoreModule
  vi.mocked(StoreRepository.listar).mockImplementation(async () => ({
    data: [{ ...modulo, ativo }], resumo: { contaAtiva: true },
  }) as any)
  vi.mocked(ContaRepository.getParametros).mockImplementation(async () => ({ data: { menusVisiveis: [...menus] } }) as any)
  vi.mocked(ContaRepository.statusMercadoPago).mockResolvedValue(null as any)
  vi.mocked(StoreRepository.ativar).mockImplementation(async () => {
    ativo = true
    menus = [...menus, 'api']
    return { message: 'App gratuito ativado', data: { paymentLink: null } }
  })
  const ui = useUiStore()
  ui.usuarioLogged.permissao = 'root'
  ui.permissoes.admin = true
  ui.appModules = { api: false }
  ui.visibleMenuKeys = [...menus]
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: {} }] })
  await router.push('/')
  const wrapper = shallowMount(StorePage, { global: { plugins: [router] } })
  await flushPromises()
  await (wrapper.vm as any).adicionarAoPlano(modulo)
  await flushPromises()
  expect(StoreRepository.ativar).toHaveBeenCalledWith(1, 'PROPORCIONAL')
  expect(ui.appModules.api).toBe(true)
  expect(ui.visibleMenuKeys).toContain('api')
  const menu = filterSidebarMenuByVisibility(sidebarMenuOptions(ui.permissoes, ui.appModules), ui.visibleMenuKeys)
  expect(menu.find(item => item.key === 'api')).toMatchObject({ show: true, link: '/integracoes/api' })
  wrapper.unmount()
})
