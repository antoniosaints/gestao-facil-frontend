import { expect, it } from 'vitest'
import { StatusPagamentoFinanceiro as Status } from '@/types/schemas'
import { getLancamentoStatusBadge } from './statusBadge'

const parcela = (numero: number, pago: boolean, vencimento = '2026-12-10T03:00:00Z') => ({
  numero,
  pago,
  vencimento: new Date(vencimento),
  lancamentoId: 12,
  valor: 50,
})

it('mantém o agregado Parcial e seu progresso mesmo com parcelas em atraso', () => {
  const result = getLancamentoStatusBadge(
    {
      status: Status.PARCIAL,
      recorrente: true,
      parcelas: [parcela(1, true), parcela(2, false), parcela(3, false), parcela(4, false)],
    },
    '2026-12-20T12:00:00Z',
  )
  expect(result).toEqual({ status: 'PARCIAL', detail: '(1/4 · 25%)' })
})

it('mantém a identificação da recorrência fixa e exclui entrada do progresso', () => {
  const result = getLancamentoStatusBadge({
    status: Status.PARCIAL,
    recorrente: true,
    parcelas: [parcela(0, true), parcela(1, true), parcela(2, false)],
    recorrencia: { ativo: true } as any,
  })
  expect(result).toEqual({ status: 'PARCIAL', detail: '· Fixa (1/2)' })
})

it('usa Brasília para virar de pendente para atraso, preservando o dia do vencimento', () => {
  const lancamento = {
    status: Status.PENDENTE,
    recorrente: false,
    parcelas: [parcela(1, false, '2026-12-10T03:00:00Z')],
  }
  expect(getLancamentoStatusBadge(lancamento, '2026-12-11T02:59:59Z').status).toBe('PENDENTE')
  expect(getLancamentoStatusBadge(lancamento, '2026-12-11T03:00:00Z').status).toBe('ATRASADO')
})

it('preserva pago e trata cronograma ausente sem percentuais inválidos', () => {
  expect(
    getLancamentoStatusBadge({
      status: Status.PAGO,
      recorrente: true,
      parcelas: [parcela(1, true)],
    }),
  ).toEqual({ status: 'PAGO', detail: undefined })
  expect(getLancamentoStatusBadge({ status: Status.PENDENTE, recorrente: true })).toEqual({
    status: 'PENDENTE',
    detail: undefined,
  })
})
