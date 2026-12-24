export interface TotaisCategoriaFinanceira {
  entradas: number
  saidas: number
  resultado: number
  receber: number
  pagar: number
  atrasadoReceber: number
  atrasadoPagar: number
  resultadoPrevisto: number
}
export interface CategoriaFinanceiraDetalhes {
  categoria: { id: number; Uid: string; nome: string; caminho: string; parentId: number | null; totalSubcategorias: number }
  ano: number
  incluirSubcategorias: boolean
  resumo: TotaisCategoriaFinanceira & { totalLancamentos: number; totalParcelas: number }
  meses: (TotaisCategoriaFinanceira & { mes: string })[]
  geral: TotaisCategoriaFinanceira & { participacaoEntradas: number; participacaoSaidas: number }
}
