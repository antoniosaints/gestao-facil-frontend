import { expect, it } from 'vitest'
import { arenaReservationActions } from './listingPresentation'
const grants = { editar: true, confirmar: true, cancelar: true, excluir: true, estornar: true }
it('oferece apenas transições válidas em cada status', () => {
  expect(arenaReservationActions({ status: 'PENDENTE' }, grants)).toEqual([
    'editar',
    'confirmar',
    'cancelar',
    'excluir',
  ])
  expect(arenaReservationActions({ status: 'CONFIRMADA' }, grants)).toEqual([
    'finalizar',
    'cancelar',
  ])
  expect(arenaReservationActions({ status: 'FINALIZADA' }, grants)).toEqual(['estornar'])
  expect(arenaReservationActions({ status: 'CANCELADA' }, grants)).toEqual(['excluir'])
  expect(arenaReservationActions({ status: 'BLOQUEADO' }, grants)).toEqual(['excluir'])
})
it('respeita os acessos e bloqueia exclusão quando há cobrança pendente', () => {
  expect(arenaReservationActions({ status: 'PENDENTE' }, {})).toEqual([])
  expect(
    arenaReservationActions(
      { status: 'PENDENTE', cobrancasOnAgendamentos: [{ cobranca: { status: 'PENDENTE' } }] },
      grants,
    ),
  ).toEqual(['editar', 'confirmar', 'cancelar'])
  expect(
    arenaReservationActions({ status: 'CONFIRMADA' }, { confirmar: false, cancelar: true }),
  ).toEqual(['cancelar'])
})
