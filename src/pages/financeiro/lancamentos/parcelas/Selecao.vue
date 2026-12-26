<script setup lang="ts">
import { computed } from 'vue'
import { Checkbox } from '@/components/ui/checkbox'
import { useParcelasLote } from './useParcelasLote'
import type { ParcelaListing } from './columns'
const props = defineProps<{
  data?: ParcelaListing
  getRows?: () => ParcelaListing[]
  disabled?: boolean
}>()
const lote = useParcelasLote()
const checked = computed(() => {
  if (props.data) return lote.estaSelecionada(props.data.id)
  const rows = props.getRows?.() ?? []
  const selected = rows.filter((row) => lote.estaSelecionada(row.id)).length
  return rows.length > 0 && selected === rows.length ? true : selected > 0 ? 'indeterminate' : false
})
function marcar(value: boolean | 'indeterminate') {
  if (props.data) lote.marcar(props.data, value === true)
  else lote.marcarPagina(props.getRows?.() ?? [], value === true)
}
</script>
<template>
  <Checkbox
    :model-value="checked"
    :disabled="disabled || lote.processando.value"
    :aria-label="
      data
        ? `Selecionar parcela ${data.numero} de ${data.descricao}`
        : 'Selecionar parcelas desta página'
    "
    @update:model-value="marcar"
  />
</template>
