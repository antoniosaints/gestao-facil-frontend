import { mount, flushPromises } from '@vue/test-utils'
import { reactive } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Modal from './ModalFaturarOs.vue'
import { OrdensServicoRepository } from '@/repositories/os-repository'

const store = reactive({ openModalFaturar: true, idMutation: 7 as number | null, idsFaturarMassa: [] as number[], ordemDetalhe: undefined, updateTable: vi.fn(), reloadDetalhes: vi.fn() })
const ui = reactive({ osLancamentoAutomatico: true })
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock('@/utils/axios', () => ({ default: { get: vi.fn(), post: vi.fn() } }))
vi.mock('@/stores/servicos/useOrdensServicos', () => ({ useOrdemServicoStore: () => store }))
vi.mock('@/stores/ui/uiStore', () => ({ useUiStore: () => ui }))
vi.mock('vue-toastification', () => ({ useToast: () => toast }))
vi.mock('@/repositories/os-repository', () => ({ OrdensServicoRepository: { efetivar: vi.fn(), gerarCobrancaPix: vi.fn() } }))
vi.mock('@/pages/financeiro/lancamentos/modais/FormularioCategorias.vue', () => ({ default: { template: '<span />' } }))
vi.mock('@/pages/financeiro/lancamentos/modais/FormularioContas.vue', () => ({ default: { template: '<span />' } }))
const slot = { template: '<div><slot /></div>' }
const render = () => mount(Modal, { global: { stubs: {
  ModalView: { props: ['open'], template: '<div v-if="open"><slot /></div>' },
  Calendarpicker: true, Select2Ajax: true, Switch: true,
  Select: slot, SelectTrigger: slot, SelectValue: slot, SelectContent: slot, SelectGroup: slot, SelectLabel: slot, SelectItem: slot,
} } })
beforeEach(() => {
  vi.clearAllMocks()
  Object.assign(store, { openModalFaturar: true, idMutation: 7, idsFaturarMassa: [] })
  ui.osLancamentoAutomatico = true
  vi.mocked(OrdensServicoRepository.efetivar).mockResolvedValue({})
})
describe('Faturamento de OS', () => {
  it('usa os padrões configurados sem exigir preencher os campos ocultos', async () => {
    const w = render()
    expect(w.text()).toContain('Configurações > Financeiro')
    await w.get('form').trigger('submit')
    await flushPromises()
    expect(OrdensServicoRepository.efetivar).toHaveBeenCalledWith(7, expect.objectContaining({ conta: null, categoria: null, lancamentoManual: true }))
    expect(store.openModalFaturar).toBe(false)
    expect(store.updateTable).toHaveBeenCalledOnce()
    w.unmount()
  })
  it('preserva a OS e o modal após erro para permitir corrigir e tentar novamente', async () => {
    vi.mocked(OrdensServicoRepository.efetivar).mockRejectedValueOnce({ response: { data: { message: 'Defina a conta e a categoria padrão das OS.' } } })
    const w = render()
    await w.get('form').trigger('submit')
    await flushPromises()
    expect(store.openModalFaturar).toBe(true)
    expect(store.idMutation).toBe(7)
    expect(store.updateTable).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith('Defina a conta e a categoria padrão das OS.', expect.any(Object))
    await w.get('form').trigger('submit')
    await flushPromises()
    expect(OrdensServicoRepository.efetivar).toHaveBeenCalledTimes(2)
    expect(store.openModalFaturar).toBe(false)
    w.unmount()
  })
  it('aplica os mesmos dados com referências vazias no faturamento em massa', async () => {
    store.idsFaturarMassa = [7, 8]
    const w = render()
    await w.get('form').trigger('submit')
    await flushPromises()
    expect(OrdensServicoRepository.efetivar).toHaveBeenCalledTimes(2)
    for (const id of [7, 8]) expect(OrdensServicoRepository.efetivar).toHaveBeenCalledWith(id, expect.objectContaining({ conta: null, categoria: null }))
    expect(store.openModalFaturar).toBe(false)
    w.unmount()
  })
})
