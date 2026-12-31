import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import http from '@/utils/axios'
import TabelaVendas from './TabelaVendas.vue'
import TabelaComandas from './TabelaComandas.vue'
import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import { saveServerTableState } from '@/composables/serverTableState'
const state = vi.hoisted(() => ({ store: null as any }))
vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('vue-router', () => ({ useRoute: () => ({ path: '/arena/teste' }) }))
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn(), success: vi.fn() }) }))
vi.mock('@/stores/ui/uiStore', () => ({
  useUiStore: () => ({ usuarioLogged: { permissao: 'root' } }),
}))
vi.mock('@/stores/arena/comandaStore', () => ({ useComandaStore: () => state.store }))
vi.mock('@/stores/vendas/useVenda', () => ({ useVendasStore: () => state.store }))
vi.mock('@/pages/vendas/ActionsVendas', () => ({
  deletarVenda: vi.fn(),
  estornarVenda: vi.fn(),
  gerarCupomVenda: vi.fn(),
  openModalFaturarVenda: vi.fn(),
}))
vi.mock('./ActionsComandas', () => ({ deletarComanda: vi.fn() }))
enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  state.store = reactive({
    filters: { update: false, status: undefined },
    updateTable: () => {
      state.store.filters.update = !state.store.filters.update
    },
  })
  vi.mocked(http.get)
    .mockReset()
    .mockResolvedValue({ data: { data: [], page: 1, pageSize: 10, total: 0, totalPages: 1 } })
})
for (const [name, component, api] of [
  ['vendas', TabelaVendas, '/vendas'],
  ['comandas', TabelaComandas, '/vendas/comandas'],
] as const)
  describe(`Arena — filtros de ${name}`, () => {
    it('mostra no calendário o período salvo e o preserva ao atualizar a tabela', async () => {
      const inicio = new Date(2026, 10, 5, 0).toISOString()
      const fim = new Date(2026, 10, 7, 23, 59, 59, 999).toISOString()
      saveServerTableState(`arena:${name}`, {
        pageIndex: 0,
        pageSize: 10,
        search: '',
        sorting: [],
        columnVisibility: {},
        filters: { inicio, fim, status: 'PENDENTE' },
      })
      const wrapper = mount(component, {
        global: { stubs: { Calendarpicker: true, RouterLink: { template: '<a><slot /></a>' } } },
      })
      await flushPromises()
      const dates = wrapper.getComponent(Calendarpicker).props('modelValue') as Date[]
      expect(dates.map((date) => date.toISOString())).toEqual([inicio, fim])
      state.store.updateTable()
      await flushPromises()
      expect(vi.mocked(http.get).mock.lastCall![1]!.params).toMatchObject({
        inicio,
        fim,
        status: 'PENDENTE',
      })
      expect(wrapper.getComponent(Calendarpicker).props('modelValue')).toEqual(dates)
    })
    it('envia o intervalo completo no contrato padrão e permite limpar', async () => {
      const wrapper = mount(component, {
        global: { stubs: { Calendarpicker: true, RouterLink: { template: '<a><slot /></a>' } } },
      })
      await flushPromises()
      const calendar = wrapper.getComponent(Calendarpicker)
      calendar.vm.$emit('update:modelValue', [
        new Date(2026, 11, 1, 12),
        new Date(2026, 11, 11, 12),
      ])
      await flushPromises()
      const call = vi.mocked(http.get).mock.lastCall!
      expect(call[0]).toBe(api)
      const params = call[1]!.params
      expect(params.page).toBe(1)
      expect(params.pageSize).toBe(10)
      expect(new Date(params.inicio).getHours()).toBe(0)
      expect(new Date(params.inicio).getDate()).toBe(1)
      expect(new Date(params.fim).getHours()).toBe(23)
      expect(new Date(params.fim).getDate()).toBe(11)
      calendar.vm.$emit('update:modelValue', null)
      await flushPromises()
      expect(vi.mocked(http.get).mock.lastCall![1]!.params).toMatchObject({
        inicio: '',
        fim: '',
        page: 1,
      })
    })
    it('aguarda o segundo dia do intervalo sem enviar datas inválidas', async () => {
      const wrapper = mount(component, {
        global: { stubs: { Calendarpicker: true, RouterLink: { template: '<a><slot /></a>' } } },
      })
      await flushPromises()
      vi.mocked(http.get).mockClear()
      wrapper
        .getComponent(Calendarpicker)
        .vm.$emit('update:modelValue', [new Date(2026, 11, 1), null])
      await flushPromises()
      expect(http.get).not.toHaveBeenCalled()
    })
  })
