import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, shallowMount } from '@vue/test-utils'
import { reactive } from 'vue'
import http from '@/utils/axios'
import TabelaVendas from './TabelaVendas.vue'
import TabelaComandas from './TabelaComandas.vue'
import Calendarpicker from '@/components/formulario/calendarpicker.vue'

const state = vi.hoisted(() => ({ store: null as any }))
vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn(), success: vi.fn() }) }))
vi.mock('@/stores/arena/comandaStore', () => ({ useComandaStore: () => ({}) }))
vi.mock('@/stores/vendas/useVenda', () => ({ useVendasStore: () => state.store }))
vi.mock('@/pages/vendas/ActionsVendas', () => ({ deletarVenda: vi.fn(), estornarVenda: vi.fn(), gerarCupomVenda: vi.fn(), openModalFaturarVenda: vi.fn() }))
enableAutoUnmount(afterEach)
beforeEach(() => {
  state.store = reactive({ filters: { update: false } })
  vi.mocked(http.get).mockReset().mockResolvedValue({data: { data: [], pagination: { page: 1, totalPages: 2 } }})
})
for (const [name, component] of [['vendas', TabelaVendas], ['comandas', TabelaComandas]] as const) describe(`Arena — período de ${name} no mobile`, () => {
  it('envia o intervalo completo, volta à primeira página e permite limpar', async () => {
    const wrapper = shallowMount(component, { global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } } })
    await flushPromises()
    const calendar = wrapper.getComponent(Calendarpicker)
    const inicio = new Date(2026, 11, 1, 12)
    const fim = new Date(2026, 11, 11, 12)
    calendar.vm.$emit('update:modelValue', [inicio, fim])
    await flushPromises()
    const params = vi.mocked(http.get).mock.lastCall![1]!.params
    expect(params.page).toBe(1)
    expect(new Date(params.inicio).getHours()).toBe(0)
    expect(new Date(params.inicio).getDate()).toBe(1)
    expect(new Date(params.fim).getHours()).toBe(23)
    expect(new Date(params.fim).getDate()).toBe(11)
    calendar.vm.$emit('update:modelValue', null)
    await flushPromises()
    expect(vi.mocked(http.get).mock.lastCall![1]!.params).toMatchObject({ inicio: undefined, fim: undefined, page: 1 })
  })
  it('aguarda o segundo dia do intervalo sem enviar datas inválidas', async () => {
    const wrapper = shallowMount(component, { global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } } })
    await flushPromises()
    vi.mocked(http.get).mockClear()
    wrapper.getComponent(Calendarpicker).vm.$emit('update:modelValue', [new Date(2026, 11, 1), null])
    await flushPromises()
    expect(http.get).not.toHaveBeenCalled()
  })
})
