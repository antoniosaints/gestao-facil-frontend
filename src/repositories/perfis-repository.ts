import http from '@/utils/axios'
import type { PermissaoUsuario } from '@/types/schemas'

export type PermissaoAcao = { chave: string; nome: string; somenteRoot: boolean; nivelLegado: number }
export type ModuloPermissoes = { codigo: string; nome: string; appCodigo: string | null; permissoes: PermissaoAcao[] }
export type PerfilAcesso = {
  id: number; nome: string; descricao?: string | null; codigoPadrao: PermissaoUsuario | null;
  permissoes: string[]; ativo: boolean; versao: number; quantidadeUsuarios: number; podeAtribuir: boolean;
}
export type PerfisResponse = { podeGerenciar: boolean; podeGerarComIa: boolean; modulos: ModuloPermissoes[]; perfis: PerfilAcesso[] }
export type PerfilPayload = { nome: string; descricao: string; permissoes: string[]; ativo: boolean; versao?: number }

export type PerfilSugeridoIa = { nome: string; descricao: string; permissoes: string[]; observacoes: string[]; modulos: ModuloPermissoes[] }

export class PerfisRepository {
  static async listar(): Promise<PerfisResponse> { return (await http.get('/usuarios/perfis')).data.data }
  static async salvar(payload: PerfilPayload, id?: number) {
    return id ? (await http.put(`/usuarios/perfis/${id}`, payload)).data : (await http.post('/usuarios/perfis', payload)).data
  }
  static async gerarComIa(necessidade: string, signal?: AbortSignal): Promise<PerfilSugeridoIa> {
    return (await http.post('/usuarios/perfis/gerar-ia', { necessidade }, { signal, timeout: 90_000 })).data.data
  }
  static async excluir(id: number) { return (await http.delete(`/usuarios/perfis/${id}`)).data }
}
