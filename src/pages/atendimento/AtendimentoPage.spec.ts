import { mount, shallowMount, flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AtendimentoPage from './AtendimentoPage.vue'
import { WhatsAppRepository } from '@/repositories/whatsapp-repository'

const mocks = vi.hoisted(() => ({
  route: { query: {} as Record<string, unknown> },
  replace: vi.fn(), on: vi.fn(), off: vi.fn(),
  toast: { error: vi.fn(), warning: vi.fn(), success: vi.fn(), info: vi.fn() },
}))
vi.mock('vue-router', async importOriginal => ({ ...await importOriginal<typeof import('vue-router')>(), useRoute: () => mocks.route, useRouter: () => ({ replace: mocks.replace }) }))
vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('vue-toastification', () => ({ useToast: () => mocks.toast }))
vi.mock('@/stores/ui/uiStore', () => ({ useUiStore: () => ({ permissoes: { admin: true }, hasActiveModule: () => false }) }))
vi.mock('@/pluguins/socket', () => ({ getSocket: () => ({ on: mocks.on, off: mocks.off }) }))
vi.mock('@/repositories/whatsapp-repository', () => ({ WhatsAppRepository: {
  listConversations: vi.fn(), listInstances: vi.fn(), listMessages: vi.fn(), markAsRead: vi.fn(),
} }))
vi.mock('@/repositories/cliente-repository', () => ({ ClienteRepository: {} }))
vi.mock('@/repositories/usuario-repository', () => ({ UsuarioRepository: {} }))
vi.mock('@/repositories/ia-repository', () => ({ IaRepository: {}, isIaQuotaError: () => false }))
const wrappers: ReturnType<typeof shallowMount>[] = []
beforeEach(() => {
  vi.clearAllMocks()
  mocks.route.query = {}
  vi.mocked(WhatsAppRepository.listConversations).mockResolvedValue({ items: [], summary: { byStatus: {}, unread: 0 } } as any)
  vi.mocked(WhatsAppRepository.listInstances).mockResolvedValue([])
  vi.mocked(WhatsAppRepository.listMessages).mockResolvedValue({ items: [] } as any)
})
afterEach(() => {
  wrappers.splice(0).forEach(w => w.unmount())
  vi.unstubAllGlobals()
})
describe('Abertura do chat de Atendimento', () => {
  it('monta a página, carrega a caixa e registra/limpa os eventos de socket', async () => {
    const w = shallowMount(AtendimentoPage, { global: { directives: { tooltip: {} } } })
    wrappers.push(w)
    await flushPromises()
    expect(w.text()).toContain('Atendimento')
    expect(WhatsAppRepository.listConversations).toHaveBeenCalledWith(expect.objectContaining({ status: 'ABERTA' }))
    expect(WhatsAppRepository.listInstances).toHaveBeenCalledOnce()
    expect(mocks.on).toHaveBeenCalledWith('whatsapp:mensagem:created', expect.any(Function))
    w.unmount()
    wrappers.pop()
    expect(mocks.off).toHaveBeenCalledWith('whatsapp:mensagem:created', expect.any(Function))
  })
  it('renderiza os controles reais e as caixas mesmo sem conversas', async () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
    vi.mocked(WhatsAppRepository.listInstances).mockResolvedValue(Array.from({ length: 7 }, (_, id) => ({ id: id + 1, nome: `Caixa QA ${id + 1}`, status: 'DESCONECTADA' })) as any)
    const w = mount(AtendimentoPage, { global: { directives: { tooltip: {} } } })
    wrappers.push(w)
    await flushPromises()
    expect(w.text()).toContain('Atendimento')
    expect(w.text()).toContain('Caixa QA 7')
    expect(w.text()).toContain('Selecione uma conversa')
  })
})
