import { expect, it } from 'vitest'
import { StatusPagamentoFinanceiro as Status } from '@/types/schemas'
import { getLancamentoStatusBadge, getParcelaStatusBadge } from './statusBadge'
import type { ModalidadeLancamento } from './modalidade'

const now = '2026-12-10T12:00:00Z'
const modalidades: ModalidadeLancamento[] = ['AVISTA', 'PARCELADO', 'RECORRENTE']
const parcela = (numero: number, pago: boolean, dia = '2026-12-10') => ({
  numero,
  pago,
  vencimento: new Date(`${dia}T03:00:00Z`),
  lancamentoId: 12,
  valor: 50,
})
const lancamento = (
  modalidade: ModalidadeLancamento,
  parcelas: ReturnType<typeof parcela>[],
  status = Status.PARCIAL,
) => ({
  status,
  parcelas,
  recorrente: modalidade !== 'AVISTA',
  recorrencia: modalidade === 'RECORRENTE' ? ({ id: 1, ativo: true } as any) : null,
})

it.each(modalidades)(
  'prioriza atraso mesmo com pagamentos parciais ou vencimento próximo em %s',
  (modalidade) => {
    const data = lancamento(modalidade, [
      parcela(1, true),
      parcela(2, false, '2026-12-09'),
      parcela(3, false, '2026-12-11'),
    ])
    expect(getLancamentoStatusBadge(data, now)).toEqual({
      status: 'ATRASADO',
      detail: modalidade === 'PARCELADO' ? '(1/3)' : undefined,
    })
    expect(data.status).toBe(Status.PARCIAL)
  },
)

it.each(modalidades)('preserva quitação em %s mesmo com vencimentos antigos', (modalidade) => {
  expect(
    getLancamentoStatusBadge(
      lancamento(modalidade, [parcela(1, true, '2026-01-01'), parcela(2, true)]),
      now,
    ),
  ).toEqual({ status: 'PAGO', detail: modalidade === 'PARCELADO' ? '(2/2)' : undefined })
})

it.each(modalidades)('considera hoje e os próximos três dias como Vencendo em %s', (modalidade) => {
  for (const dia of ['2026-12-10', '2026-12-11', '2026-12-13']) {
    expect(
      getLancamentoStatusBadge(
        lancamento(modalidade, [parcela(1, true), parcela(2, false, dia)]),
        now,
      ),
    ).toEqual({ status: 'VENCENDO', detail: modalidade === 'PARCELADO' ? '(1/2)' : undefined })
  }
})

it.each(modalidades)(
  'fora do prazo de três dias, mostra a situação adequada para %s',
  (modalidade) => {
    expect(
      getLancamentoStatusBadge(
        lancamento(modalidade, [parcela(1, true), parcela(2, false, '2026-12-14')]),
        now,
      ),
    ).toEqual({
      status: modalidade === 'AVISTA' ? 'PENDENTE' : 'EM_DIA',
      detail: modalidade === 'PARCELADO' ? '(1/2)' : undefined,
    })
  },
)

it('parcelado quitado mostra (9/9), exclui entrada e não apresenta percentual', () => {
  const data = lancamento('PARCELADO', [
    parcela(0, true),
    ...Array.from({ length: 9 }, (_, i) => parcela(i + 1, true)),
  ])
  expect(getLancamentoStatusBadge(data, now)).toEqual({ status: 'PAGO', detail: '(9/9)' })
})

it('inclui entrada vencida e não paga ao identificar atraso', () => {
  expect(
    getLancamentoStatusBadge(
      lancamento('RECORRENTE', [parcela(0, false, '2026-12-09'), parcela(1, true)]),
      now,
    ),
  ).toEqual({ status: 'ATRASADO', detail: undefined })
})

it('vira de Vencendo para Em atraso somente após a meia-noite de Brasília', () => {
  const data = lancamento('RECORRENTE', [parcela(1, false)])
  expect(getLancamentoStatusBadge(data, '2026-12-11T02:59:59Z').status).toBe('VENCENDO')
  expect(getLancamentoStatusBadge(data, '2026-12-11T03:00:00Z').status).toBe('ATRASADO')
})

it('calcula os três dias civis na virada do mês e do ano', () => {
  for (const [hoje, limite] of [
    ['2026-12-30', '2027-01-02'],
    ['2026-01-30', '2026-02-02'],
    ['2028-02-27', '2028-03-01'],
  ]) {
    expect(
      getLancamentoStatusBadge(
        lancamento('AVISTA', [parcela(1, false, limite)]),
        `${hoje}T15:00:00Z`,
      ).status,
    ).toBe('VENCENDO')
  }
})

it('cronograma ausente preserva quitação informada e evita contagem inválida', () => {
  expect(getLancamentoStatusBadge({ status: Status.PAGO, recorrente: true }, now)).toEqual({
    status: 'PAGO',
    detail: undefined,
  })
  expect(getLancamentoStatusBadge({ status: Status.PENDENTE, recorrente: false }, now)).toEqual({
    status: 'PENDENTE',
    detail: undefined,
  })
})

it.each(modalidades)('na visão por parcelas, avalia apenas a própria linha de %s', (modalidade) => {
  expect(getParcelaStatusBadge({ ...parcela(1, true, '2026-01-01'), modalidade }, now).status).toBe(
    'PAGO',
  )
  expect(
    getParcelaStatusBadge({ ...parcela(2, false, '2026-12-09'), modalidade }, now).status,
  ).toBe('ATRASADO')
  for (const dia of ['2026-12-10', '2026-12-11', '2026-12-13']) {
    expect(getParcelaStatusBadge({ ...parcela(3, false, dia), modalidade }, now).status).toBe(
      'VENCENDO',
    )
  }
  expect(
    getParcelaStatusBadge({ ...parcela(4, false, '2026-12-14'), modalidade }, now).status,
  ).toBe('PENDENTE')
})
