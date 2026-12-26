import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  financialDateInput,
  financialDateKey,
  financialDatePayload,
  formatFinancialDate,
} from './financialDate'

afterEach(() => vi.useRealTimers())

describe('datas financeiras em Brasília', () => {
  it.each(['UTC', 'America/Sao_Paulo', 'America/Los_Angeles', 'Asia/Tokyo'])('exibe o instante de cadastro em Brasília com navegador em %s', timezone => {
    const previous = process.env.TZ
    process.env.TZ = timezone
    try {
      for (const [instant, day, display] of [
        ['2027-01-01T02:59:59.123Z', '2026-12-31', '31/12/2026 23:59'],
        ['2027-01-01T03:00:00.000Z', '2027-01-01', '01/01/2027 00:00'],
        ['2026-12-31T23:30:00-03:00', '2026-12-31', '31/12/2026 23:30'],
        ['2026-12-31T23:30:00', '2026-12-31', '31/12/2026 23:30'],
      ]) {
        expect(financialDateKey(instant)).toBe(day)
        expect(formatFinancialDate(instant, true)).toBe(display)
        expect(financialDatePayload(financialDateInput(instant))).toBe(day)
      }
      const timestamp = new Date('2027-01-01T02:59:59.123Z')
      const captured = timestamp.getTime()
      expect(formatFinancialDate(timestamp, true)).toBe('31/12/2026 23:59')
      expect(timestamp.getTime()).toBe(captured)
    } finally {
      if (previous === undefined) delete process.env.TZ
      else process.env.TZ = previous
    }
  })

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
