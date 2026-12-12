function financialInstant(value: Date | string): Date {
  const input =
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value)
      ? `${value}-03:00`
      : value
  return new Date(input)
}

/** Datas do financeiro usam Brasília (UTC-3), sem depender do fuso do navegador. */
export function financialDateKey(value: Date | string = new Date()): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const date = financialInstant(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

/** Date local é apenas o portador do dia escolhido pelo calendário, sem horário. */
export function financialDateInput(value: Date | string = new Date()): Date {
  const key = financialDateKey(value)
  if (!key) return new Date(NaN)
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Envia o dia do calendário, evitando que JSON/UTC mude a seleção. */
export function financialDatePayload(value: Date | string): string {
  if (typeof value === 'string') return financialDateKey(value)
  if (Number.isNaN(value.getTime())) return ''
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

export function formatFinancialDate(value: Date | string, showTime = false): string {
  const key = financialDateKey(value)
  if (!key) return 'Data inválida'
  const [year, month, day] = key.split('-')
  const dateLabel = `${day}/${month}/${year}`
  if (!showTime || (typeof value === 'string' && !value.includes('T'))) return dateLabel
  const time = new Date(financialInstant(value).getTime() - 3 * 60 * 60 * 1000)
    .toISOString()
    .slice(11, 16)
  return `${dateLabel} ${time}`
}

/** Referências mensais são meses civis, não instantes (2026-08 → agosto de 2026). */
export function formatFinancialMonth(
  value: Date | string | null | undefined,
  style: 'long' | 'numeric' = 'long',
): string {
  if (!value) return 'Período inválido'
  const key = typeof value === 'string' ? value : financialDateKey(value)
  const match = /^(\d{4})-(0[1-9]|1[0-2])(?:$|[-T])/.exec(key)
  if (!match) return 'Período inválido'
  if (style === 'numeric') return `${match[2]}/${match[1]}`
  return new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${match[1]}-${match[2]}-15T12:00:00Z`))
}
