import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ModalReserva from './ModalReserva.vue'
import { useReservaStore } from '@/stores/arena/reservaStore'

vi.mock('vue-toastification', () => ({
  useToast: () => ({ info: vi.fn(), error: vi.fn() }),
  POSITION: {}, TYPE: {},
}))
vi.mock('@/repositories/reservas-repository', () => ({ ArenaReservasRepository: {} }))
vi.mock('@/stores/clientes/useClientes', () => ({ useClientesStore: () => ({ openSave: vi.fn() }) }))
const slot = { template: '<div><slot /></div>' }
function setup(start: string, end: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const store = useReservaStore()
  Object.assign(store.form, { startAt: start, endAt: end })
  const wrapper = mount(ModalReserva, { global: { plugins: [pinia], stubs: {
    ModalView: slot,
    Calendarpicker: { name: 'Calendarpicker', props: ['modelValue'], emits: ['update:modelValue'], template: '<input />' },
    Select2Ajax: true, Select: slot, SelectContent: slot, SelectItem: slot, SelectTrigger: slot, SelectValue: true,
  } } })
  return { store, wrapper, picker: wrapper.findComponent({ name: 'Calendarpicker' }) }
}
beforeEach(() => vi.clearAllMocks())
describe('data da reserva', () => {
  it('atualiza os horários no cadastro ao escolher outro dia, preservando a duração', async () => {
    const start = new Date(2026, 11, 11, 14, 30)
    const end = new Date(2026, 11, 11, 16, 0)
    const { store, wrapper, picker } = setup(start.toISOString(), end.toISOString())
    await picker.vm.$emit('update:modelValue', new Date(2026, 11, 18))
    expect(new Date(store.form.startAt)).toEqual(new Date(2026, 11, 18, 14, 30))
    expect(new Date(store.form.endAt)).toEqual(new Date(2026, 11, 18, 16, 0))
    wrapper.unmount()
  })
  it('preserva reservas que terminam no dia seguinte', async () => {
    const { store, wrapper, picker } = setup(new Date(2026, 11, 11, 23).toISOString(), new Date(2026, 11, 12, 1).toISOString())
    await picker.vm.$emit('update:modelValue', new Date(2027, 0, 4))
    expect(new Date(store.form.startAt)).toEqual(new Date(2027, 0, 4, 23))
    expect(new Date(store.form.endAt)).toEqual(new Date(2027, 0, 5, 1))
    wrapper.unmount()
  })
  it('não grava uma data inválida no formulário', async () => {
    const start = new Date(2026, 11, 11, 14).toISOString()
    const { store, wrapper, picker } = setup(start, new Date(2026, 11, 11, 15).toISOString())
    await picker.vm.$emit('update:modelValue', new Date('inválida'))
    expect(store.form.startAt).toBe(start)
    wrapper.unmount()
  })
})
