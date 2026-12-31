import http from '@/utils/axios'
export interface Caixinha {
  id: number
  nome: string
  descricao: string | null
  imagem: string | null
  cor: string
  ativa: boolean
  saldo: number
  metaValor: number | null
  metaData: string | null
  contaSaidaId: number | null
  depositoMensal: number | null
  diaDeposito: number | null
  lembrete: { competencia: string; data: string; valor: number; pendente: boolean } | null
}
export interface FaturaCartao {
  id: number
  cartaoId: number
  referencia: string
  fechamento: string
  vencimento: string
  valor: number
  valorPago?: number
  saldoDevedor?: number
  paga: boolean
  pagaEm: string | null
  lembrar?: boolean
  _count?: { parcelas: number }
}
export interface CartaoCredito {
  id: number
  nome: string
  bandeira: string | null
  final: string | null
  cor: string
  ativo: boolean
  limite: number
  utilizado: number
  disponivel: number
  diaFechamento: number
  diaVencimento: number
  diasLembrete: number
  lembrarVencimento: boolean
  contaPagamentoId: number | null
  faturas: FaturaCartao[]
  possuiParcelasVinculadas?: boolean
}
export interface FaturaDetalhe extends FaturaCartao {
  cartao: CartaoCredito
  historico?: Array<{
    id: string
    tipo: string
    data: string
    valor: number
    descricao: string
    conta: string | null
  }>
  parcelas: Array<{
    id: number
    parcelaId: number
    lancamentoId: number
    descricao: string
    categoria?: string
    dataLancamento?: string
    totalParcelas?: number
    parcelasPagas?: number
    dataPagamento?: string | null
    podeDesvincular?: boolean
    numero: number
    valor: number
    pago: boolean
    pagoIndividualmente?: boolean
  }>
}
export interface Pagina<T> {
  items: T[]
  page: number
  totalPages: number
  total: number
}
export interface MovimentoCaixinha {
  id: number
  tipo: 'DEPOSITO' | 'SAQUE'
  valor: number
  data: string
  observacao: string | null
  contaFinanceiraId: number | null
  competencia: string | null
}
export interface VinculoCartaoLancamento {
  parcelasPendentes?: number
  valorPendente?: number
  id: number
  descricao: string
  valorTotal: number
  dataLancamento: string
  numeroParcelas: number
  podeVincular: boolean
  motivo: string | null
  cartao: { id: number; nome: string; final: string | null; cor: string } | null
  faturas: Array<{ id: number; referencia: string; vencimento: string; paga: boolean }>
  podeDesvincular: boolean
}
export interface LancamentoDisponivel {
  parcelasPendentes?: number
  valorPendente?: number
  id: number
  Uid: string
  descricao: string
  valorTotal: number
  dataLancamento: string
  _count: { parcelas: number }
  podeVincular: boolean
  motivo: string | null
}
const base = '/lancamentos'
const get = async <T>(path: string, params?: object, signal?: AbortSignal) =>
  (await http.get<{ data: T }>(`${base}${path}`, { params, signal })).data.data
const post = async <T>(path: string, body?: unknown) =>
  (await http.post<{ data: T }>(`${base}${path}`, body)).data.data
export const PlanejamentoFinanceiroRepository = {
  caixinhas: (signal?: AbortSignal) => get<Caixinha[]>('/caixinhas', undefined, signal),
  excluirCaixinha: (id: number) => http.delete(`${base}/caixinhas/${id}`),
  salvarCaixinha: (body: unknown, id?: number) =>
    id
      ? http.put(`${base}/caixinhas/${id}`, body).then((r) => r.data.data as Caixinha)
      : post<Caixinha>('/caixinhas', body),
  movimentar: (id: number, body: unknown) => post(`/caixinhas/${id}/movimentos`, body),
  movimentos: (id: number, page = 1) =>
    get<Pagina<MovimentoCaixinha>>(`/caixinhas/${id}/movimentos`, { page }),
  imagem: async (id: number, file: File) => {
    const body = new FormData()
    body.append('imagem', file)
    return http.post(`${base}/caixinhas/${id}/imagem`, body, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  removerImagem: (id: number) => http.delete(`${base}/caixinhas/${id}/imagem`),
  cartoes: (signal?: AbortSignal) => get<CartaoCredito[]>('/cartoes', undefined, signal),
  excluirCartao: (id: number) => http.delete(`${base}/cartoes/${id}`),
  salvarCartao: (body: unknown, id?: number) =>
    id ? http.put(`${base}/cartoes/${id}`, body).then((r) => r.data.data) : post('/cartoes', body),
  faturas: (id: number, page = 1) => get<Pagina<FaturaCartao>>(`/cartoes/${id}/faturas`, { page }),
  fatura: (id: number, signal?: AbortSignal) =>
    get<FaturaDetalhe>(`/faturas-cartao/${id}`, undefined, signal),
  pagar: (id: number, body: unknown) =>
    post<{ jaPaga: boolean }>(`/faturas-cartao/${id}/pagamento`, body),
  efetivar: (id: number) => post(`/faturas-cartao/${id}/efetivar`),
  disponiveis: (search = '', page = 1) =>
    get<Pagina<LancamentoDisponivel>>('/cartoes/lancamentos-disponiveis', { search, page }),
  vinculo: (id: number) => get<VinculoCartaoLancamento>(`/cartoes/lancamentos/${id}/vinculo`),
  vincular: (lancamentoId: number, cartaoId: number, confirmacaoLimiteCartao?: string) =>
    post(`/cartoes/lancamentos/${lancamentoId}/vinculo`, {
      cartaoId,
      ...(confirmacaoLimiteCartao ? { confirmacaoLimiteCartao } : {}),
    }),
  recalcularVinculo: (lancamentoId: number) =>
    post(`/cartoes/lancamentos/${lancamentoId}/recalcular-vinculo`),
  desvincular: (lancamentoId: number) =>
    http.delete(`${base}/cartoes/lancamentos/${lancamentoId}/vinculo`),
}
