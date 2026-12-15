import http from '@/utils/axios'

export type ApiScope = 'produtos:ler' | 'produtos:criar' | 'produtos:editar' | 'produtos:estoque' | 'vendas:ler' | 'vendas:criar' | 'financeiro:ler' | 'financeiro:criar' | 'financeiro:saldo' | 'financeiro:efetivar' | 'financeiro:estornar' | 'servicos:ler' | 'servicos:criar' | 'servicos:editar' | 'ordens-servico:ler' | 'ordens-servico:criar' | 'ordens-servico:editar' | 'ordens-servico:efetivar' | 'ordens-servico:estornar'
export interface ApiToken {
  id: string
  nome: string
  prefixo: string
  permissoes: ApiScope[]
  inicioEm: string
  expiraEm: string
  revogadoEm: string | null
  ultimoUsoEm: string | null
  createdAt: string
}
export interface ApiTokenInput {
  nome: string
  permissoes: ApiScope[]
  inicioEm?: string
  expiraEm: string
}
export const apiDocumentationUrl = new URL('integracao/docs', `${import.meta.env.VITE_API_URL.replace(/\/+$/, '')}/`).href
export const apiIntegrationUrl = new URL('integracao/v1', `${import.meta.env.VITE_API_URL.replace(/\/+$/, '')}/`).href
export const ApiRepository = {
  async listar(page = 1, search = '') {
    const { data } = await http.get('/integracao/tokens', { params: { page, pageSize: 10, search } })
    return data as { data: ApiToken[]; total: number; totalPages: number; permissoes: { codigo: ApiScope; nome: string }[] }
  },
  async criar(input: ApiTokenInput) {
    const { data } = await http.post('/integracao/tokens', input)
    return data as { data: ApiToken; token: string }
  },
  async revogar(id: string) { await http.delete(`/integracao/tokens/${id}`) },
  async excluir(id: string) { await http.delete(`/integracao/tokens/${id}/excluir`) },
}
