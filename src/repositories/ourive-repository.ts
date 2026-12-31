import http from '@/utils/axios'
import type { MetodoPagamento } from '@/types/schemas'

export type OuriveCapability =
  | 'VISUALIZAR'
  | 'RECEBER'
  | 'ORCAMENTO'
  | 'PRODUCAO'
  | 'REVISAO'
  | 'ENTREGAR'
  | 'EQUIPE'
  | 'RELATORIOS'
  | 'CONFIGURAR'
  | 'FINANCEIRO'
  | 'KANBAN'
  | 'PAGAMENTOS'
  | 'PROLABORE'
export type OurivePapel = 'GESTOR' | 'ATENDIMENTO' | 'OURIVE' | 'REVISAO'
export interface OuriveAccess {
  papeis: OurivePapel[]
  capabilities: OuriveCapability[]
  usuarioId: number
}

export class OuriveRepository {
  static async acesso() {
    const { data } = await http.get('/v1/ourive/acesso')
    return data.data as OuriveAccess
  }
  static async painel(inicio?: string, fim?: string, signal?: AbortSignal) {
    const { data } = await http.get('/v1/ourive/painel', {
      signal,
      params: { inicio, fim },
      timeout: 15_000,
    })
    return data.data
  }
  static async ordens(page = 1, size = 20) {
    const { data } = await http.get('/v1/ourive/ordens', { params: { page, size } })
    return data.data
  }
  /** As consultas locais precisam do conjunto completo, não só da primeira página. */
  static async ordensTodas() {
    const items: any[] = []
    let page = 1
    while (true) {
      const data = await this.ordens(page, 100)
      items.push(...data.items)
      if (!data.items.length || items.length >= data.total || data.items.length < 100) break
      page++
    }
    return items
  }
  static async ordem(id: number) {
    const { data } = await http.get(`/v1/ourive/ordens/${id}`)
    return data.data
  }
  static async atualizarOrdem(id: number, payload: unknown) {
    const { data } = await http.patch(`/v1/ourive/ordens/${id}`, payload)
    return data.data
  }
  static async atualizarPagamentoCliente(
    id: number,
    payload: { antecipacaoCliente: number; formaPagamentoCliente: MetodoPagamento | null },
  ) {
    const { data } = await http.patch(`/v1/ourive/ordens/${id}/pagamento-cliente`, payload)
    return data.data
  }
  static async comprovantePdf(id: number, formato: 'A4' | 'CUPOM') {
    const { data } = await http.get(`/v1/ourive/ordens/${id}/comprovante`, {
      params: { formato },
      responseType: 'blob',
    })
    return data as Blob
  }

  static async necessidadesCompra(status = 'PENDENTE') {
    const { data } = await http.get('/v1/ourive/necessidades-compra', { params: { status } })
    return data.data
  }
  static async sobras() {
    const { data } = await http.get('/v1/ourive/sobras')
    return data.data
  }
  static async consolidarSobra(
    id: number,
    payload: { produtoDestinoId: number; medidaReal: number; observacao?: string },
  ) {
    const { data } = await http.post(`/v1/ourive/sobras/${id}/consolidar`, payload)
    return data.data
  }
  static async criarOrdem(payload: unknown) {
    const { data } = await http.post('/v1/ourive/ordens', payload)
    return data.data
  }
  static async predefinicoes() {
    const { data } = await http.get('/v1/ourive/predefinicoes')
    return data.data as {
      pecas: Array<{ id: number; nome: string }>
      metais: Array<{ id: number; nome: string }>
      etapas: Array<{ id: number; nome: string }>
    }
  }
  static async salvarPredefinicao(tipo: 'PECA' | 'METAL' | 'ETAPA', nome: string) {
    const { data } = await http.post('/v1/ourive/predefinicoes', { tipo, nome })
    return data.data as { id: number; nome: string }
  }
  static async excluirOrdem(id: number) {
    const { data } = await http.delete(`/v1/ourive/ordens/${id}`)
    return data.data
  }
  static async salvarOrcamento(id: number, payload: unknown) {
    const { data } = await http.put(`/v1/ourive/ordens/${id}/orcamento`, payload)
    return data.data
  }
  static async atualizarStatus(id: number, payload: unknown) {
    const { data } = await http.patch(`/v1/ourive/ordens/${id}/status`, payload)
    return data.data
  }
  static async financeiroOrdem(id: number) {
    const { data } = await http.get(`/v1/ourive/ordens/${id}/financeiro`)
    return data.data
  }
  static async atualizarFinanceiroOrdem(id: number, payload: unknown) {
    const { data } = await http.patch(`/v1/ourive/ordens/${id}/financeiro`, payload)
    return data.data
  }
  static async consolidarFinanceiroOrdem(id: number, responsavelIds?: number[]) {
    const { data } = await http.post(`/v1/ourive/ordens/${id}/financeiro/consolidar`, {
      responsavelIds,
    })
    return data.data
  }
  static async reabrirFinanceiroOrdem(id: number, motivo: string) {
    const { data } = await http.post(`/v1/ourive/ordens/${id}/financeiro/reabrir`, { motivo })
    return data.data
  }
  static async finalizarProducao(id: number, pesoFinal?: number) {
    const hasValidWeight = typeof pesoFinal === 'number' && Number.isFinite(pesoFinal)
    const { data } = await http.post(`/v1/ourive/ordens/${id}/producao/finalizar`, {
      ...(hasValidWeight ? { pesoFinal } : {}),
    })
    return data.data
  }
  static async enviarOrcamento(id: number) {
    const { data } = await http.post(`/v1/ourive/ordens/${id}/orcamento/enviar`)
    return data.data
  }
  static async decidirOrcamentoInterno(
    id: number,
    payload: { aprovar: boolean; observacao?: string },
  ) {
    const { data } = await http.post(`/v1/ourive/ordens/${id}/orcamento/decisao`, payload)
    return data.data
  }
  static async iniciarProducao(id: number) {
    const { data } = await http.post(`/v1/ourive/ordens/${id}/producao/iniciar`)
    return data.data
  }
  static async entregar(id: number) {
    const { data } = await http.post(`/v1/ourive/ordens/${id}/entregar`)
    return data.data
  }
  static async cancelar(id: number, motivo: string) {
    const { data } = await http.post(`/v1/ourive/ordens/${id}/cancelar`, { motivo })
    return data.data
  }
  static async criarEtapa(id: number, payload: unknown) {
    const { data } = await http.post(`/v1/ourive/ordens/${id}/etapas`, payload)
    return data.data
  }
  static async atualizarEtapa(id: number, payload: unknown) {
    const { data } = await http.patch(`/v1/ourive/etapas/${id}`, payload)
    return data.data
  }
  static async devolverMaterial(id: number, quantidade: number) {
    const { data } = await http.post(`/v1/ourive/materiais/${id}/devolver`, { quantidade })
    return data.data
  }
  static async finalizarMaterial(id: number, payload: unknown) {
    const { data } = await http.post(`/v1/ourive/materiais/${id}/finalizar`, payload)
    return data.data
  }
  static async atenderNecessidadeCompra(id: number, payload: unknown) {
    const { data } = await http.post(`/v1/ourive/necessidades-compra/${id}/atender`, payload)
    return data.data
  }
  static async adicionarFoto(pecaId: number, payload: { url: string; descricao?: string }) {
    const { data } = await http.post(`/v1/ourive/pecas/${pecaId}/fotos`, payload)
    return data.data
  }
  static async excluirFoto(fotoId: number) {
    const { data } = await http.delete(`/v1/ourive/pecas/fotos/${fotoId}`)
    return data.data
  }
  static async adicionarCustoExtra(id: number, payload: { valor: number; descricao: string }) {
    const { data } = await http.post(`/v1/ourive/ordens/${id}/custos-extras`, payload)
    return data.data
  }
  static async quitarComissao(id: number) {
    const { data } = await http.post(`/v1/ourive/comissoes/${id}/quitar`)
    return data.data
  }
  static async equipe() {
    const { data } = await http.get('/v1/ourive/equipe')
    return data.data
  }
  static async salvarEquipe(usuarioId: number, payload: unknown) {
    const { data } = await http.put(`/v1/ourive/equipe/${usuarioId}`, payload)
    return data.data
  }
  static async especialidades() {
    const { data } = await http.get('/v1/ourive/especialidades')
    return data.data
  }
  static async salvarEspecialidade(payload: unknown) {
    const { data } = await http.post('/v1/ourive/especialidades', payload)
    return data.data
  }
  static async configuracao() {
    const { data } = await http.get('/v1/ourive/configuracao')
    return data.data
  }
  static async salvarConfiguracao(payload: unknown) {
    const { data } = await http.put('/v1/ourive/configuracao', payload)
    return data.data
  }
  static async comissoes() {
    const { data } = await http.get('/v1/ourive/comissoes')
    return data.data
  }
  static async repasses(status?: string) {
    const { data } = await http.get('/v1/ourive/repasses', { params: { status } })
    return data.data
  }
  static async pagamentos() {
    const { data } = await http.get('/v1/ourive/pagamentos')
    return data.data
  }
  static async consolidarPagamento(payload: unknown) {
    const { data } = await http.post('/v1/ourive/pagamentos', payload)
    return data.data
  }
  static async proLabore() {
    const { data } = await http.get('/v1/ourive/pro-labore')
    return data.data
  }
  static async criarProLabore(payload: unknown) {
    const { data } = await http.post('/v1/ourive/pro-labore', payload)
    return data.data
  }
  static async pagarProLabore(id: number) {
    const { data } = await http.post(`/v1/ourive/pro-labore/${id}/pagar`)
    return data.data
  }
  static async relatorios(inicio?: string, fim?: string, filtros: Record<string, unknown> = {}) {
    const { data } = await http.get('/v1/ourive/relatorios', {
      params: { inicio, fim, ...filtros },
    })
    return data.data
  }
}
