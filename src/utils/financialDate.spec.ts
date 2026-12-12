import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  financialDateInput,
  financialDateKey,
  financialDatePayload,
  formatFinancialDate,
} from './financialDate'

afterEach(() => vi.useRealTimers())

describe('datas financeiras em Brasília', () => {
  it('inicia no dia 7 mesmo quando o relógio UTC já está no dia 8', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-08T02:30:00Z'))
    expect(financialDateKey()).toBe('2026-12-07')
    expect(financialDatePayload(financialDateInput())).toBe('2026-12-07')
    expect(formatFinancialDate('2026-12-08T02:30:00Z', true)).toBe('07/12/2026 23:30')
  })
  it('preserva o dia escolhido ao editar, exibir e reenviar', () => {
    for (const value of ['2026-12-07', '2026-12-07T03:00:00Z', '2026-12-08T02:59:59.999Z']) {
      expect(financialDatePayload(financialDateInput(value))).toBe('2026-12-07')
      expect(formatFinancialDate(value)).toBe('07/12/2026')
    }
    expect(financialDatePayload(new Date(2026, 11, 7, 23, 30))).toBe('2026-12-07')
  })
  it('respeita meia-noite e a virada de mês e ano de Brasília', () => {
    expect(financialDateKey('2026-12-08T03:00:00Z')).toBe('2026-12-08')
    expect(financialDateKey('2027-01-01T02:59:59Z')).toBe('2026-12-31')
    expect(financialDateKey('2027-01-01T03:00:00Z')).toBe('2027-01-01')
    expect(formatFinancialDate('inválida')).toBe('Data inválida')
  })
})

import { formatFinancialMonth } from './financialDate'
describe('referências mensais em português', () => {
  it('exibe ano-mês como mês português sem converter a referência em instante', () => {
    expect(formatFinancialMonth('2026-08')).toBe('agosto de 2026')
    expect(formatFinancialMonth('2026-01-01T00:00:00Z')).toBe('janeiro de 2026')
    expect(formatFinancialMonth('2027-12', 'numeric')).toBe('12/2027')
    expect(formatFinancialMonth('2026-13')).toBe('Período inválido')
    expect(formatFinancialMonth(null)).toBe('Período inválido')
  })
})
