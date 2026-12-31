import { h } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import DataTableColumnHeader from '@/components/tabela/DataTableColumnHeader.vue'

/** Mantém o rótulo no menu de colunas e usa o cabeçalho comum das listagens. */
export function standardColumns<T>(columns: ColumnDef<T>[]): ColumnDef<T>[] {
  return columns.map((column): ColumnDef<T> => {
    if (typeof column.header !== 'string') return column
    const title = column.header
    return {
      ...column,
      id:
        column.id ||
        ('accessorKey' in column ? String(column.accessorKey).replace(/\./g, '_') : title),
      meta: { ...column.meta, label: title },
      header: ({ column: tableColumn }) =>
        h(DataTableColumnHeader, {
          column: tableColumn,
          title,
          class:
            (column.meta as { align?: string } | undefined)?.align === 'right'
              ? 'w-full justify-end'
              : undefined,
        }),
    }
  })
}
