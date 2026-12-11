import type { ApiToken } from '@/repositories/api-repository'

export function tokenStatus(token: ApiToken, now = Date.now()) {
  if (token.revogadoEm) return 'Revogado'
  if (Date.parse(token.expiraEm) <= now) return 'Expirado'
  if (Date.parse(token.inicioEm) > now) return 'Agendado'
  return 'Ativo'
}
export function tokenDate(value: string | null) {
  return value ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date(value)) : 'Ainda não utilizado'
}
export function tokenDay(value: Date | string | number, end = false) {
  const date = new Date(value)
  const day = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
  return `${day}T${end ? '23:59:59.999' : '00:00:00.000'}-03:00`
}
