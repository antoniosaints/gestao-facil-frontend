import type {
  IDetalheOrdemServico,
  ItensOrdensServico,
  MetodoPagamento,
  OrdensServico,
  SaveOrdemServico,
} from '@/types/schemas'
import http from '@/utils/axios'

export interface OrdemServicoEfetivarPayload {
  pagamento: MetodoPagamento
  dataPagamento: Date | string
  categoria: number | null
  conta: number | null
  lancamentoManual: boolean
  cancelarCobrancaExterna?: boolean
}

export type OrdemServicoStatus =
  | 'ABERTA'
  | 'ORCAMENTO'
  | 'APROVADA'
  | 'ANDAMENTO'
  | 'FATURADA'
  | 'CANCELADA'

export interface PainelOrdensServico {
  periodo: { inicio: string; fim: string }
  kpis: {
    valorOrdens: { atual: number; anterior: number; delta: number }
    faturado: { atual: number; anterior: number; delta: number }
    ticketMedio: { atual: number; anterior: number; delta: number }
    quantidade: { atual: number; anterior: number; delta: number }
  }
  operacao: {
    abertas: number
    orcamentos: number
    aprovadas: number
    emAndamento: number
    faturadas: number
    canceladas: number
    clientesAtendidos: number
    servicosAtivos: number
    taxaFaturamento: number
  }
  serie: Array<{ data: string; quantidade: number; valor: number; faturado: number }>
  distribuicaoStatus: Array<{ status: OrdemServicoStatus; total: number }>
  topServicos: Array<{ nome: string; quantidade: number; valor: number }>
  topOperadores: Array<{ nome: string; quantidade: number; valor: number }>
  pendentes: Array<{
    id: number
    uid: string
    descricao: string | null
    cliente: string
    operador: string
    status: OrdemServicoStatus
    data: string
    valor: number
  }>
}

export class OrdensServicoRepository {
  static async get(
    id: number,
  ): Promise<OrdensServico & { ItensOrdensServico: ItensOrdensServico[] }> {
    const { data } = await http.get(`/servicos/ordens/${id}`)
    return data.data
  }
  static async getDetalhes(id: number): Promise<IDetalheOrdemServico> {
    const { data } = await http.get(`/servicos/ordem-detalhe/${id}`)
    return data.data
  }
  static async addMensagem(id: number, mensagem: string) {
    const { data } = await http.post(`/servicos/ordens/mensagens/${id}`, { mensagem })
    return data.data
  }
  static async getOsPdf(
    id: number,
    UID: string,
    withPix: boolean = false,
    semAssinatura: boolean = false,
    cobrancaId?: number | null,
  ): Promise<any> {
    const params = new URLSearchParams()
    if (withPix) params.set('withPix', 'true')
    if (semAssinatura) params.set('semAssinatura', 'true')
    if (cobrancaId) params.set('cobrancaId', String(cobrancaId))
    const query = params.toString()

    const data = await http.get(
      `/servicos/ordens/relatorio/${id}${query ? `?${query}` : ''}`,
      {
        responseType: 'blob',
        headers: {
          'Content-Type': 'application/pdf',
        },
      },
    )

    const url = window.URL.createObjectURL(data.data)
    const a = document.createElement('a')
    a.href = url
    a.download = `${UID}.pdf`
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  /**
   * Gera uma cobrança PIX no Mercado Pago vinculada à OS e retorna o
   * "copia e cola" (payload PIX) para exibir/copiar no PDV da OS.
   */
  static async gerarCobrancaPix(id: number): Promise<{
    pixCopiaCola: string
    paymentLink: string | null
    chargeId: number | null
    valor: number
  }> {
    const { data } = await http.post(`/servicos/ordens/${id}/cobranca-pix`, undefined, { showAppAccessPrompt: true })
    return data.data
  }
  static async getAll() {
    const data = await http.get(`/servicos/ordens`)
    return data.data
  }
  static async getEventos(inicio?: string, fim?: string, signal?: AbortSignal) {
    const data = await http.get(`/servicos/ordens/dashboard/eventos`, {
      signal,
      params: {
        inicio,
        fim,
      },
    })
    return data.data
  }
  static async getResumo() {
    const data = await http.get(`/servicos/ordens/dashboard/resumo`)
    return data.data
  }
  static async getPainel(inicio: string, fim: string, signal?: AbortSignal) {
    const { data } = await http.get(`/servicos/ordens/dashboard/painel`, {
      signal,
      params: { inicio, fim },
    })
    return data.data as PainelOrdensServico
  }
  static async remove(id: number) {
    await http.delete(`/servicos/ordens/${id}`)
  }
  static async efetivar(id: number, data: OrdemServicoEfetivarPayload) {
    const response = await http.post(`/servicos/ordens/${id}/efetivar`, data)
    return response.data
  }
  static async estornar(id: number) {
    const response = await http.get(`/servicos/ordens/${id}/estornar`)
    return response.data
  }
  static async update(data: Partial<SaveOrdemServico>, id: number) {
    await http.post(`/servicos/ordens?id=${id}`, data)
  }
  static async save(data: Omit<SaveOrdemServico, 'id'>) {
    await http.post(`/servicos/ordens`, data)
  }
}
