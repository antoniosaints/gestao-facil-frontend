import type { ClienteDetalhesTab } from '@/repositories/cliente-repository'

export type ClientePerfilTab = 'resumo' | ClienteDetalhesTab
const tabs: readonly ClientePerfilTab[] = ['resumo', 'cobrancas', 'lancamentos', 'vendas', 'ordens']

export function resolveClienteDetalhesTab(value: unknown): ClientePerfilTab {
  return typeof value === 'string' && tabs.includes(value as ClientePerfilTab)
    ? (value as ClientePerfilTab)
    : 'resumo'
}
