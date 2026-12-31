<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import DataTable from '@/components/tabela/DataTable.vue'
import { useTablePeriod } from '@/composables/useTablePeriod'
import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { ColumnDef } from '@tanstack/vue-table'
import type { ComandaVenda } from '@/types/schemas'
import { CalendarDays, ConciergeBell } from 'lucide-vue-next'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { AppTooltip } from '@/components/ui/tooltip'
import { formatPrivateCurrency } from '@/utils/monetaryVisibility'
import Actions from './Actions.vue'
import { useComandaStore } from '@/stores/arena/comandaStore'
const store = useComandaStore()
const columnsComandas: ColumnDef<ComandaVenda>[] = [
  { accessorKey: 'id' },
  { accessorKey: 'clienteNome' },
  { accessorKey: 'status' },
  { accessorKey: 'abertura' },
]
const labels: Record<string, string> = {
  ABERTA: 'Aberta',
  PENDENTE: 'Pendente',
  FECHADA: 'Fechada',
  CANCELADA: 'Cancelada',
}
const statusColor = (status: string) =>
  status === 'ABERTA'
    ? 'blue'
    : status === 'PENDENTE'
      ? 'orange'
      : status === 'FECHADA'
        ? 'green'
        : 'red'
function summary(item: ComandaVenda) {
  return {
    itensAbertos: item.resumo?.itensAbertos ?? item.itensAbertos ?? 0,
    valorItensAbertos: Number(item.resumo?.valorItensAbertos ?? item.valorItensAbertos ?? 0),
    valorPendente: Number(item.resumo?.valorPendente ?? item.valorPendente ?? 0),
    valorPago: Number(item.resumo?.valorPago ?? item.valorPago ?? 0),
  }
}
const customerName = (item: ComandaVenda) =>
  item.Cliente?.nome || item.clienteNome || `Comanda #${item.id}`
const filters = reactive({
  status: store.filters.status || '',
  update: store.filters.update,
  inicio: '',
  fim: '',
})
const period = useTablePeriod(filters)
const status = computed({
  get: () => filters.status || 'TODAS',
  set: (value: string) => {
    filters.status = value === 'TODAS' ? '' : value
    store.filters.status = filters.status || undefined
    store.updateTable()
  },
})
watch(
  () => store.filters.update,
  (value) => {
    filters.update = value
  },
)
watch(
  () => store.filters.status,
  (value) => {
    filters.status = value || ''
  },
)
watch(
  () => filters.status,
  (value) => {
    store.filters.status = value || undefined
  },
)
function clearFilters() {
  filters.status = ''
  period.value = null
  filters.inicio = ''
  filters.fim = ''
  store.filters.status = undefined
  store.updateTable()
}
</script>
<template>
  <DataTable
    :columns="columnsComandas"
    :show-column-toggle="false"
    api="/vendas/comandas"
    :filters="filters"
    :filter-reset="clearFilters"
    state-key="arena:comandas"
    record-label="comandas"
    search-placeholder="Buscar comanda, cliente ou observação…"
    empty-title="Nenhuma comanda encontrada"
    empty-description="Ajuste o período ou o status para consultar as comandas."
    ><template #filters
      ><div class="w-full min-w-0 sm:w-72 sm:shrink-0">
        <Calendarpicker v-model="period" :range="true" aria-label="Período das comandas" />
      </div>
      <Select v-model="status"
        ><SelectTrigger class="w-full sm:w-56 sm:shrink-0" aria-label="Filtrar status das comandas"
          ><SelectValue /></SelectTrigger
        ><SelectContent
          ><SelectItem value="TODAS">Todas as comandas</SelectItem
          ><SelectItem value="ABERTA,PENDENTE">Abertas e pendentes</SelectItem
          ><SelectItem value="ABERTA">Abertas</SelectItem
          ><SelectItem value="PENDENTE">Pendentes</SelectItem
          ><SelectItem value="FECHADA">Fechadas</SelectItem
          ><SelectItem value="CANCELADA">Canceladas</SelectItem></SelectContent
        ></Select
      ></template
    >
    <template #records="{ rows, loading }">
      <div
        v-if="loading"
        class="grid gap-2 md:grid-cols-2 lg:grid-cols-3"
        role="status"
        aria-label="Carregando comandas"
      >
        <Skeleton v-for="index in 3" :key="index" class="h-52 rounded-xl" />
      </div>
      <div
        v-else-if="rows.length"
        class="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3"
        role="list"
        aria-label="Comandas"
      >
        <article
          v-for="item in rows"
          :key="item.id"
          class="operation-card flex min-w-0 flex-col justify-between rounded-xl border bg-card p-4"
          role="listitem"
          :aria-label="`Comanda de ${customerName(item)}`"
        >
          <div>
            <div class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
              <div class="flex min-w-0 items-center gap-1.5">
                <ConciergeBell class="size-4 shrink-0 text-primary" aria-hidden="true" /><AppTooltip
                  :text="customerName(item)"
                  ><h3
                    class="min-w-0 truncate rounded-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    tabindex="0"
                  >
                    {{ customerName(item) }}
                  </h3></AppTooltip
                >
              </div>
              <p class="shrink-0 whitespace-nowrap text-sm font-medium tabular-nums">
                {{ formatPrivateCurrency(summary(item).valorItensAbertos) }}
              </p>
            </div>
            <Badge
              v-if="item.ArenaReservas?.Quadra?.name"
              variant="secondary"
              class="mt-1 max-w-full font-normal"
              ><span class="truncate">{{ item.ArenaReservas.Quadra.name }}</span></Badge
            >
            <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
              <BadgeCell
                :label="labels[item.status] || item.status"
                :color="statusColor(item.status)"
                size="sm"
                :capitalize="false"
              /><span class="inline-flex items-center gap-1 text-xs text-muted-foreground"
                ><CalendarDays class="size-3.5" aria-hidden="true" />{{
                  new Date(item.abertura).toLocaleDateString('pt-BR')
                }}</span
              >
            </div>
            <div class="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
              <span class="rounded-md bg-muted px-2 py-1"
                >{{ summary(item).itensAbertos }} item(ns) abertos</span
              ><span class="rounded-md bg-muted px-2 py-1"
                >A receber {{ formatPrivateCurrency(summary(item).valorPendente) }}</span
              ><span class="rounded-md bg-muted px-2 py-1"
                >Pago {{ formatPrivateCurrency(summary(item).valorPago) }}</span
              >
            </div>
            <AppTooltip :text="item.observacao"
              ><p
                class="mt-2 line-clamp-2 min-h-8 break-words text-xs leading-relaxed text-muted-foreground"
              >
                {{ item.observacao || 'Sem observações registradas.' }}
              </p></AppTooltip
            >
          </div>
          <Actions class="mt-3" :data="item" presentation="card" />
        </article>
      </div>
      <div
        v-else
        class="flex min-h-64 flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center"
        role="status"
      >
        <ConciergeBell class="mb-1 size-9 text-muted-foreground" aria-hidden="true" />
        <h3 class="font-semibold">Nenhuma comanda encontrada</h3>
        <p class="text-sm text-muted-foreground">
          Ajuste o período ou o status para consultar as comandas.
        </p>
      </div>
    </template>
  </DataTable>
</template>
