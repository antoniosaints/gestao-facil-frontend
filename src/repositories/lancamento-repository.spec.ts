import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { LancamentosRepository } from './lancamento-repository'
import http from '@/utils/axios'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { financialDatePayload } from '@/utils/financialDate'

vi.mock('@/utils/axios', () => ({
  default: { post: vi.fn().mockResolvedValue({ data: {} }), get: vi.fn() },
}))
beforeEach(() => vi.clearAllMocks())
afterEach(() => vi.useRealTimers())

it('inicia e reabre o formulário no dia de Brasília, mesmo depois da virada UTC', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-08T02:30:00Z'))
  setActivePinia(createPinia())
  const store = useLancamentosStore()
  expect(financialDatePayload(store.form.dataLancamento!)).toBe('2026-12-07')
  vi.mocked(http.get).mockResolvedValue({
    data: {
      data: {
        id: 1,
        tipo: 'RECEITA',
        formaPagamento: 'PIX',
        dataLancamento: '2026-12-08T02:30:00Z',
        dataEntrada: '2026-12-07T03:00:00Z',
      },
    },
  })
  await store.openUpdate(1)
  expect(financialDatePayload(store.form.dataLancamento!)).toBe('2026-12-07')
  expect(financialDatePayload(store.form.dataEntrada!)).toBe('2026-12-07')
})

it('envia os dias selecionados sem serializar o horário UTC do calendário', async () => {
  const selected = new Date(2026, 11, 7, 23, 30)
  const payload: any = {
    descricao: 'Noturno',
    dataLancamento: selected,
    dataEntrada: selected,
    recorrencia: { dataInicio: selected, dataFim: null },
  }
  await LancamentosRepository.save(payload)
  expect(http.post).toHaveBeenLastCalledWith('/lancamentos', {
    descricao: 'Noturno',
    dataLancamento: '2026-12-07',
    dataEntrada: '2026-12-07',
    recorrencia: { dataInicio: '2026-12-07', dataFim: null },
  })
  await LancamentosRepository.atualizarLancamento(1, payload)
  expect(http.post).toHaveBeenLastCalledWith(
    '/lancamentos/1/atualizar-basico',
    expect.objectContaining({ dataLancamento: '2026-12-07' }),
  )
  expect(payload.dataLancamento).toBe(selected)
})
