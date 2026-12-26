import type { ParcelaFinanceiro } from '@/types/schemas'
export type ParcelaAcompanhamento = {
  id: number
  uid: string
  cartaoVinculo?: ParcelaFinanceiro['cartaoVinculo']
  parcelaId: number
  numero: number
  totalParcelas: number
  descricao: string
  categoria: string
  categoriaId?: number | null
  cliente: string | null
  clienteId?: number | null
  conta: string | null
  contaFinanceiraId: number | null
  contaFinanceiraPadrao?: number | null
  valor: number
  tipo: 'RECEITA' | 'DESPESA'
  status: 'PAGO' | 'PENDENTE' | 'ATRASADO'
  pago: boolean
  vencimento: string | Date
  dataPagamento: string | Date | null
  formaPagamento: string | null
  cobrancaLink: string | null
  ignorado: boolean
  contaIgnoradaNosCalculos?: boolean
}
