import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { shallowMount, flushPromises, enableAutoUnmount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import Detalhes from './Detalhes.vue'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'

const confirm = vi.hoisted(() => vi.fn())
vi.mock('@/router', () => ({ default: { push: vi.fn(), back: vi.fn() } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm }) }))
vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: {
    get: vi.fn(),
    atualizarStatusRecorrencia: vi.fn().mockResolvedValue({}),
    estornarParcela: vi.fn().mockResolvedValue({}),
    estornarMultiplasParcelas: vi.fn().mockResolvedValue({ data: { estornadas: 1, ignoradas: [] } }),
  },
}))

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-21T15:00:00Z'))
  vi.clearAllMocks()
  confirm.mockResolvedValue(false)
})
afterEach(() => vi.useRealTimers())

function fixture() {
  return {
    id: 70,
    Uid: 'FIN_TESTE',
    tipo: 'RECEITA',
    status: 'PARCIAL',
    descricao: 'Mensalidade',
    recorrencia: {
      ativo: true,
      valorParcela: 70,
      frequencia: 'MENSAL',
      proximoVencimento: '2027-01-16',
      dataInicio: '2026-07-16',
      maximoEmAberto: 2,
      minimoGerado: 2,
      totalGerado: 3,
    },
    parcelas: [7, 8, 9].map((mes, i) => ({
      id: i + 1,
      numero: i + 1,
      valor: 70,
      pago: i === 0,
      valorPago: i === 0 ? 70 : undefined,
      vencimento: `2026-${String(mes).padStart(2, '0')}-16`,
      CobrancasFinanceiras: [],
    })),
  }
}
async function render(data = fixture()) {
  vi.mocked(LancamentosRepository.get).mockResolvedValue({ data } as any)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: Detalhes }],
  })
  await router.push('/?id=70')
  const wrapper = shallowMount(Detalhes, {
    global: {
      plugins: [createPinia(), router],
      renderStubDefaultSlot: true,
      directives: { tooltip: {} },
    },
  })
  await flushPromises()
  return wrapper
}
function resumo(wrapper: Awaited<ReturnType<typeof render>>) {
  return wrapper
    .get('[aria-label="Resumo financeiro"]')
    .findAll('p')
    .map((p) => p.text())
    .join(' ')
    .replace(/\s+/g, ' ')
}

it('pede AlertDialog antes de estornar, cancela sem requisição e bloqueia envio duplicado', async () => {
  const wrapper = await render()
  await (wrapper.vm as any).estornarParcela(1)
  expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ variant: 'alert-dialog', title: 'Estornar parcela' }))
  expect(LancamentosRepository.estornarParcela).not.toHaveBeenCalled()
  let decidir!: (value: boolean) => void
  confirm.mockImplementationOnce(() => new Promise<boolean>((resolve) => { decidir = resolve }))
  const pending = (wrapper.vm as any).estornarParcela(1)
  await (wrapper.vm as any).estornarParcela(1)
  expect(confirm).toHaveBeenCalledTimes(2)
  expect(LancamentosRepository.estornarParcela).not.toHaveBeenCalled()
  decidir(true)
  await pending
  expect(LancamentosRepository.estornarParcela).toHaveBeenCalledExactlyOnceWith(1)
})

it('o estorno em lote confirma a quantidade e mantém a seleção ao cancelar', async () => {
  const wrapper = await render()
  ;(wrapper.vm as any).selecao.selecionarPagas()
  await (wrapper.vm as any).estornarSelecionadas()
  expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ variant: 'alert-dialog', message: expect.stringContaining('1 parcela') }))
  expect(LancamentosRepository.estornarMultiplasParcelas).not.toHaveBeenCalled()
  expect((wrapper.vm as any).selecao.estaSelecionada(1)).toBe(true)
  confirm.mockResolvedValueOnce(true)
  await (wrapper.vm as any).estornarSelecionadas()
  expect(LancamentosRepository.estornarMultiplasParcelas).toHaveBeenCalledExactlyOnceWith([1])
})

it('distingue o dia financeiro do horário exato de cadastro em Brasília na virada do ano', async () => {
  const wrapper = await render({
    ...fixture(),
    dataLancamento: '2026-12-31T03:00:00.000Z',
    createdAt: '2027-01-01T02:59:59.123Z',
  } as any)
  expect(wrapper.text()).toContain('31/12/2026 23:59')
  expect(wrapper.text()).not.toContain('01/01/2027 02:59')
  expect(vi.mocked(LancamentosRepository.get)).toHaveBeenCalledWith(70)
})

it('mostra 70 recebidos e 140 a receber sem subtrair o pendente do recebido', async () => {
  const wrapper = await render()
  expect(resumo(wrapper)).toContain('Total lançado R$ 210,00')
  expect(resumo(wrapper)).toContain('Total recebido R$ 70,00')
  expect(resumo(wrapper)).toContain('A receber R$ 140,00')
  expect(resumo(wrapper)).toContain('R$ 140,00 2 parcela(s) vencida(s)')
  expect(wrapper.text()).not.toMatch(/Panorama rápido|Saldo do lançamento|-R\$/)
  expect(wrapper.text()).toContain('Vencida desde 16/08/2026')
})

it('mostra contas a pagar com valores positivos e sem atraso para parcelas futuras', async () => {
  const data = fixture()
  data.tipo = 'DESPESA'
  data.parcelas
    .filter((p) => !p.pago)
    .forEach((p) => {
      p.vencimento = '2027-01-16'
    })
  const wrapper = await render(data)
  expect(resumo(wrapper)).toContain('Total pago R$ 70,00')
  expect(resumo(wrapper)).toContain('A pagar R$ 140,00')
  expect(resumo(wrapper)).toContain('R$ 0,00 Sem parcelas vencidas')
  expect(wrapper.text()).toContain('Vence em 16/01/2027')
  expect(wrapper.text()).not.toContain('Vencida desde')
})

it('considera vencimento de hoje em Brasília pendente e prioriza a data mais antiga', async () => {
  const data = fixture()
  data.parcelas[1].vencimento = '2026-12-22'
  data.parcelas[2].vencimento = '2026-12-21T03:00:00Z'
  const wrapper = await render(data)
  expect(wrapper.text()).toMatch(/Próxima pendência · Parcela 3 de 3 · Vence em 21\/12\/2026/)
  expect(resumo(wrapper)).toContain('Sem parcelas vencidas')
})

it('não apresenta pendências ou atraso para parcelas já pagas', async () => {
  const data = fixture()
  data.status = 'PAGO'
  data.parcelas.forEach((p) => {
    p.pago = true
    p.valorPago = 70
  })
  const wrapper = await render(data)
  expect(resumo(wrapper)).toContain('Total recebido R$ 210,00')
  expect(resumo(wrapper)).toContain('A receber R$ 0,00')
  expect(wrapper.text()).toContain('Todas as parcelas foram concluídas.')
  expect(wrapper.text()).not.toContain('Vencida desde')
})

it('mantém a confirmação antes de encerrar a recorrência pelo menu secundário', async () => {
  const wrapper = await render()
  expect(wrapper.find('[aria-label="Mais ações da recorrência"]').exists()).toBe(true)
  const encerrar = wrapper
    .findAllComponents(DropdownMenuItem)
    .find((item) => item.text().includes('Encerrar recorrência'))!
  await encerrar.trigger('click')
  await flushPromises()
  expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ title: 'Encerrar recorrência' }))
  expect(LancamentosRepository.atualizarStatusRecorrencia).not.toHaveBeenCalled()
  confirm.mockResolvedValueOnce(true)
  await encerrar.trigger('click')
  await flushPromises()
  expect(LancamentosRepository.atualizarStatusRecorrencia).toHaveBeenCalledWith(70, {
    encerrar: true,
  })
})
