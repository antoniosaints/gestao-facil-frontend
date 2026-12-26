import type { LancamentoFinanceiro } from '@/types/schemas'
import { financialDateKey } from '@/utils/financialDate'
import { getModalidadeLancamento, type ModalidadeLancamento } from './modalidade'

type ParcelaSituacao = { pago: boolean; vencimento: Date | string }
type LancamentoStatus = Pick<
  LancamentoFinanceiro,
  'status' | 'parcelas' | 'recorrente' | 'recorrencia'
>
export const DIAS_PARA_VENCER = 3

/** Atraso tem prioridade sobre proximidade e pagamentos parciais; dias são de Brasília. */
function getSituacaoFinanceira(
  parcelas: ParcelaSituacao[],
  modalidade: ModalidadeLancamento,
  now: Date | string,
) {
  if (parcelas.length > 0 && parcelas.every((parcela) => parcela.pago)) return 'PAGO' as const
  const hoje = financialDateKey(now)
  const limite = new Date(`${hoje}T00:00:00Z`)
  limite.setUTCDate(limite.getUTCDate() + DIAS_PARA_VENCER)
  const fim = Number.isNaN(limite.getTime()) ? '' : limite.toISOString().slice(0, 10)
  const vencimentos = parcelas
    .filter((parcela) => !parcela.pago)
    .map((parcela) => financialDateKey(parcela.vencimento))
    .filter(Boolean)
  if (vencimentos.some((dia) => dia < hoje)) return 'ATRASADO' as const
  if (vencimentos.some((dia) => dia >= hoje && dia <= fim)) return 'VENCENDO' as const
  return modalidade === 'AVISTA' ? ('PENDENTE' as const) : ('EM_DIA' as const)
}

export function getLancamentoStatusBadge(
  lancamento: LancamentoStatus,
  now: Date | string = new Date(),
) {
  const parcelas = lancamento.parcelas ?? []
  const modalidade = getModalidadeLancamento(lancamento)
  const status =
    !parcelas.length && lancamento.status === 'PAGO'
      ? ('PAGO' as const)
      : getSituacaoFinanceira(parcelas, modalidade, now)
  const cronograma = parcelas.filter((parcela) => parcela.numero !== 0)
  const detail =
    modalidade === 'PARCELADO' && cronograma.length > 0
      ? `(${cronograma.filter((parcela) => parcela.pago).length}/${cronograma.length})`
      : undefined
  return { status, detail }
}

/** A linha individual permanece pendente até a quitação, considerando seu vencimento. */
export function getParcelaStatusBadge(
  parcela: ParcelaSituacao & { modalidade: ModalidadeLancamento },
  now: Date | string = new Date(),
) {
  const status = getSituacaoFinanceira([parcela], parcela.modalidade, now)
  return { status: status === 'EM_DIA' ? ('PENDENTE' as const) : status }
}
