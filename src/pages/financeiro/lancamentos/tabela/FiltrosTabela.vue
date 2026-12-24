<script setup lang="ts">
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'
import FilterCount from '@/components/formulario/FilterCount.vue'

import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { useFilterFeedback } from '@/composables/useFilterFeedback'
const filterFeedback = useFilterFeedback()
import { computed } from 'vue'
import { CalendarDays, CheckCircle2, ChevronDown, Filter } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const props = defineProps<{
  periodo: 'MES_ATUAL' | 'MES_PASSADO' | 'TODOS' | 'PERSONALIZADO'
  categoriaId?: number | null
  status?: string
  hasActiveFilters: boolean
}>()
defineEmits<{
  periodo: [value: string]
  categoria: [value: string | number | null]
  status: [value: string]
  advanced: []
  clear: []
}>()
const periodLabel = computed(
  () =>
    ({
      MES_ATUAL: 'Este mês',
      MES_PASSADO: 'Mês passado',
      TODOS: 'Todo o período',
      PERSONALIZADO: 'Período personalizado',
    })[props.periodo],
)
const statuses = [
  { value: 'TODOS', label: 'Todos os status' },
  { value: 'PAGO', label: 'Pago' },
  { value: 'PENDENTE', label: 'Pendente' },
  { value: 'ATRASADO', label: 'Atrasado' },
  { value: 'PARCIAL', label: 'Parcial' },
]
const statusLabel = computed(() =>
  props.status && props.status !== 'TODOS'
    ? statuses.find((s) => s.value === props.status)?.label
    : 'Status',
)
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child
      ><Button variant="outline" class="gap-2" aria-label="Filtrar por período"
        ><CalendarDays class="h-4 w-4" /><span class="max-w-40 truncate">{{ periodLabel }}</span
        ><ChevronDown class="h-3.5 w-3.5" /></Button
    ></DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuRadioGroup
        :model-value="periodo"
        @update:model-value="$emit('periodo', String($event))"
        ><DropdownMenuRadioItem value="TODOS">Todo o período</DropdownMenuRadioItem
        ><DropdownMenuRadioItem value="MES_ATUAL">Este mês</DropdownMenuRadioItem
        ><DropdownMenuRadioItem value="MES_PASSADO"
          >Mês passado</DropdownMenuRadioItem
        ></DropdownMenuRadioGroup
      >
      <DropdownMenuSeparator /><DropdownMenuItem @select="$emit('advanced')"
        >Personalizar período…</DropdownMenuItem
      >
    </DropdownMenuContent>
  </DropdownMenu>
  <Select2Ajax
    class="category-filter w-full sm:w-48"
    :model-value="categoriaId ?? null"
    url="/lancamentos/categorias/select2"
    placeholder="Categoria"
    aria-label="Filtrar por categoria"
    allow-clear
    @update:model-value="$emit('categoria', $event)"
  />
  <DropdownMenu>
    <DropdownMenuTrigger as-child
      ><Button variant="outline" class="gap-2" aria-label="Filtrar por status"
        ><CheckCircle2 class="h-4 w-4" /><span>{{ statusLabel }}</span
        ><ChevronDown class="h-3.5 w-3.5" /></Button
    ></DropdownMenuTrigger>
    <DropdownMenuContent align="end"
      ><DropdownMenuRadioGroup
        :model-value="status || 'TODOS'"
        @update:model-value="$emit('status', String($event))"
        ><DropdownMenuRadioItem
          v-for="option in statuses"
          :key="option.value"
          :value="option.value"
          >{{ option.label }}</DropdownMenuRadioItem
        ></DropdownMenuRadioGroup
      ></DropdownMenuContent
    >
  </DropdownMenu>
  <Button variant="outline" class="gap-2 relative overflow-visible" @click="$emit('advanced')"
    ><Filter class="h-4 w-4" />Mais filtros
    <FilterCount :count="filterFeedback?.count.value ?? 0" />
  </Button>
  <ActiveFilterStatus
    v-if="filterFeedback"
    :count="filterFeedback.count.value"
    @clear="filterFeedback.clear"
  />
</template>

<style scoped>
.category-filter :deep([role='combobox']) {
  background-color: hsl(var(--background));
  color: hsl(var(--foreground));
}
.category-filter :deep([role='combobox']:hover) {
  background-color: hsl(var(--accent));
  color: hsl(var(--accent-foreground));
}
.category-filter :deep([role='combobox'] > svg) {
  opacity: 1;
}
</style>
