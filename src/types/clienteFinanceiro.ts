export interface ClienteScore {
  valor: number
  faixa: 'SEM_HISTORICO' | 'EXCELENTE' | 'BOM' | 'ATENCAO' | 'CRITICO'
  totalReceber: number
  totalVencido: number
  maiorAtrasoDias: number
  parcelasVencidas: number
  pagamentosAvaliados: number
  pagamentosEmAtraso: number
  mesesComAtraso: number
  pontualidade: number | null
  atualizadoEm: string
}

export interface ClienteFinanceiro {
  recebido: number
  pago: number
  pendenteReceber: number
  pendentePagar: number
  mes: { referencia: string; receber: number; pagar: number }
  evolucao: Array<{
    mes: string
    previstoReceber: number
    previstoPagar: number
    recebido: number
    pago: number
  }>
  proximosVencimentos: Array<{
    id: number
    descricao: string
    tipo: 'RECEITA' | 'DESPESA'
    vencimento: string
    valor: number
    atrasada: boolean
  }>
}
