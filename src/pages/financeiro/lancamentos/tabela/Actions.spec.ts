import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import Actions from './Actions.vue'
import { PlanejamentoFinanceiroRepository as repo } from '@/repositories/planejamento-financeiro-repository'

vi.mock('@/repositories/planejamento-financeiro-repository', () => ({
  PlanejamentoFinanceiroRepository: { vinculo: vi.fn(), cartoes: vi.fn() },
}))
vi.mock('@/stores/ui/uiStore', () => ({ useUiStore: () => ({ permissoes: { financeiro: { visualizar: true, painel: true } }, visibleMenuKeys: null, hiddenSubmenuKeys: [], appModules: {} }) }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))
vi.mock('../modais/ExportarCobrancaPdf.vue', () => ({ default: { template: '<div />' } }))
enableAutoUnmount(afterEach)
const card = { id: 7, nome: 'Cartão Sicoob' }
const info = {
  id: 42, descricao: 'Compra QA', valorTotal: 100, dataLancamento: '2026-12-01', numeroParcelas: 1,
  podeVincular: true, podeDesvincular: false, motivo: null, cartao: null, faturas: [],
}
function render(extra = {}) {
  return mount(Actions, {
    attachTo: document.body,
    props: { data: { id: 42, tipo: 'DESPESA', origemSistema: 'MANUAL', parcelas: [], ...extra } as any },
    global: { stubs: {
      RouterLink: { template: '<a><slot /></a>' },
      ModalView: { props: ['open'], template: '<section v-if="open" data-modal><slot /><slot name="footer" /></section>' },
    } },
  })
}
async function openMenu(wrapper: ReturnType<typeof render>) {
  await wrapper.get('button[aria-haspopup="menu"]').trigger('keydown', { key: 'Enter' })
  await flushPromises()
}
const menuItems = () => Array.from(document.querySelectorAll('[role="menuitem"]'))
beforeEach(() => {
  setActivePinia(createPinia())
  vi.resetAllMocks()
  vi.mocked(repo.vinculo).mockResolvedValue(info)
  vi.mocked(repo.cartoes).mockResolvedValue([])
})

describe('Cartão no menu de ações do lançamento', () => {
  it('mostra apenas o botão de opções na linha e mantém o modal aberto após fechar o menu', async () => {
    const wrapper = render()
    expect(wrapper.findAll('button')).toHaveLength(1)
    expect(wrapper.text()).not.toContain('Vincular cartão')
    await openMenu(wrapper)
    const item = menuItems().find(node => node.textContent?.trim() === 'Vincular cartão')!
    expect(item).toBeTruthy()
    expect(repo.vinculo).not.toHaveBeenCalled()
    await new DOMWrapper(item).trigger('click')
    await flushPromises()
    expect(wrapper.get('button[aria-haspopup="menu"]').attributes('aria-expanded')).toBe('false')
    expect(wrapper.get('[data-modal]').text()).toContain('Compra QA')
    expect(repo.vinculo).toHaveBeenCalledWith(42)
  })

  it('oferece o cartão já vinculado dentro do menu para gerenciar o vínculo', async () => {
    vi.mocked(repo.vinculo).mockResolvedValue({ ...info, podeVincular: false, cartao: card } as any)
    const wrapper = render({ parcelas: [{ cartaoVinculo: { fatura: { cartao: card } } }] })
    expect(wrapper.text()).not.toContain('Cartão Sicoob')
    await openMenu(wrapper)
    const item = menuItems().find(node => node.textContent?.trim() === 'Cartão Sicoob')!
    expect(item).toBeTruthy()
    await new DOMWrapper(item).trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-modal]').text()).toContain('Cartão Sicoob')
  })

  it.each([{ tipo: 'RECEITA' }, { origemSistema: 'CARTAO' }])('mantém as outras ações e oculta o vínculo para %o', async extra => {
    const wrapper = render(extra)
    await openMenu(wrapper)
    const items = menuItems().map(node => node.textContent?.trim())
    expect(items).toContain('Editar dados')
    expect(items).not.toContain('Vincular cartão')
    expect(repo.vinculo).not.toHaveBeenCalled()
  })
})
