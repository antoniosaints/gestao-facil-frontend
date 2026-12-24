import { createPinia, setActivePinia } from 'pinia'
import { enableAutoUnmount, flushPromises, shallowMount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InadimplenciaRepository } from '@/repositories/inadimplencia-repository'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import Home from './Home.vue'

vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('vue-router', async (original) => ({
  ...(await original<typeof import('vue-router')>()),
  useRoute: () => ({ fullPath: '/financeiro/inadimplencia' }),
}))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn() }) }))
vi.mock('@/repositories/inadimplencia-repository', () => ({
  InadimplenciaRepository: { listar: vi.fn(), resumo: vi.fn(), getConfig: vi.fn() },
}))
vi.mock('./LembreteModal.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./ConfiguracoesModal.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./CobrancaRapidaModal.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./AcoesCobrancaModal.vue', () => ({ default: { template: '<div />' } }))

enableAutoUnmount(afterEach)
beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  vi.mocked(InadimplenciaRepository.listar).mockResolvedValue({
    data: [], page: 1, pageSize: 10, total: 25, totalPages: 3,
  })
  vi.mocked(InadimplenciaRepository.resumo).mockResolvedValue({
    totalAReceber: 1850, totalAtrasado: 350,
    clientesInadimplentes: 2, lancamentosComLembrete: 5,
  })
  vi.mocked(InadimplenciaRepository.getConfig).mockResolvedValue({
    horaEnvio: 9, dias: [-1, 0, 1], mensagem: null, mensagemModelo: '',
  })
})

async function setup() {
  const wrapper = shallowMount(Home, {
    global: {
      renderStubDefaultSlot: true,
      stubs: { CompactMetricCard: false, CompactMetricRow: false },
      directives: { tooltip: {} },
    },
  })
  await flushPromises()
  const card = (label: string) => wrapper.get(`button[aria-label="${label}"]`)
  return { wrapper, card }
}

describe('Filtros dos cards de inadimplência', () => {
  it('filtra atrasados e todos a receber, preservando a busca e voltando à primeira página', async () => {
    const { wrapper, card } = await setup()
    expect(card('A receber').attributes('aria-pressed')).toBe('true')
    expect(wrapper.find('button[aria-label="Inadimplentes"]').exists()).toBe(false)
    expect(wrapper.find('button[aria-label="Com lembrete"]').exists()).toBe(false)
    await (wrapper.vm as any).irPara(3)
    await flushPromises()
    wrapper.getComponent(Input).vm.$emit('update:modelValue', 'Contrato')
    const before = vi.mocked(InadimplenciaRepository.listar).mock.calls.length
    await card('Atrasado').trigger('click')
    await flushPromises()
    expect(InadimplenciaRepository.listar).toHaveBeenCalledTimes(before + 1)
    expect(InadimplenciaRepository.listar).toHaveBeenLastCalledWith({
      search: 'Contrato', status: 'ATRASADOS', page: 1, pageSize: 10,
    })
    expect(card('Atrasado').attributes('aria-pressed')).toBe('true')
    expect(card('A receber').attributes('aria-pressed')).toBe('false')
    expect(wrapper.getComponent(ActiveFilterStatus).props('count')).toBe(2)
    expect(wrapper.get('[aria-label="A receber"]').text()).toContain('1.850,00')
    await card('A receber').trigger('click')
    await flushPromises()
    expect(InadimplenciaRepository.listar).toHaveBeenLastCalledWith({
      search: 'Contrato', status: 'TODOS', page: 1, pageSize: 10,
    })
    expect(card('A receber').attributes('aria-pressed')).toBe('true')
  })

  it('desmarca atrasados no segundo clique e sincroniza o destaque com o select e a limpeza', async () => {
    const { wrapper, card } = await setup()
    await card('Atrasado').trigger('click')
    await flushPromises()
    await card('Atrasado').trigger('click')
    await flushPromises()
    expect(InadimplenciaRepository.listar).toHaveBeenCalledTimes(3)
    expect(InadimplenciaRepository.listar).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'TODOS', page: 1 }),
    )
    expect(wrapper.getComponent(ActiveFilterStatus).props('count')).toBe(0)
    wrapper.getComponent(Select).vm.$emit('update:modelValue', 'A_VENCER')
    await flushPromises()
    expect(card('A receber').attributes('aria-pressed')).toBe('false')
    expect(card('Atrasado').attributes('aria-pressed')).toBe('false')
    wrapper.getComponent(Select).vm.$emit('update:modelValue', 'ATRASADOS')
    await flushPromises()
    expect(card('Atrasado').attributes('aria-pressed')).toBe('true')
    wrapper.getComponent(Input).vm.$emit('update:modelValue', 'Contrato')
    wrapper.getComponent(ActiveFilterStatus).vm.$emit('clear')
    await flushPromises()
    expect(InadimplenciaRepository.listar).toHaveBeenLastCalledWith({
      search: undefined, status: 'TODOS', page: 1, pageSize: 10,
    })
    expect(card('A receber').attributes('aria-pressed')).toBe('true')
    expect(wrapper.getComponent(ActiveFilterStatus).props('count')).toBe(0)
  })

  it('aplica uma nova busca ao clicar no card Todos a receber já selecionado, sem duplicar consultas', async () => {
    const { wrapper, card } = await setup()
    wrapper.getComponent(Input).vm.$emit('update:modelValue', 'Novo termo')
    await card('A receber').trigger('click')
    await flushPromises()
    expect(InadimplenciaRepository.listar).toHaveBeenCalledTimes(2)
    expect(InadimplenciaRepository.listar).toHaveBeenLastCalledWith({
      search: 'Novo termo', status: 'TODOS', page: 1, pageSize: 10,
    })
  })
})
