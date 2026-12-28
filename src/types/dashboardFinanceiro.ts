export interface SaldoMensalMes {
  referencia: string
  label: string
  receitas: number
  despesas: number
  saldo: number
  parcelasReceita: number
  parcelasDespesa: number
}
export interface SaldoMensalAnalise {
  base: 'PAGAS_POR_VENCIMENTO'
  inicio: string
  fim: string
  meses: SaldoMensalMes[]
  total: { receitas: number; despesas: number; saldo: number }
  comparacao: {
    inicio: string
    fim: string
    meses: SaldoMensalMes[]
    total: { receitas: number; despesas: number; saldo: number }
    variacao: number
  }
}
export interface ComposicaoSaldoConta {
  id: number | null
  nome: string
  icone: string | null
  corDestaque: string | null
  tipo: 'CONTA' | 'SEM_CONTA' | 'ARREDONDAMENTO'
  saldoAtualCentavos: number
}
export interface ComposicaoSaldoAtual {
  base: 'SALDO_OPERACIONAL_ATUAL'
  referencia: string
  saldoAtualCentavos: number
  contas: ComposicaoSaldoConta[]
}
