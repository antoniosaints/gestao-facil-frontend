<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { Clock3, Globe, MapPinned, Pencil } from 'lucide-vue-next'
import DataTable from '@/components/tabela/DataTable.vue'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { AppTooltip } from '@/components/ui/tooltip'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useQuadraStore } from '@/stores/arena/quadraStore'
import { useUiStore } from '@/stores/ui/uiStore'
import { canPerform } from '@/hooks/authorize'
import { formatPrivateCurrency } from '@/utils/monetaryVisibility'
const store = useQuadraStore(),
  ui = useUiStore()
const filters = reactive({ active: 'true', update: store.filters.update })
const status = computed({
  get: () => filters.active || 'TODAS',
  set: (value: string) => {
    filters.active = value === 'TODAS' ? '' : value
  },
})
watch(
  () => store.filters.update,
  (value) => {
    filters.update = value
  },
)
const columns: ColumnDef<any>[] = [
  { accessorKey: 'name' },
  { accessorKey: 'precoHora' },
  { accessorKey: 'tempoReserva' },
  { accessorKey: 'active' },
]
</script>
<template>
  <DataTable
    :columns="columns"
    :show-column-toggle="false"
    api="/arenas/quadras/tabela"
    :filters="filters"
    state-key="arena:quadras"
    record-label="quadras"
    search-placeholder="Buscar quadra ou descrição…"
    empty-title="Nenhuma quadra encontrada"
    empty-description="Ajuste a busca ou o status para consultar as quadras."
    ><template #filters
      ><Select v-model="status"
        ><SelectTrigger class="w-full sm:w-44 sm:shrink-0" aria-label="Filtrar status das quadras"
          ><SelectValue /></SelectTrigger
        ><SelectContent
          ><SelectItem value="TODAS">Todas as quadras</SelectItem
          ><SelectItem value="true">Ativas</SelectItem
          ><SelectItem value="false">Inativas</SelectItem></SelectContent
        ></Select
      ></template
    >
    <template #records="{ rows, loading }">
      <div
        v-if="loading"
        class="grid gap-2 md:grid-cols-2 lg:grid-cols-3"
        role="status"
        aria-label="Carregando quadras"
      >
        <Skeleton v-for="index in 3" :key="index" class="h-40 rounded-xl" />
      </div>
      <div
        v-else-if="rows.length"
        class="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3"
        role="list"
        aria-label="Quadras"
      >
        <article
          v-for="row in rows"
          :key="row.id"
          class="operation-card flex min-w-0 flex-col rounded-xl border bg-card p-4"
          role="listitem"
          :aria-label="row.name || 'Quadra'"
        >
          <div class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
            <AppTooltip :text="row.name || 'Quadra sem nome'"
              ><h3
                tabindex="0"
                class="min-w-0 truncate rounded-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {{ row.name || 'Quadra sem nome' }}
              </h3></AppTooltip
            >
            <p class="shrink-0 whitespace-nowrap text-sm font-medium tabular-nums">
              {{ formatPrivateCurrency(Number(row.precoHora || 0))
              }}<span class="text-xs font-normal text-muted-foreground">/hora</span>
            </p>
          </div>
          <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
            <BadgeCell
              :label="row.active ? 'Ativa' : 'Inativa'"
              :color="row.active ? 'green' : 'gray'"
              size="sm"
              :capitalize="false"
            />
            <span class="inline-flex items-center gap-1 text-xs text-muted-foreground"
              ><Clock3 class="size-3.5" aria-hidden="true" />{{
                row.tempoReserva || '—'
              }}
              min/reserva</span
            >
          </div>
          <AppTooltip :text="row.description"
            ><p
              class="my-3 line-clamp-2 min-h-8 break-words text-xs leading-relaxed text-muted-foreground"
            >
              {{ row.description || 'Sem descrição.' }}
            </p></AppTooltip
          >
          <div class="mt-auto flex flex-wrap items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1 text-xs text-muted-foreground"
              ><Globe class="size-3.5" aria-hidden="true" />{{
                row.permitirReservaOnline
                  ? 'Reserva online disponível'
                  : 'Reserva online indisponível'
              }}</span
            >
            <Button
              v-if="canPerform(ui.usuarioLogged, 'arena:gerenciar_quadras')"
              variant="outline"
              size="sm"
              :aria-label="`Editar quadra ${row.name}`"
              @click="store.openUpdate(row.id)"
              ><Pencil class="size-3.5" aria-hidden="true" />Editar</Button
            >
          </div>
        </article>
      </div>
      <div
        v-else
        class="flex min-h-64 flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center"
        role="status"
      >
        <MapPinned class="mb-1 size-9 text-muted-foreground" aria-hidden="true" />
        <h3 class="font-semibold">Nenhuma quadra encontrada</h3>
        <p class="text-sm text-muted-foreground">
          Ajuste a busca ou o status para consultar as quadras.
        </p>
      </div>
    </template>
  </DataTable>
</template>
