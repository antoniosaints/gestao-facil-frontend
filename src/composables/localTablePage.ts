import type { ColumnDef, SortingState } from '@tanstack/vue-table'
import { includesSearchText } from '@/utils/searchText'

const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' })
export function localTablePage<T>(
  rows: T[],
  columns: ColumnDef<T>[],
  options: {
    search: string
    sorting: SortingState
    pageIndex: number
    pageSize: number
    searchText?: (row: T) => string
  },
) {
  const searchText = options.searchText || ((row: T) => JSON.stringify(row))
  const filtered = options.search.trim()
    ? rows.filter((row) => includesSearchText(searchText(row), options.search))
    : [...rows]
  const sort = options.sorting[0]
  const column =
    sort &&
    columns.find(
      (column) =>
        (column.id ||
          ('accessorKey' in column
            ? String(column.accessorKey).replace(/\./g, '_')
            : column.header)) === sort.id,
    )
  if (column && column.enableSorting !== false) {
    const accessor =
      'accessorFn' in column
        ? column.accessorFn
        : 'accessorKey' in column
          ? (row: T) =>
              String(column.accessorKey)
                .split('.')
                .reduce<any>((value, key) => value?.[key], row)
          : undefined
    if (accessor)
      filtered.sort((left, right) => {
        let a = accessor(left, 0),
          b = accessor(right, 0)
        if (a == null) return b == null ? 0 : 1
        if (b == null) return -1
        if (a instanceof Date) a = a.getTime()
        if (b instanceof Date) b = b.getTime()
        const comparison =
          typeof a === 'number' && typeof b === 'number'
            ? a - b
            : collator.compare(String(a), String(b))
        return comparison * (sort.desc ? -1 : 1)
      })
  }
  const totalPages = Math.max(1, Math.ceil(filtered.length / options.pageSize))
  const pageIndex = Math.min(Math.max(0, options.pageIndex), totalPages - 1)
  return {
    data: filtered.slice(pageIndex * options.pageSize, (pageIndex + 1) * options.pageSize),
    total: filtered.length,
    totalPages,
    pageIndex,
  }
}
