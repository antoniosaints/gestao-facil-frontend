import type { LancamentoFinanceiro } from '@/types/schemas'
import { financialDateKey } from '@/utils/financialDate'

type LancamentoStatus = Pick<
  LancamentoFinanceiro,
  'status' | 'parcelas' | 'recorrente' | 'recorrencia'
>

/** Mantém o status agregado da API, o progresso e a referência de Brasília. */
export function getLancamentoStatusBadge(
  lancamento: LancamentoStatus,
  now: Date | string = new Date(),
) {
  const parcelas = (lancamento.parcelas ?? []).filter((parcela) => parcela.numero !== 0)
  const efetivadas = parcelas.filter((parcela) => parcela.pago).length
  const pendentes = parcelas.length - efetivadas
  const hasOverdue = parcelas.some(
    (parcela) => !parcela.pago && financialDateKey(parcela.vencimento) < financialDateKey(now),
  )
  const status =
    hasOverdue && lancamento.status === 'PENDENTE' ? ('ATRASADO' as const) : lancamento.status
  let detail: string | undefined
  if (pendentes > 0 && lancamento.recorrente)
    detail = `(${efetivadas}/${parcelas.length} · ${Math.round((efetivadas / parcelas.length) * 100)}%)`
  if (lancamento.recorrencia?.ativo) detail = `· Fixa (${efetivadas}/${parcelas.length})`
  return { status, detail }
}
