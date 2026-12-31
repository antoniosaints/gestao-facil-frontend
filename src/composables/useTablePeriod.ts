import { ref, watch } from 'vue'
import { endOfDay, startOfDay } from 'date-fns'

/** Mantém o calendário alinhado ao período restaurado pela tabela. */
export function useTablePeriod(filters: { inicio: string; fim: string }) {
  function readPeriod(): Date[] | null {
    if (!filters.inicio || !filters.fim) return null
    const dates = [new Date(filters.inicio), new Date(filters.fim)]
    return dates.every((date) => Number.isFinite(date.getTime())) ? dates : null
  }
  const period = ref<Date[] | null>(readPeriod())
  watch(
    period,
    (value) => {
      if (value && (!value[0] || !value[1])) return
      filters.inicio = value ? startOfDay(value[0]).toISOString() : ''
      filters.fim = value ? endOfDay(value[1]).toISOString() : ''
    },
    { deep: true },
  )
  watch(
    () => [filters.inicio, filters.fim],
    () => {
      const next = readPeriod()
      if (
        next?.[0].getTime() === period.value?.[0]?.getTime() &&
        next?.[1].getTime() === period.value?.[1]?.getTime()
      )
        return
      period.value = next
    },
  )
  return period
}
