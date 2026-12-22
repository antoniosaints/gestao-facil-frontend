export interface DividaCliente {
  id: number
  Uid: string
  numero: number
  descricao?: string | null
  valor: number
  vencimento: string
  lancamento: { id: number; Uid: string; descricao: string }
}
export interface SelecaoDividasCliente {
  inicio: string
  fim: string
  parcelaIds: number[]
}
export interface LinkCobrancaCliente {
  id?: number
  selecaoChave?: string
  paymentLink: string
  total: number
  vencimento: string
}
