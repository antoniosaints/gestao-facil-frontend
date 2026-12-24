const metadata = new Set([
  'update',
  'page',
  'pageSize',
  'limit',
  'offset',
  'sortBy',
  'order',
  'listingMode',
  'tab',
  'view',
  'feedback',
])
const neutral = new Set(['', 'TODOS', 'TODAS', 'ALL', 'ANY', 'NULL', 'UNDEFINED'])
const datePairs = [
  ['inicio', 'fim'],
  ['inicioVencimento', 'fimVencimento'],
  ['dataInicio', 'dataFim'],
  ['startAt', 'endAt'],
  ['startDate', 'endDate'],
  ['from', 'to'],
]
export function hasFilterValue(value: unknown): boolean {
  if (value == null || value === false) return false
  if (typeof value === 'string') return !neutral.has(value.trim().toUpperCase())
  if (typeof value === 'number') return Number.isFinite(value) && value !== 0
  if (value instanceof Date) return Number.isFinite(value.getTime())
  if (Array.isArray(value)) return value.some(hasFilterValue)
  if (typeof value === 'object') return Object.values(value).some(hasFilterValue)
  return value === true
}
export function countActiveFilters(filters: Record<string, unknown> = {}, ignore: string[] = []) {
  const ignored = new Set([...metadata, ...ignore])
  let count = 0
  for (const pair of datePairs) {
    const keys = pair.filter((key) => !ignored.has(key))
    if (keys.some((key) => hasFilterValue(filters[key]))) count++
    keys.forEach((key) => ignored.add(key))
  }
  for (const [key, value] of Object.entries(filters))
    if (
      !ignored.has(key) &&
      !Object.getOwnPropertyDescriptor(filters, key)?.get &&
      hasFilterValue(value)
    )
      count++
  return count
}
/** Apenas para objetos de critérios editáveis; escopos obrigatórios são excluídos pelo chamador. */
export function clearFilterValues(filters: Record<string, any>, ignore: string[] = []) {
  const ignored = new Set([...metadata, ...ignore])
  for (const [key, value] of Object.entries(filters)) {
    if (ignored.has(key) || Object.getOwnPropertyDescriptor(filters, key)?.get) continue
    if (Array.isArray(value)) filters[key] = []
    else if (value && typeof value === 'object' && !(value instanceof Date))
      clearFilterValues(value)
    else if (typeof value === 'string') filters[key] = neutral.has(value.toUpperCase()) ? value : ''
    else if (typeof value === 'boolean') filters[key] = false
    else filters[key] = null
  }
}
