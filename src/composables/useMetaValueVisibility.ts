import { ref, watch } from 'vue'
import type { MetaResumo } from '@/repositories/metas-repository'
import { formatCurrencyBR } from '@/utils/formatters'
import { MASKED_MONEY, useMonetaryVisibility } from '@/utils/monetaryVisibility'

const overrides = ref(new Map<number, boolean>())
const { hidden } = useMonetaryVisibility()
watch(hidden, () => overrides.value.clear(), { flush: 'sync' })

export function useMetaValueVisibility() {
  function areValuesHidden(metaId: number) {
    return overrides.value.get(metaId) ?? hidden.value
  }

  function toggleValues(metaId: number) {
    overrides.value.set(metaId, !areValuesHidden(metaId))
  }

  function setValuesHidden(metaIds: number[], value: boolean) {
    for (const metaId of metaIds) overrides.value.set(metaId, value)
  }

  function formatMetaValue(meta: Pick<MetaResumo, 'id' | 'metrica'>, value: number) {
    if (meta.metrica === 'QUANTIDADE') return String(Math.round(value || 0))
    if (areValuesHidden(meta.id)) return MASKED_MONEY
    return formatCurrencyBR(value || 0)
  }

  return { areValuesHidden, toggleValues, setValuesHidden, formatMetaValue }
}
