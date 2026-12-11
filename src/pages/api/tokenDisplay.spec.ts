import { describe, it, expect } from 'vitest'
import { tokenDate, tokenDay, tokenStatus } from './tokenDisplay'
import type { ApiToken } from '@/repositories/api-repository'

const token = { inicioEm: '2026-12-11T03:00:00Z', expiraEm: '2026-12-12T02:59:59.999Z', revogadoEm: null } as ApiToken
describe('API token display', () => {
  it('shows scheduled, active, expired and revoked status including the expiry boundary', () => {
    expect(tokenStatus(token, Date.parse('2026-12-11T02:59:59Z'))).toBe('Agendado')
    expect(tokenStatus(token, Date.parse(token.inicioEm))).toBe('Ativo')
    expect(tokenStatus(token, Date.parse(token.expiraEm))).toBe('Expirado')
    expect(tokenStatus({ ...token, revogadoEm: token.inicioEm }, Date.parse(token.inicioEm))).toBe('Revogado')
  })
  it('uses the selected calendar day at the start or end of the day in Brasília', () => {
    const selected = new Date(2026, 11, 11)
    expect(tokenDay(selected)).toBe('2026-12-11T00:00:00.000-03:00')
    expect(tokenDay(selected, true)).toBe('2026-12-11T23:59:59.999-03:00')
  })
  it('formats technical timestamps in Brasília and handles tokens never used', () => {
    expect(tokenDate(null)).toBe('Ainda não utilizado')
    expect(tokenDate('2026-12-12T02:59:59Z')).toContain('11/12/2026')
    expect(tokenDate('2026-12-12T02:59:59Z')).toContain('23:59')
  })
})
