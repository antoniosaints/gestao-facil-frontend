import type { Usuarios } from '@/types/schemas'
import catalog from '@/permissions/catalog.json'

const levels: Record<string, number> = { root: 5, admin: 4, gerente: 3, vendedor: 2, tecnico: 2, usuario: 1 }
const permissions = new Map(catalog.flatMap(module => module.permissoes.map(permission => [permission.chave, permission] as const)))

export function canPerform(user: Usuarios | null | undefined, action: string): boolean {
  if (!user) return false
  if (action === 'sessao:propria') return Boolean(user.id || user.permissao)
  if (action === 'plataforma:administrar') return user.superAdmin === true
  if (Array.isArray(user.permissoesEfetivas)) return user.permissoesEfetivas.includes(action)
  if (user.perfilPersonalizado) return false
  const permission = permissions.get(action)
  return Boolean(permission && (user.superAdmin || ((levels[user.permissao] || 0) >= permission.nivelLegado && (!permission.somenteRoot || user.permissao === 'root'))))
}

export function hasPermission(user: Usuarios | null | undefined, level: number, action?: string): boolean {
  if (!user) return false
  if (action) return canPerform(user, action)
  if (Number(level) >= 100) return user.superAdmin === true
  // Perfis customizados precisam identificar a ação; o papel legado não é uma autorização.
  if (user.perfilPersonalizado) return false
  return user.superAdmin || (levels[user.permissao] || 0) >= Number(level)
}
