import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { ref } from 'vue'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const control = vi.hoisted(() => ({ wide: null as any }))
vi.mock('@vueuse/core', async original => ({ ...await original<typeof import('@vueuse/core')>(), useMediaQuery: () => control.wide }))
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('@/pages/produtos/partials/Tabela.vue', () => ({ default: { name: 'Tabela', template: '<div data-testid="desktop-products" />' } }))
vi.mock('@/pages/produtos/partials/Mobile.vue', () => ({ default: { name: 'Mobile', template: '<div data-testid="mobile-products" />' } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn(), success: vi.fn() }) }))
vi.mock('./formulario/ModalProdutos.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./formulario/ModalReposicao.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./formulario/ModalDescarte.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./formulario/ModalRelatorio.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./formulario/ModalVariante.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./formulario/ModalFiltroProdutos.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./others/ModalCriarLote.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./others/GerarEtiquetas.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./others/ModalTipoCadastroProduto.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./others/ModalCatalogoLink.vue', () => ({ default: { template: '<div />' } }))

beforeEach(() => { setActivePinia(createPinia()); control.wide = ref(true) })
let Home: typeof import('./Home.vue')['default']
beforeAll(async () => { setActivePinia(createPinia()); Home = (await import('./Home.vue')).default }, 20000)
describe('Layout ativo da listagem de Produtos', () => {
  it('monta só uma listagem e desmonta a anterior ao cruzar o breakpoint', async () => {
    const wrapper = shallowMount(Home, { global: { stubs: { Tabela: false, Mobile: false } } })
    expect(wrapper.find('[data-testid="desktop-products"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="mobile-products"]').exists()).toBe(false)
    control.wide.value = false
    await flushPromises()
    expect(wrapper.find('[data-testid="desktop-products"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="mobile-products"]').exists()).toBe(true)
    control.wide.value = true
    await flushPromises()
    expect(wrapper.find('[data-testid="desktop-products"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="mobile-products"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
