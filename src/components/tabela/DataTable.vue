<template>
  <div class="w-full" :class="{ 'table-subtle': feedback === 'subtle' }">
    <!-- Busca e menu -->
    <div class="flex flex-wrap items-center gap-2 py-2">
      <div class="flex w-full min-w-0 items-center gap-2 sm:w-auto sm:min-w-52 sm:flex-1" :class="{ 'sm:max-w-xl': !compact }" aria-label="Busca e limpeza de filtros">
      <div
        class="flex min-w-0 flex-1 items-center space-x-1 rounded-md border border-border bg-card pl-4 focus-within:border-ring focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring"
      >
        <Search
          v-if="feedback === 'subtle'"
          class="size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <i v-else class="fa-solid fa-magnifying-glass text-sm" aria-hidden="true"></i>
        <Input
          type="search"
          :aria-label="searchPlaceholder || 'Buscar registros'"
          :placeholder="searchPlaceholder || 'Buscar registros…'"
          :model-value="search"
          @update:model-value="setSearch"
          class="min-w-0 border-none bg-transparent outline-none focus-visible:ring-0 shadow-none"
        />
      </div>
      <ActiveFilterStatus inline class="shrink-0" :count="activeFiltersCount" @clear="clearActiveFilters" />
      </div>
      <div
        v-if="$slots.filters"
        class="flex w-full min-w-0 max-w-full flex-wrap items-center gap-2 sm:w-auto"
        aria-label="Filtros da tabela"
      >
        <slot name="filters" :table="table" :loading="refreshing" />
      </div>
      <div class="ml-auto flex max-w-full shrink-0 flex-wrap items-center justify-end gap-2">
        <Select v-model="pageSize">
          <SelectTrigger class="w-20 shrink-0 border border-border" aria-label="Registros por página">
            <SelectValue placeholder="Registros por página" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem :value="10"> 10 </SelectItem>
            <SelectItem :value="20"> 20 </SelectItem>
            <SelectItem :value="25"> 25 </SelectItem>
            <SelectItem :value="50"> 50 </SelectItem>
          </SelectContent>
        </Select>
        <DropdownMenu v-if="showColumnToggle">
          <DropdownMenuTrigger as-child>
            <Button variant="outline" class="shrink-0 bg-card border border-border">
              <Eye />
              Colunas
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuCheckboxItem
              v-for="column in table.getAllColumns().filter((column) => column.getCanHide())"
              :key="column.id"
              class="capitalize"
              :model-value="column.getIsVisible()"
              @update:model-value="(value: boolean) => column.toggleVisibility(!!value)"
            >
              {{ columnLabel(column) }}
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>

    <!-- Barra de ações (ex: ações em massa por seleção) -->
    <slot name="toolbar" :table="table" :selected-count="table.getSelectedRowModel().rows.length" />

    <div
      v-if="feedback === 'subtle'"
      class="sr-only"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <span v-if="refreshing || busy">
        {{ data.length ? 'Atualizando listagem…' : 'Carregando registros…' }}
      </span>
      <span v-else-if="!error && !errorMessage && data.length">Listagem atualizada</span>
    </div>

    <div
      v-if="error || errorMessage"
      class="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
      role="alert"
    >
      <span>{{ errorMessage || error }}</span>
      <Button size="sm" variant="outline" @click="errorMessage ? emit('retry') : fetchData()">Tentar novamente</Button>
    </div>

    <!-- Tabela -->
    <slot name="records" :rows="data" :loading="loading || busy">
    <div
      ref="tableFrame"
      class="table-frame relative rounded-lg border bg-background overflow-x-auto"
      :class="feedback === 'subtle' ? 'border-border/80' : 'border-gray-300 dark:border-gray-600'"
      :aria-busy="refreshing || busy"
    >
      <Table class="min-w-full">
        <TableHeader class="bg-gray-100 dark:bg-gray-800">
          <TableRow v-for="headerGroup in table.getHeaderGroups()" :key="headerGroup.id">
            <!-- `rowsKey` entra na key para remontar o cabeçalho quando o conjunto de linhas
                             muda. O contexto do header (table/column/header) é estável entre renders, então
                             o Vue nunca atualiza o componente do header por props: sem isso um header que
                             depende das linhas (o checkbox "selecionar tudo") fica preso ao primeiro render,
                             quando os dados ainda não chegaram. -->
            <TableHead
              v-for="(header, i) in headerGroup.headers"
              :key="`${header.id}-${rowsKey}`"
              :aria-sort="
                header.column.getIsSorted() === 'asc'
                  ? 'ascending'
                  : header.column.getIsSorted() === 'desc'
                    ? 'descending'
                    : undefined
              "
              :class="[
                stickyLastColumn && i === headerGroup.headers.length - 1
                  ? 'table-sticky-actions sticky right-0 bg-gray-100 dark:bg-gray-800 z-10'
                  : '',
              ]"
            >
              <FlexRender
                v-if="!header.isPlaceholder"
                :render="header.column.columnDef.header"
                :props="header.getContext()"
              />
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          <template v-if="feedback === 'subtle' && (loading || busy)">
            <TableRow
              v-for="index in skeletonRowCount"
              :key="`skeleton-${index}`"
              aria-hidden="true"
              class="pointer-events-none"
              :style="{ height: skeletonRowHeights[index - 1] ? `${skeletonRowHeights[index - 1]}px` : '2.75rem' }"
            >
              <TableCell
                v-for="column in table.getVisibleLeafColumns()"
                :key="column.id"
                class="px-2 py-1.5"
              >
                <div
                  class="h-3 rounded bg-muted/70"
                  :class="column.id === 'select' ? 'w-4' : 'w-3/4 min-w-10'"
                />
              </TableCell>
            </TableRow>
          </template>
          <template v-else-if="data.length">
            <TableRow
              v-for="row in table.getRowModel().rows"
              :key="row.id"
              data-table-data-row
              :class="rowAction ? 'cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring' : undefined"
              :tabindex="rowAction ? 0 : undefined"
              :aria-label="rowAction?.label(row.original)"
              @click="activateRow($event, row.original)"
              @keydown="activateRowWithKeyboard($event, row.original)"
            >
              <TableCell
                class="text-nowrap px-2 py-1.5"
                v-for="(cell, i) in row.getVisibleCells()"
                :key="cell.id"
                :class="[
                  stickyLastColumn && i === row.getVisibleCells().length - 1
                    ? 'table-sticky-actions sticky right-0 bg-gray-50 dark:bg-gray-900 z-10'
                    : '',
                ]"
              >
                <FlexRender :render="cell.column.columnDef.cell" :props="cell.getContext()" />
              </TableCell>
            </TableRow>
          </template>

          <TableRow v-else-if="!error && !errorMessage">
            <TableCell v-if="loading || busy" :colspan="columns.length" class="h-48" aria-busy="true" />
            <TableCell v-else :colspan="columns.length" class="h-24 text-center">
              <Empty :class="compact ? 'p-4 md:p-5' : undefined">
                <EmptyHeader>
                  <EmptyMedia v-if="!compact" variant="icon">
                    <BadgeQuestionMark />
                  </EmptyMedia>
                  <EmptyTitle :class="compact ? 'text-sm font-semibold' : undefined">{{
                    search.trim()
                      ? 'Nenhum resultado para esta busca'
                      : emptyTitle || 'Nenhum registro encontrado'
                  }}</EmptyTitle>
                  <EmptyDescription :class="compact ? 'text-xs' : undefined">
                    {{
                      search.trim()
                        ? 'Tente outro termo ou limpe a busca para ver os registros.'
                        : emptyDescription ||
                          'Não há registros para os filtros atuais. Revise os filtros ou adicione um novo cadastro.'
                    }}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <div
        v-if="(loading || busy) && feedback !== 'subtle'"
        class="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-background/90 backdrop-blur-[1px]"
        role="status"
      >
        <img src="/images/infinite-spinner.svg" alt="" class="h-14 w-28 object-contain" />
        <span class="sr-only">Carregando tabela</span>
      </div>
    </div>

    </slot>

    <!-- Paginação -->
    <div
      v-if="!compact || total > 0 || pageIndex > 0"
      class="items-center gap-3 py-3"
      :class="
        paginationAlign === 'center'
          ? 'grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]'
          : 'flex flex-wrap'
      "
    >
      <div
        class="min-w-0 text-center text-xs text-muted-foreground md:text-left"
        aria-live="polite"
      >
        Exibindo {{ data.length }} de {{ total }} {{ recordLabel }}
      </div>
      <nav
        class="flex items-center gap-1"
        :class="paginationAlign === 'center' ? 'justify-center' : 'ml-auto justify-end'"
        aria-label="Paginação da tabela"
      >
        <Button
          type="button"
          variant="outline"
          size="icon"
          class="h-8 w-8"
          :disabled="pageIndex === 0 || refreshing"
          aria-label="Anterior"
          @click="pageIndex = Math.max(pageIndex - 1, 0)"
        >
          <ChevronLeft class="h-4 w-4" aria-hidden="true" /><span class="sr-only">Anterior</span>
        </Button>
        <template v-for="(page, index) in paginationItems" :key="`${page}:${index}`">
          <span
            v-if="page === 'ellipsis'"
            class="hidden px-1 text-xs text-muted-foreground sm:inline"
            aria-hidden="true"
            >…</span
          >
          <Button
            v-else
            type="button"
            :variant="page === pageIndex + 1 ? 'default' : 'outline'"
            size="icon"
            class="h-8 w-8"
            :class="{
              'hidden sm:inline-flex': page !== 1 && page !== totalPages && page !== pageIndex + 1,
            }"
            :aria-label="`Ir para página ${page}`"
            :aria-current="page === pageIndex + 1 ? 'page' : undefined"
            :disabled="refreshing"
            @click="pageIndex = page - 1"
            >{{ page }}</Button
          >
        </template>
        <Button
          type="button"
          variant="outline"
          size="icon"
          class="h-8 w-8"
          :disabled="pageIndex >= totalPages - 1 || refreshing"
          aria-label="Próximo"
          @click="pageIndex = Math.min(pageIndex + 1, totalPages - 1)"
        >
          <ChevronRight class="h-4 w-4" aria-hidden="true" /><span class="sr-only">Próximo</span>
        </Button>
      </nav>
      <div v-if="$slots['footer-summary']" class="min-w-0 md:justify-self-end">
        <slot
          name="footer-summary"
          :rows="data"
          :total="total"
          :loading="refreshing"
          :error="error"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useServerTable } from '@/composables/useServerTable'
import { FlexRender, type Column, type ColumnDef } from '@tanstack/vue-table'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { Input } from '../ui/input'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { Button } from '../ui/button'
import { BadgeQuestionMark, ChevronLeft, ChevronRight, Eye } from 'lucide-vue-next'
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue'
import { useResizeObserver } from '@vueuse/core'
import { Search } from 'lucide-vue-next'
import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { countActiveFilters, clearFilterValues } from '@/utils/filterFeedback'
import { useFilterFeedback } from '@/composables/useFilterFeedback'
import { useRoute } from 'vue-router'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '../ui/empty'

const props = withDefaults(
  defineProps<{
    columns: ColumnDef<any>[]
    api?: string
    /** Conjunto já carregado: utiliza os mesmos controles, ordenação e paginação. */
    rows?: any[]
    busy?: boolean
    errorMessage?: string
    searchText?: (row: any) => string
    filters?: Record<string, any> // 🔑 filtros externos opcionais
    /** Vínculos e recortes obrigatórios da tela não são filtros removíveis. */
    fixedFilterKeys?: string[]
    filterReset?: () => void
    /** Chave opcional para diferenciar tabelas que compartilham rota e endpoint. */
    stateKey?: string
    /** Incrementado externamente quando a busca textual deve ser descartada. */
    clearSearchToken?: number
    /** Notifica o contexto da tabela sobre o texto de busca atual. */
    onSearchChange?: (value: string) => void
    /** Reduz o espaço de carregamento e do estado vazio em modais. */
    compact?: boolean
    /** Mensagens opcionais para o estado vazio de cada domínio. */
    emptyTitle?: string
    emptyDescription?: string
    searchPlaceholder?: string
    columnLabels?: Record<string, string>
    /** Oculta o menu de colunas quando os registros são apresentados em cards. */
    showColumnToggle?: boolean
    /** Atualização silenciosa enquanto houver registros em andamento. */
    autoRefresh?: { intervalMs: number; when: (rows: any[]) => boolean }
    /** Skeleton nas consultas interativas; atualizações em segundo plano preservam os registros. */
    feedback?: 'overlay' | 'subtle'
    initialSearch?: string
    recordLabel?: string
    paginationAlign?: 'right' | 'center'
    /** Desative em tabelas cuja última coluna é informativa, em vez de ações. */
    stickyLastColumn?: boolean
    /** Ação opcional da linha; links, botões e outros controles preservam seu próprio clique. */
    rowAction?: { label: (row: any) => string; onClick: (row: any) => void }
  }>(),
  { api: '', feedback: 'subtle', recordLabel: 'registros', paginationAlign: 'right', stickyLastColumn: true, showColumnToggle: true },
)

const route = useRoute()
function activateRow(event: MouseEvent, row: any) {
  if (!props.rowAction || event.defaultPrevented || event.button !== 0
    || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
  const target = event.target as Element | null
  if (target?.closest('a, button, input, select, textarea, label, [role="button"], [role="link"], [role="checkbox"], [role="switch"], [contenteditable="true"]')) return
  if (window.getSelection()?.toString()) return
  props.rowAction.onClick(row)
}
function activateRowWithKeyboard(event: KeyboardEvent, row: any) {
  if (!props.rowAction || event.target !== event.currentTarget || event.defaultPrevented
    || !['Enter', ' '].includes(event.key)) return
  event.preventDefault()
  props.rowAction.onClick(row)
}
function columnLabel(column: Column<any>) {
  const meta = column.columnDef.meta as { label?: string } | undefined
  if (props.columnLabels?.[column.id]) return props.columnLabels[column.id]
  if (meta?.label) return meta.label
  if (typeof column.columnDef.header === 'string') return column.columnDef.header
  return column.id.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ')
}
const stateKey = props.stateKey || `${route.path}:${props.api}`

const {
  data,
  pageIndex,
  pageSize,
  totalPages,
  total,
  search,
  setSearch,
  table,
  loading,
  refreshing,
  error,
  fetchData,
} = useServerTable(props.api, props.columns, props.filters ?? {}, stateKey, props.initialSearch, { rows: () => props.rows, searchText: props.searchText })

const tableFrame = ref<HTMLElement | null>(null)
const skeletonRowHeights = shallowRef<number[]>([])
// Durante a consulta, mantém a quantidade e as dimensões da última página visível.
const skeletonRowCount = computed(() => Math.min(pageSize.value, data.value.length || (props.compact ? 4 : 10)))
function measureDataRows() {
  if (loading.value || !tableFrame.value) return
  const heights = Array.from(tableFrame.value.querySelectorAll<HTMLElement>('tbody tr[data-table-data-row]'))
    .map(row => row.getBoundingClientRect().height)
  if (!heights.length || heights.some(height => height <= 0)) return
  if (heights.length !== skeletonRowHeights.value.length || heights.some((height, index) => height !== skeletonRowHeights.value[index])) {
    skeletonRowHeights.value = heights
  }
}
watch([data, loading, () => table.getVisibleLeafColumns().length], measureDataRows, { flush: 'post' })
useResizeObserver(tableFrame, measureDataRows)

const parentFilterFeedback = useFilterFeedback()
const managedFilterFeedback = computed(() => Boolean(parentFilterFeedback && parentFilterFeedback.filters() === props.filters))
watch(managedFilterFeedback, (managed, previous) => {
  if (!parentFilterFeedback) return
  if (previous) parentFilterFeedback.tableControls.value--
  if (managed) parentFilterFeedback.tableControls.value++
}, { immediate: true })
onUnmounted(() => {
  if (managedFilterFeedback.value && parentFilterFeedback) parentFilterFeedback.tableControls.value--
})
const activeFiltersCount = computed(() => managedFilterFeedback.value && parentFilterFeedback
  ? parentFilterFeedback.count.value
  : countActiveFilters(props.filters, props.fixedFilterKeys) + Number(Boolean(search.value.trim())))
function clearActiveFilters() {
  if (managedFilterFeedback.value && parentFilterFeedback) {
    parentFilterFeedback.clear()
    return
  }
  setSearch('')
  pageIndex.value = 0
  if (props.filterReset) props.filterReset()
  else if (props.filters) clearFilterValues(props.filters, props.fixedFilterKeys)
}
watch(search, value => {
  if (managedFilterFeedback.value && parentFilterFeedback) parentFilterFeedback.search.value = value
}, { immediate: true })
if (parentFilterFeedback) watch(parentFilterFeedback.clearToken, () => {
  if (managedFilterFeedback.value) { setSearch(''); pageIndex.value = 0 }
}, { flush: 'sync' })

const paginationItems = computed<Array<number | 'ellipsis'>>(() => {
  const last = totalPages.value
  if (last <= 7) return Array.from({ length: last }, (_, index) => index + 1)
  const current = pageIndex.value + 1
  const pages = [...new Set([1, last, current - 1, current, current + 1])]
    .filter((page) => page >= 1 && page <= last)
    .sort((a, b) => a - b)
  const result: Array<number | 'ellipsis'> = []
  pages.forEach((page, index) => {
    if (index && page - pages[index - 1] > 1) result.push('ellipsis')
    result.push(page)
  })
  return result
})

const emit = defineEmits<{ 'loading-change': [loading: boolean]; retry: [] }>()
watch(refreshing, (value) => emit('loading-change', value), { immediate: true })

// Identifica as linhas atualmente exibidas; ver o comentário no <TableHead> do cabeçalho.
// A ordem das mesmas linhas não deve remontar o botão e perder o foco do menu.
const rowsKey = computed(() =>
  data.value
    .map((row: any) => String(row?.id))
    .sort()
    .join(','),
)

let refreshTimer: ReturnType<typeof setInterval> | undefined
function stopAutoRefresh() {
  if (refreshTimer) clearInterval(refreshTimer)
  refreshTimer = undefined
}
watch(
  [() => props.autoRefresh?.intervalMs, () => props.autoRefresh?.when(data.value)],
  ([intervalMs, active]) => {
    stopAutoRefresh()
    if (!active || !intervalMs || intervalMs <= 0) return
    refreshTimer = setInterval(() => {
      if (document.visibilityState !== 'hidden') void fetchData({ background: true })
    }, intervalMs)
  },
  { immediate: true },
)
onUnmounted(stopAutoRefresh)

watch(
  () => props.clearSearchToken,
  () => setSearch(''),
)

watch(search, (value) => props.onSearchChange?.(value), { immediate: true })
</script>

<style scoped>
.table-subtle :deep(thead),
.table-subtle :deep(thead th) {
  background: hsl(var(--muted) / 0.4);
}
.table-subtle :deep(thead th.table-sticky-actions) {
  background: hsl(var(--muted));
}
.table-subtle :deep(.table-sticky-actions) {
  box-shadow: -1px 0 0 hsl(var(--border) / 0.65);
}
.table-subtle :deep(tbody td:last-child) {
  background: hsl(var(--background));
}
.table-subtle :deep(tbody tr:hover),
.table-subtle :deep(tbody tr:hover td:last-child) {
  background: hsl(var(--accent));
}
.table-subtle :deep(tbody tr) {
  border-color: hsl(var(--border) / 0.65);
}
.table-subtle :deep(tbody td) {
  font-variant-numeric: tabular-nums;
}
</style>
