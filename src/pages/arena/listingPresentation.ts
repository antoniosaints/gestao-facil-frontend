export type ArenaReservationAction =
  | 'editar'
  | 'confirmar'
  | 'finalizar'
  | 'cancelar'
  | 'excluir'
  | 'estornar'
export function arenaReservationActions(
  row: { status?: string; cobrancasOnAgendamentos?: Array<{ cobranca?: { status?: string } }> },
  grants: Record<string, boolean>,
): ArenaReservationAction[] {
  const actions: ArenaReservationAction[] = []
  const pendingCharge = row.cobrancasOnAgendamentos?.some(
    (item) => item.cobranca?.status === 'PENDENTE',
  )
  if (row.status === 'PENDENTE') {
    if (grants.editar) actions.push('editar')
    if (grants.confirmar) actions.push('confirmar')
  }
  if (row.status === 'CONFIRMADA' && grants.confirmar) actions.push('finalizar')
  if (['PENDENTE', 'CONFIRMADA'].includes(row.status || '') && grants.cancelar)
    actions.push('cancelar')
  if (
    ['PENDENTE', 'BLOQUEADO', 'BLOQUEADA', 'CANCELADA'].includes(row.status || '') &&
    !pendingCharge &&
    grants.excluir
  )
    actions.push('excluir')
  if (row.status === 'FINALIZADA' && grants.estornar) actions.push('estornar')
  return actions
}
