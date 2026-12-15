import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import CoreIaWidget from './CoreIaWidget.vue'
const route = reactive({ name: 'produtos' })
const ui = reactive({ visibleMenuKeys: null as string[] | null, active: true, hasActiveModule: () => ui.active })
vi.mock('vue-router', () => ({ useRoute: () => route }))
vi.mock('@/stores/ui/uiStore', () => ({ useUiStore: () => ui }))
vi.mock('@/pages/agente/ChatPage.vue', () => ({ default: {
  props: ['embedded', 'active'], emits: ['close'],
  template: '<div><textarea aria-label="Mensagem de teste" /><button @click="$emit(\'close\')">Fechar chat</button></div>',
} }))
let wrapper: ReturnType<typeof mount>
beforeEach(() => { route.name = 'produtos'; ui.visibleMenuKeys = null; ui.active = true; localStorage.setItem('core-ia-widget-habilitado','true') })
afterEach(() => { wrapper?.unmount(); document.body.innerHTML = '' })
describe('Core IA flutuante — navegação por teclado', () => {
  it('não aparece quando o Core IA está oculto ou desinstalado', async () => {
    ui.visibleMenuKeys = ['clientes']
    wrapper = mount(CoreIaWidget)
    expect(wrapper.find('button[aria-controls]').exists()).toBe(false)
    ui.visibleMenuKeys = ['clientes', 'core-ia']
    await flushPromises()
    expect(wrapper.find('button[aria-controls]').exists()).toBe(true)
    ui.active = false
    await flushPromises()
    expect(wrapper.find('button[aria-controls]').exists()).toBe(false)
  })
  it('hover não abre o painel; clique abre e sair com o mouse não o fecha', async () => {
    wrapper = mount(CoreIaWidget, { attachTo: document.body })
    const launcher = wrapper.get('button[aria-controls="core-ia-panel"]')
    await launcher.trigger('mouseenter')
    expect(wrapper.get('#core-ia-panel').isVisible()).toBe(false)
    await launcher.trigger('click')
    await flushPromises()
    await launcher.trigger('mouseleave')
    await wrapper.get('#core-ia-panel').trigger('mouseenter')
    await wrapper.get('#core-ia-panel').trigger('mouseleave')
    expect(launcher.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('#core-ia-panel').isVisible()).toBe(true)
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(launcher.attributes('aria-expanded')).toBe('false')
    expect(wrapper.get('#core-ia-panel').isVisible()).toBe(false)
  })
  it('abre com foco no compositor e devolve o foco ao atalho quando fecha com Escape', async () => {
    wrapper = mount(CoreIaWidget, { attachTo: document.body })
    const launcher = wrapper.get('button[aria-controls="core-ia-panel"]')
    await launcher.trigger('click')
    await flushPromises()
    expect(launcher.attributes('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(wrapper.get('textarea').element)
    await wrapper.get('textarea').trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(wrapper.get('#core-ia-panel').isVisible()).toBe(false)
    expect(launcher.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(launcher.element)
  })
  it('remove o flutuante na rota do chat completo', async () => {
    wrapper = mount(CoreIaWidget)
    expect(wrapper.find('button[aria-controls]').exists()).toBe(true)
    route.name = 'ia'
    await flushPromises()
    expect(wrapper.find('button[aria-controls]').exists()).toBe(false)
    expect(wrapper.find('#core-ia-panel').exists()).toBe(false)
  })
})
