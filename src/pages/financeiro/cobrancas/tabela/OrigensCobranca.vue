<script setup lang="ts">
import { computed } from 'vue'
import EntityLink from '@/components/navigation/EntityLink.vue'
import { linkedRecordId } from '@/components/navigation/linkedRecord'
import type { CobrancaFinanceira, OrigemCobranca } from '@/types/schemas'
const props = defineProps<{ cobranca: CobrancaFinanceira }>()
const origens = computed(() => {
  const data = props.cobranca
  const fallback: OrigemCobranca[] = []
  if (data.LancamentoParcela?.lancamentoId)
    fallback.push({
      tipo: 'lancamento',
      id: data.LancamentoParcela.lancamentoId,
      label: 'Lançamento financeiro',
    })
  if (data.vendaId)
    fallback.push({
      tipo: 'venda',
      id: data.vendaId,
      label: data.Venda?.Uid || `Venda #${data.vendaId}`,
    })
  if (data.ordemServicoId)
    fallback.push({
      tipo: 'ordem',
      id: data.ordemServicoId,
      label: data.Ordemservico?.Uid || `OS #${data.ordemServicoId}`,
    })
  return [
    ...new Map(
      (data.origens ?? fallback)
        .filter((o) => linkedRecordId(o.id))
        .map((o) => [`${o.tipo}:${o.id}`, o]),
    ).values(),
  ]
})
</script>

<template>
  <div
    v-if="origens.length"
    class="flex min-w-0 flex-col items-start gap-1 text-xs"
    aria-label="Origens vinculadas"
  >
    <EntityLink
      v-for="origem in origens.slice(0, 3)"
      :key="`${origem.tipo}:${origem.id}`"
      :kind="origem.tipo"
      :record-id="origem.id"
      :label="origem.label"
    />
    <details v-if="origens.length > 3" class="max-w-full">
      <summary class="cursor-pointer text-muted-foreground">
        Mais {{ origens.length - 3 }} origem(ns)
      </summary>
      <div class="mt-1 flex flex-col items-start gap-1">
        <EntityLink
          v-for="origem in origens.slice(3)"
          :key="`${origem.tipo}:${origem.id}`"
          :kind="origem.tipo"
          :record-id="origem.id"
          :label="origem.label"
        />
      </div>
    </details>
  </div>
  <EntityLink
    v-else-if="linkedRecordId(cobranca.clienteId)"
    kind="cliente"
    :record-id="cobranca.clienteId"
    :label="cobranca.Cliente?.nome || `Cliente #${cobranca.clienteId}`"
    client-tab="cobrancas"
    class="text-xs"
  />
  <span v-else class="text-xs text-muted-foreground">Sem vínculo</span>
</template>
