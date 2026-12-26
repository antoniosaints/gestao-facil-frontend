import type { LancamentoFinanceiro } from '@/types/schemas'

export type ModalidadeLancamento = 'AVISTA' | 'PARCELADO' | 'RECORRENTE'

export function getModalidadeLancamento(
  lancamento: Pick<LancamentoFinanceiro, 'recorrente' | 'recorrencia'>,
): ModalidadeLancamento {
  if (lancamento.recorrencia) return 'RECORRENTE'
  return lancamento.recorrente ? 'PARCELADO' : 'AVISTA'
}
