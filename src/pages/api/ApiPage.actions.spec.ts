import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ confirm: vi.fn(), excluir: vi.fn(), revogar: vi.fn(), listar: vi.fn(), success: vi.fn(), error: vi.fn() }))
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm: mocks.confirm }) }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: mocks.success, error: mocks.error }) }))
vi.mock('@/repositories/api-repository', () => ({
  ApiRepository: mocks,
  apiDocumentationUrl: 'http://localhost/api/integracao/docs',
  apiIntegrationUrl: 'http://localhost/api/integracao/v1',
}))
import ApiPage from './ApiPage.vue'

const token = { id: 'token-qa', nome: 'Integração QA', prefixo: 'gf_qa', permissoes: ['produtos:ler'], inicioEm: '2026-01-01', expiraEm: '2099-01-01', revogadoEm: '2026-12-01', ultimoUsoEm: null, createdAt: '2026-01-01' }
const createWrapper = () => mount(ApiPage, { global: { stubs: {
  DataTable: true, Calendarpicker: true, TokenPermissions: true,
  TokenActions: { props: ['token', 'disabled'], emits: ['remove', 'revoke'], template: '<button :disabled="disabled" @click="$emit(\'remove\')">Excluir teste</button>' },
} } })
describe('API token removal confirmation', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.listar.mockResolvedValue({ data: [token], total: 1, totalPages: 1, permissoes: [] })
    mocks.excluir.mockResolvedValue(undefined)
  })
  it('keeps a revoked token when deletion is cancelled', async () => {
    mocks.confirm.mockResolvedValue(false)
    const wrapper = createWrapper(); await flushPromises()
    await wrapper.findAll('button').find(b => b.text() === 'Excluir teste')!.trigger('click'); await flushPromises()
    expect(mocks.confirm).toHaveBeenCalledWith(expect.objectContaining({ title: 'Excluir token?', confirmText: 'Excluir token' }))
    expect(mocks.excluir).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Integração QA')
    wrapper.unmount()
  })
  it('deletes only after confirmation and refreshes the list', async () => {
    let decide!: (result: boolean) => void
    mocks.confirm.mockImplementation(() => new Promise<boolean>(resolve => { decide = resolve }))
    const wrapper = createWrapper(); await flushPromises()
    await wrapper.findAll('button').find(b => b.text() === 'Excluir teste')!.trigger('click'); await flushPromises()
    expect(mocks.excluir).not.toHaveBeenCalled()
    mocks.listar.mockResolvedValue({ data: [], total: 0, totalPages: 0, permissoes: [] })
    decide(true); await flushPromises()
    expect(mocks.excluir).toHaveBeenCalledExactlyOnceWith('token-qa')
    expect(mocks.revogar).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Nenhum token encontrado')
    wrapper.unmount()
  })
  it('keeps the token in the list when deletion fails', async () => {
    mocks.confirm.mockResolvedValue(true)
    mocks.excluir.mockRejectedValue({ response: { data: { message: 'Não foi possível excluir.' } } })
    const wrapper = createWrapper(); await flushPromises()
    await wrapper.findAll('button').find(b => b.text() === 'Excluir teste')!.trigger('click'); await flushPromises()
    expect(mocks.error).toHaveBeenCalledWith('Não foi possível excluir.')
    expect(wrapper.text()).toContain('Integração QA')
    wrapper.unmount()
  })
})
