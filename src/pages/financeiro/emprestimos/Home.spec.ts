import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import Home from './Home.vue'
import http from '@/utils/axios'
import type { EmprestimosIndicadores } from '@/repositories/emprestimo-repository'

vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@/composables/useSocketEvent', () => ({ useSocketEvent: vi.fn() }))
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))

const rows = [41, 42].map((id, i) => ({
  id, cliente: { id: 28 + i, nome: ['Mariana Costa', 'João Silva'][i] },
  dataSaida: '2026-12-01T15:00:00Z', principalCentavos: 100000, totalCentavos: 110000,
  recebidoCentavos: 50000, parcelas: 10, pagas: 4, proximoVencimento: '2026-12-28T15:00:00Z',
  comprovanteEmAnalise: false, situacao: 'EM_ANDAMENTO',
}))
let resumo: EmprestimosIndicadores
let summaryError = false
enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
  summaryError = false
  resumo = { totalEmprestadoCentavos: 200000, recebidoCentavos: 45000, aReceberCentavos: 162000,
    emAtrasoCentavos: 21500, emprestimos: 12, parcelasRecebidas: 3, parcelasAbertas: 9, parcelasVencidas: 2 }
  vi.mocked(http.get).mockReset().mockImplementation(async (url) => {
    if (url === '/emprestimos/resumo') {
      if (summaryError) throw new Error('indisponível')
      return { data: { data: resumo } } as any
    }
    return { data: { data: rows, page: 1, pageSize: 10, total: 12, totalPages: 2 } } as any
  })
})
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })

async function render() {
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/financeiro/emprestimos', name: 'financeiro-emprestimos', component: Home },
    { path: '/clientes/:id', name: 'clientes-detalhes', component: { template: '<p>Perfil do cliente</p>' } },
  ] })
  await router.push('/financeiro/emprestimos')
  await router.isReady()
  const wrapper = mount(Home, { global: { plugins: [createPinia(), router], stubs: {
    Cadastro: true, Config: true,
    Detalhe: { name: 'Detalhe', props: ['open', 'id', 'podeExcluir'], template: '<div v-if="open" role="dialog">Empréstimo #{{ id }}</div>' },
    ModalView: { props: ['open'], template: '<section v-if="open"><slot /><slot name="footer" /></section>' },
  } } })
  await flushPromises()
  return { wrapper, router }
}
const metric = (wrapper: ReturnType<typeof mount>, label: string) =>
  wrapper.get(`[aria-label="${label}"] .metric-value`).text().replace(/\s+/g, ' ')

it('exibe os quatro indicadores de todos os resultados e abre o empréstimo pela linha, preservando o link do cliente', async () => {
  const { wrapper, router } = await render()
  expect(wrapper.findAll('.compact-metric')).toHaveLength(4)
  expect(metric(wrapper, 'Total emprestado')).toBe('R$ 2.000,00')
  expect(metric(wrapper, 'Recebido')).toBe('R$ 450,00')
  expect(metric(wrapper, 'A receber')).toBe('R$ 1.620,00')
  expect(metric(wrapper, 'Em atraso')).toBe('R$ 215,00')
  expect(wrapper.get('[aria-label="Total emprestado"]').text()).toContain('12 empréstimo(s)')
  const row = wrapper.get('tr[aria-label="Abrir empréstimo #41 de Mariana Costa"]')
  await row.findAll('td')[2].trigger('click')
  expect(wrapper.get('[role="dialog"]').text()).toBe('Empréstimo #41')
  wrapper.getComponent({ name: 'Detalhe' }).vm.$emit('update:open', false)
  await flushPromises()
  await row.get('a').trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.fullPath).toBe('/clientes/28')
  expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
})

it('abre o registro correto pelo teclado e atualiza o resumo com busca e filtros aplicados', async () => {
  const { wrapper } = await render()
  await wrapper.get('tr[aria-label="Abrir empréstimo #42 de João Silva"]').trigger('keydown', { key: 'Enter' })
  expect(wrapper.get('[role="dialog"]').text()).toBe('Empréstimo #42')
  await wrapper.get('input[type="search"]').setValue('#42')
  await vi.advanceTimersByTimeAsync(300)
  await flushPromises()
  expect(http.get).toHaveBeenCalledWith('/emprestimos/resumo', expect.objectContaining({ params: expect.objectContaining({ search: '#42', situacao: 'TODOS' }) }))
  await wrapper.findAll('button').find(button => button.text().startsWith('Filtros'))!.trigger('click')
  const before = vi.mocked(http.get).mock.calls.filter(([url]) => url === '/emprestimos/resumo').length
  wrapper.getComponent({ name: 'FormSelect' }).vm.$emit('update:modelValue', 'EM_ATRASO')
  await flushPromises()
  expect(vi.mocked(http.get).mock.calls.filter(([url]) => url === '/emprestimos/resumo')).toHaveLength(before)
  await wrapper.get('form#emprestimos-filtros').trigger('submit')
  await vi.advanceTimersByTimeAsync(300)
  await flushPromises()
  expect(http.get).toHaveBeenCalledWith('/emprestimos/resumo', expect.objectContaining({ params: expect.objectContaining({ search: '#42', situacao: 'EM_ATRASO' }) }))
})

it('distingue erro de zero, permite tentar novamente e preserva a última resposta quando a atualização falha', async () => {
  summaryError = true
  const { wrapper } = await render()
  expect(metric(wrapper, 'A receber')).toBe('—')
  expect(wrapper.get('[role="alert"]').text()).toContain('Não foi possível carregar os dados')
  summaryError = false
  resumo = Object.fromEntries(Object.keys(resumo).map(key => [key, 0])) as unknown as EmprestimosIndicadores
  await wrapper.findAll('button').find(button => button.text() === 'Tentar novamente')!.trigger('click')
  await flushPromises()
  expect(metric(wrapper, 'A receber')).toBe('R$ 0,00')
  summaryError = true
  await wrapper.get('button[aria-label="Atualizar empréstimos"]').trigger('click')
  await flushPromises()
  expect(metric(wrapper, 'A receber')).toBe('R$ 0,00')
  expect(wrapper.get('[role="alert"]').text()).toContain('última consulta concluída')
})
