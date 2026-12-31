<script setup lang="ts">
import { maskMonetaryText } from '@/utils/monetaryVisibility'

import { watch } from 'vue'
import type { Table } from '@tanstack/vue-table'
import { X } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import ParcelasBulkBar from '../components/ParcelasBulkBar.vue'
import { useParcelasLote } from './useParcelasLote'
import type { ParcelaListing } from './columns'
const props = defineProps<{ table?: Table<ParcelaListing>; rows?: ParcelaListing[] }>()
const lote = useParcelasLote()
watch(
  () => props.rows ?? props.table?.getRowModel().rows.map((row) => row.original) ?? [],
  (rows) => lote.atualizarVisiveis(rows),
  { immediate: true },
)
</script>

<template>
  <div v-if="lote.total.value || lote.resultado.value" class="mb-2 space-y-2">
    <ParcelasBulkBar
      :total="lote.total.value"
      :valor="lote.valor.value"
      :pendentes="lote.pendentes.value"
      :pagas="lote.pagas.value"
      :sem-cobranca="0"
      :processando="lote.processando.value"
      :permitir-cobranca="false"
      @efetivar="lote.abrirEfetivar"
      @estornar="lote.executar('estornar')"
      @excluir="lote.executar('excluir')"
      @ignorar="lote.executar('ignorar')"
      @reativar="lote.executar('reativar')"
      @limpar="lote.limpar"
    />
    <section
      v-if="lote.resultado.value"
      class="rounded-lg border bg-card p-3 text-sm"
      aria-label="Resultado da operação em lote"
    >
      <div class="flex items-start justify-between gap-2">
        <p role="status" aria-live="polite">
          <strong>{{ lote.resultado.value.atualizadas }}</strong> parcela(s)
          {{ lote.resultado.value.acao }}.
          <span v-if="lote.resultado.value.ignoradas.length"
            >{{ lote.resultado.value.ignoradas.length }} não puderam receber a operação.</span
          >
        </p>
        <Button
          variant="ghost"
          size="icon"
          class="h-6 w-6 shrink-0"
          aria-label="Fechar resultado do lote"
          @click="lote.resultado.value = null"
          ><X class="h-4 w-4"
        /></Button>
      </div>
      <details v-if="lote.resultado.value.ignoradas.length" class="mt-2">
        <summary class="cursor-pointer font-medium text-primary">
          Ver parcelas não aplicadas e motivos
        </summary>
        <ul class="mt-2 max-h-60 space-y-2 overflow-y-auto text-xs text-muted-foreground">
          <li v-for="item in lote.resultado.value.ignoradas" :key="item.id">
            <strong class="text-foreground">{{ maskMonetaryText(item.descricao) }}</strong> · #{{ item.id }} —
            {{ item.motivo }}
          </li>
        </ul>
      </details>
    </section>
  </div>
</template>
