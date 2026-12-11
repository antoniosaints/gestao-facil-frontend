import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ModalFiltro from './ModalFiltro.vue'
import { useVendasStore } from '@/stores/vendas/useVenda'

vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn(), success: vi.fn() }) }))
const calendar = { name: 'Calendarpicker', props: ['modelValue'], emits: ['update:modelValue'], template: '<input />' }
function setup() {
  const pinia = createPinia(); setActivePinia(pinia)
  const open = ref(true), store = useVendasStore()
  const wrapper = mount(ModalFiltro, { global: { plugins: [pinia], provide: { openModalFiltroVendas: open }, stubs: {
    ModalView: { template: '<section><slot /></section>' },
    Calendarpicker: calendar, Select2Ajax: true,
  } } })
  return { wrapper, open, store, picker: wrapper.findComponent({ name: 'Calendarpicker' }) }
}
function action(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find(button => button.text() === text)!
}
beforeEach(() => vi.clearAllMocks())
describe('período dos filtros de vendas', () => {
  it('aplica e reabre os mesmos dias do calendário, inclusive no fim do mês', async () => {
    const { wrapper, open, store, picker } = setup()
    await picker.vm.$emit('update:modelValue', [new Date(2026, 11, 1), new Date(2026, 11, 31, 23, 59, 59)])
    await action(wrapper, 'Filtrar').trigger('click')
    expect(store.filters.periodo).toEqual({ inicio: '2026-12-01', fim: '2026-12-31' })
    open.value = true; await wrapper.vm.$nextTick()
    const dates = picker.props('modelValue') as Date[]
    expect(dates[0]).toEqual(new Date(2026, 11, 1))
    expect(dates[1]).toEqual(new Date(2026, 11, 31))
    wrapper.unmount()
  })
  it('mantém o filtro anterior até o intervalo estar completo', async () => {
    const { wrapper, open, store, picker } = setup()
    const updated = store.filters.update
    await picker.vm.$emit('update:modelValue', [new Date(2026, 11, 1), null])
    expect(action(wrapper, 'Filtrar').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[role="alert"]').text()).toContain('início e o fim')
    await action(wrapper, 'Filtrar').trigger('click')
    expect(store.filters.update).toBe(updated)
    expect(open.value).toBe(true)
    wrapper.unmount()
  })
  it('limpa o período e permite aplicar sem restrição de datas', async () => {
    const { wrapper, open, store, picker } = setup()
    await picker.vm.$emit('update:modelValue', [new Date(2026, 11, 1), new Date(2026, 11, 31)])
    await action(wrapper, 'Limpar').trigger('click')
    expect(store.filters.periodo).toEqual({ inicio: null, fim: null })
    open.value = true; await wrapper.vm.$nextTick()
    expect(picker.props('modelValue')).toBeNull()
    expect(action(wrapper, 'Filtrar').attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })
})
