import { readonly, ref } from 'vue'
import {
  formatCurrencyBR,
  formatToMoneyValue,
  formatToMoneyDecimalValue,
} from '@/utils/formatters'

export const MASKED_MONEY = 'R$ ••••'
const hidden = ref(false)

export function useMonetaryVisibility() {
  function setHidden(value: boolean) { hidden.value = value }
  function toggle() { setHidden(!hidden.value) }
  return { hidden: readonly(hidden), setHidden, toggle }
}

/** Só a apresentação muda; cálculos, campos de edição e exportações usam os valores originais. */
export function maskMonetaryText(value: string | number | null | undefined): string {
  const text = value == null ? '' : String(value)
  if (!hidden.value) return text
  return text.replace(/(?:[-−]\s*)?R\$\s*(?:[-−]\s*)?\d+(?:[.,]\d+)*(?:\s?(?:mil|mi|bi|[kKmMbB])\b)?/g, MASKED_MONEY)
}

export function formatPrivateCurrency(value: number | string) {
  return hidden.value ? MASKED_MONEY : formatCurrencyBR(value)
}

export function formatPrivateMoneyValue(value: Parameters<typeof formatToMoneyValue>[0]) {
  return hidden.value ? MASKED_MONEY : formatToMoneyValue(value)
}

export function formatPrivateMoneyDecimalValue(value: Parameters<typeof formatToMoneyDecimalValue>[0]) {
  return hidden.value ? MASKED_MONEY : formatToMoneyDecimalValue(value)
}
