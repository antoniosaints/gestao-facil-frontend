<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Table } from '@tanstack/vue-table'
import type { Vendas } from '@/types/schemas'
import { Button } from '@/components/ui/button'
import { DollarSign, FileText, Printer, SquareMinus, Trash2, X } from 'lucide-vue-next'
import {
  estornarVendasEmMassa,
  excluirVendasEmMassa,
  faturarVendasEmMassa,
  gerarCupomPdfVendasEmMassa,
  imprimirVendasEmMassa,
} from '../ActionsVendas'

import { useUiStore } from '@/stores/ui/uiStore'
const ui = useUiStore()
const can = (action: string) => ui.can?.(`vendas:${action}`) ?? true
const props = defineProps<{ table: Table<Vendas> }>()
const processando = ref(false)

const vendasSelecionadas = computed(() =>
  props.table.getSelectedRowModel().rows.map((row) => row.original),
)
const total = computed(() => vendasSelecionadas.value.length)

function limparSelecao() {
  props.table.resetRowSelection()
}

async function executar(acao: (vendas: Vendas[]) => boolean | Promise<boolean>) {
  if (processando.value) return
  processando.value = true
  try {
    const limpar = await acao(vendasSelecionadas.value)
    if (limpar) limparSelecao()
  } finally {
    processando.value = false
  }
}
</script>

<template>
  <div
    v-if="total > 0"
    :inert="processando"
    :aria-busy="processando"
    class="mb-2 flex flex-wrap items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2"
  >
    <span class="text-sm font-medium text-foreground">
      {{ total }} venda(s) selecionada(s)
    </span>

    <div class="ml-auto flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        class="bg-green-600 text-white hover:bg-green-700"
        v-if="can('faturar')" @click="executar(faturarVendasEmMassa)"
      >
        <DollarSign class="h-4 w-4" /> Faturar
      </Button>
      <Button
        size="sm"
        variant="secondary"
        v-if="can('estornar')" @click="executar(estornarVendasEmMassa)"
      >
        <SquareMinus class="h-4 w-4" /> Estornar
      </Button>
      <Button
        size="sm"
        variant="outline"
        class="bg-card"
        v-if="can('imprimir')" @click="executar(imprimirVendasEmMassa)"
      >
        <Printer class="h-4 w-4" /> Imprimir
      </Button>
      <Button
        size="sm"
        variant="outline"
        class="bg-card"
        v-if="can('exportar')" @click="executar(gerarCupomPdfVendasEmMassa)"
      >
        <FileText class="h-4 w-4" /> Cupom PDF
      </Button>
      <Button
        size="sm"
        variant="destructive"
        v-if="can('excluir')" @click="executar(excluirVendasEmMassa)"
      >
        <Trash2 class="h-4 w-4" /> Excluir
      </Button>

      <Button
        size="sm"
        variant="ghost"
        class="text-muted-foreground"
        @click="limparSelecao"
      >
        <X class="h-4 w-4" /> Limpar
      </Button>
    </div>
  </div>
</template>
