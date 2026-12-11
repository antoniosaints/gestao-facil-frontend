import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const control = vi.hoisted(() => ({ wide: null as any }))
vi.mock('@vueuse/core', async original => ({ ...await original<typeof import('@vueuse/core')>(), useMediaQuery: () => control.wide }))
vi.mock('vue-router', async original => ({ ...await original<typeof import('vue-router')>(), useRoute: () => ({ path: '/produtos' }) }))
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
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

import http from '@/utils/axios'
vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))

beforeEach(() => {
  setActivePinia(createPinia())
  control.wide = ref(true)
  vi.mocked(http.get).mockReset()
  vi.mocked(http.get).mockImplementation(async (url) => {
    if (url !== '/produtos') throw new Error('Rota mobile legada indisponível')
    return { data: { data: [{ id: 1, nome: 'Produto preservado', status: 'ATIVO', preco: 12, codigo: 'SKU-1', variantePadraoId: 1 }], page: 1, pageSize: 10, total: 1, totalPages: 1 } } as any
  })
})
let Home: typeof import('./Home.vue')['default']
beforeAll(async () => { setActivePinia(createPinia()); Home = (await import('./Home.vue')).default }, 30000)

describe('Produtos ao alternar desktop e mobile', () => {
  it('consulta o mesmo contrato, mantém ações disponíveis e não falha após alternâncias repetidas', async () => {
    const wrapper = mount(Home, { global: { renderStubDefaultSlot: true, stubs: { Tabela: false, Mobile: false, DataTable: false, FlexRender: false, RouterLink: { template: '<a><slot /></a>' } } } })
    await flushPromises()
    expect(vi.mocked(http.get).mock.calls).toHaveLength(1)
    for (let index = 0; index < 3; index++) {
      control.wide.value = false
      await flushPromises()
      expect(wrapper.find('article').text()).toContain('Produto preservado')
      expect(wrapper.find('button[aria-label="Editar produto"]').exists()).toBe(true)
      expect(wrapper.find('[role="alert"]').exists()).toBe(false)
      control.wide.value = true
      await flushPromises()
      expect(wrapper.find('article').exists()).toBe(false)
      expect(wrapper.text()).toContain('Produto preservado')
    }
    expect(vi.mocked(http.get).mock.calls.every(([url]) => url === '/produtos')).toBe(true)
    expect(vi.mocked(http.get).mock.calls).toHaveLength(7)
    wrapper.unmount()
  }, 15000)
})
