import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import Home from './Home.vue'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { useUiStore } from '@/stores/ui/uiStore'
import { useContasFinanceirasStore } from '@/stores/lancamentos/useContasFinanceiras'
import { financialDateKey } from '@/utils/financialDate'
import PrevisaoMes from './PrevisaoMes.vue'

const toastError = vi.hoisted(() => vi.fn())
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('@/composables/useSocketEvent', () => ({ useSocketEvent: vi.fn() }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: toastError, success: vi.fn() }) }))
vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: { listarContas: vi.fn() },
}))

const contas = [
  {
    id: 1,
    nome: 'Banco principal',
    saldoInicial: '500.10',
    saldoAtual: '1000.10',
    ignorarNosCalculos: false,
  },
  { id: 2, nome: 'Conta de despesas', saldoInicial: '-50.05', saldoAtual: '-250.05' },
  {
    id: 3,
    nome: 'Conta excluída',
    saldoInicial: 9999,
    saldoAtual: 10500,
    ignorarNosCalculos: true,
  },
]
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-22T12:00:00Z'))
  vi.mocked(LancamentosRepository.listarContas).mockReset().mockResolvedValue({ data: contas })
  toastError.mockClear()
  vi.spyOn(console, 'log').mockImplementation(() => {})
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function render(mobile = false) {
  const pinia = createPinia()
  const ui = useUiStore(pinia)
  ui.isMobile = mobile
  ui.permissoes.financeiro.visualizar = true
  const wrapper = mount(Home, {
    global: {
      plugins: [pinia],
      stubs: {
        Tabela: true,
        ModalConta: true,
        ContaActions: true,
        RouterLink: { template: '<a><slot /></a>' },
        MobileBottomBar: { template: '<nav><slot /></nav>' },
        ModalView: {
          props: ['open'],
          template: '<section v-if="open"><slot /><slot name="footer" /></section>',
        },
      },
    },
  })
  return { wrapper, store: useContasFinanceirasStore(pinia) }
}
const metric = (w: ReturnType<typeof mount>, label: string) =>
  w.get(`[aria-label="${label}"] .metric-value`).text().replace(/\s+/g, ' ')

it.each([false, true])(
  'resume todas as contas no desktop/mobile (%s), sem incluir contas ignoradas nos saldos',
  async (mobile) => {
    const { wrapper } = render(mobile)
    await flushPromises()
    expect(metric(wrapper, 'Saldo atual')).toBe('R$ 750,05')
    expect(metric(wrapper, 'Saldo inicial')).toBe('R$ 450,05')
    expect(metric(wrapper, 'Contas cadastradas')).toBe('3')
    expect(metric(wrapper, 'Fora dos cálculos')).toBe('1')
    expect(wrapper.findAll('.compact-metric')).toHaveLength(5)
    expect(LancamentosRepository.listarContas).toHaveBeenCalledTimes(1)
  },
)

it('preserva os totais gerais ao buscar uma conta no celular', async () => {
  const { wrapper } = render(true)
  await flushPromises()
  await wrapper
    .findAll('button')
    .find((b) => b.text() === 'Busca')!
    .trigger('click')
  await wrapper.get('input[aria-label="Buscar contas"]').setValue('Conta excluída')
  await wrapper.get('input[aria-label="Buscar contas"]').trigger('keyup', { key: 'Enter' })
  expect(wrapper.findAll('article')).toHaveLength(1)
  expect(wrapper.get('article').text()).toContain('Conta excluída')
  expect(metric(wrapper, 'Saldo atual')).toBe('R$ 750,05')
  expect(metric(wrapper, 'Contas cadastradas')).toBe('3')
})

it('atualiza os indicadores depois de alterar a conta e preserva a última resposta em caso de falha', async () => {
  const { wrapper, store } = render()
  await flushPromises()
  vi.mocked(LancamentosRepository.listarContas).mockResolvedValueOnce({
    data: [{ ...contas[0], saldoAtual: '2000.25' }],
  })
  store.updateTable()
  await flushPromises()
  expect(metric(wrapper, 'Saldo atual')).toBe('R$ 2.000,25')
  expect(metric(wrapper, 'Contas cadastradas')).toBe('1')
  vi.mocked(LancamentosRepository.listarContas).mockRejectedValueOnce(new Error('indisponível'))
  store.updateTable()
  await flushPromises()
  expect(metric(wrapper, 'Saldo atual')).toBe('R$ 2.000,25')
  expect(toastError).toHaveBeenCalledWith('Erro ao carregar as contas')
})

it('distingue carregamento, lista vazia e erro inicial', async () => {
  let resolve!: (value: { data: typeof contas }) => void
  vi.mocked(LancamentosRepository.listarContas).mockReturnValueOnce(
    new Promise((done) => {
      resolve = done
    }),
  )
  const { wrapper } = render()
  await wrapper.vm.$nextTick()
  expect(wrapper.get('[aria-label="Saldo atual"]').attributes('aria-busy')).toBe('true')
  resolve({ data: [] })
  await flushPromises()
  expect(metric(wrapper, 'Saldo atual')).toBe('R$ 0,00')
  expect(metric(wrapper, 'Saldo previsto')).toBe('R$ 0,00')
  expect(metric(wrapper, 'Contas cadastradas')).toBe('0')
  vi.mocked(LancamentosRepository.listarContas).mockRejectedValueOnce(new Error('indisponível'))
  const failed = render()
  await flushPromises()
  expect(metric(failed.wrapper, 'Saldo atual')).toBe('—')
})

it('mantém saldos negativos e o saldo inicial de respostas sem saldo atual', async () => {
  vi.mocked(LancamentosRepository.listarContas).mockResolvedValueOnce({
    data: [{ id: 1, nome: 'Conta devedora', saldoInicial: '-200.25' }],
  })
  const { wrapper } = render()
  await flushPromises()
  expect(metric(wrapper, 'Saldo atual')).toBe('-R$ 200,25')
  expect(metric(wrapper, 'Saldo inicial')).toBe('-R$ 200,25')
})

it('inicia no mês atual e atualiza a previsão no resumo e nas contas do celular sem incluir ignoradas no total', async () => {
  const mes = financialDateKey().slice(0, 7)
  vi.mocked(LancamentosRepository.listarContas).mockResolvedValueOnce({ data: contas.map((c, i) => ({
    ...c, previsaoMes: mes, saldoPrevisto: [1200.15, -300.05, 12000][i],
    entradasPendentesMes: 250.05, saidasPendentesMes: 50,
  })) })
  const { wrapper, store } = render(true)
  await flushPromises()
  expect(LancamentosRepository.listarContas).toHaveBeenCalledWith(mes)
  expect(metric(wrapper, 'Saldo previsto')).toBe('R$ 900,10')
  expect(wrapper.findAll('article')[0].text().replace(/\s+/g, ' ')).toContain('Saldo previsto: R$ 1.200,15')
  vi.mocked(LancamentosRepository.listarContas).mockResolvedValueOnce({ data: [{
    ...contas[0], previsaoMes: '2027-01', saldoPrevisto: -100, entradasPendentesMes: 0, saidasPendentesMes: 1100.1,
  }] })
  wrapper.getComponent(PrevisaoMes).getComponent({ name: 'Calendarpicker' }).vm.$emit('update:modelValue', '2027-01')
  await flushPromises()
  expect(store.filters.previsaoMes).toBe('2027-01')
  expect(LancamentosRepository.listarContas).toHaveBeenLastCalledWith('2027-01')
  expect(metric(wrapper, 'Saldo previsto')).toBe('-R$ 100,00')
  expect(wrapper.get('article').text().replace(/\s+/g, ' ')).toContain('A pagar: R$ 1.100,10')
})

it('descarta respostas antigas ao alternar os meses e não apresenta a previsão anterior após falha', async () => {
  const { wrapper, store } = render(true)
  await flushPromises()
  let resolveOld!: (value: any) => void
  vi.mocked(LancamentosRepository.listarContas).mockReturnValueOnce(new Promise(done => { resolveOld = done }))
  store.filters.previsaoMes = '2027-02'
  await flushPromises()
  vi.mocked(LancamentosRepository.listarContas).mockResolvedValueOnce({ data: [{ ...contas[0], previsaoMes: '2027-03', saldoPrevisto: 200 }] })
  store.filters.previsaoMes = '2027-03'
  await flushPromises()
  resolveOld({ data: [{ ...contas[0], previsaoMes: '2027-02', saldoPrevisto: 999 }] })
  await flushPromises()
  expect(metric(wrapper, 'Saldo previsto')).toBe('R$ 200,00')
  vi.mocked(LancamentosRepository.listarContas).mockRejectedValueOnce(new Error('indisponível'))
  store.filters.previsaoMes = '2027-04'
  await flushPromises()
  expect(metric(wrapper, 'Saldo previsto')).toBe('—')
  expect(wrapper.get('article').text()).toContain('Saldo previsto: —')
  expect(metric(wrapper, 'Saldo atual')).toBe('R$ 1.000,10')
})
