import { formatPrivateCurrency as formatCurrencyBR } from '@/utils/monetaryVisibility'
import EntityLink from '@/components/navigation/EntityLink.vue'
import DataTableColumnHeader from '@/components/tabela/DataTableColumnHeader.vue'
import { Checkbox } from '@/components/ui/checkbox'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import { render } from '@/lib/utils'
import { useProdutoStore } from '@/stores/produtos/useProduto'
import type { ProdutoBase, ProdutoVariante } from '@/types/schemas'

import type { ColumnDef } from '@tanstack/vue-table'
import { Boxes, Package, ScanQrCode } from 'lucide-vue-next'
import { RouterLink } from 'vue-router'
import Actions from './Actions.vue'
import ActionsVariante from './ActionsVariante.vue'
import ThumbCell from './ThumbCell.vue'

const store = useProdutoStore()
const formatStock = (value: unknown) =>
  new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 3,
  }).format(Number(value || 0))

type ProdutoVarianteRow = ProdutoVariante & {
  produtoBaseNome?: string
  produtoBaseUid?: string | null
}

// Checkbox no cabeçalho: seleciona/desseleciona todas as linhas da página atual,
// sincronizando com `store.selectedIds` (mesma seleção usada pela barra de ações em massa).
function selectAllHeader({ table }: { table: any }) {
  // As linhas são relidas dentro do clique em vez de virem da closure do render: o cabeçalho é
  // montado antes de os dados chegarem, e `table.getRowModel()` não é uma fonte reativa.
  const idsDaPagina = (): number[] =>
    table
      .getRowModel()
      .rows.map((row: any) => row.original.id)
      .filter((id: unknown): id is number => typeof id === 'number')

  const ids = idsDaPagina()
  const allSelected = ids.length > 0 && ids.every((id: number) => store.selectedIds.includes(id))
  const someSelected = ids.some((id: number) => store.selectedIds.includes(id))
  return render(Checkbox, {
    modelValue: allSelected ? true : someSelected ? 'indeterminate' : false,
    'onUpdate:modelValue': (value: boolean | string) => {
      table.getRowModel().rows.forEach((row: any) => row.toggleSelected(!!value))
      const idsAtuais = idsDaPagina()
      if (value) idsAtuais.forEach((id: number) => store.addSelectedId(id))
      else idsAtuais.forEach((id: number) => store.removeSelectedId(id))
    },
    ariaLabel: 'Selecionar todos',
  })
}

export const columnsProdutos: ColumnDef<ProdutoBase>[] = [
  {
    id: 'select',
    header: selectAllHeader,
    cell: ({ row }) =>
      render(Checkbox, {
        modelValue: store.selectedIds.includes(row.original.id!),
        'onUpdate:modelValue': (value: boolean | string) => {
          row.toggleSelected(!!value)
          if (value) store.addSelectedId(row.original.id!)
          else store.removeSelectedId(row.original.id!)
        },
        ariaLabel: 'Selecionar linha',
      }),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'imagem',
    id: 'foto',
    header: () => render('div', {}, 'Foto'),
    cell: ({ row }) =>
      render(ThumbCell, { image: row.original.imagem ?? null, alt: row.original.nome }),
    enableSorting: false,
  },
  {
    accessorKey: 'Uid',
    header: ({ column }) =>
      render(DataTableColumnHeader, { column, title: 'ID' }),
    cell: ({ row }) =>
      render(RouterLink, { to: `/produtos/detalhes?id=${row.original.id}` }, () =>
        render(BadgeCell, {
          label: row.getValue('Uid') as string,
          color: 'gray',
          icon: Package,
          capitalize: false,
        }),
      ),
  },
  {
    accessorKey: 'nome',
    header: ({ column }) =>
      render(DataTableColumnHeader, { column, title: 'Produto base' }),
  },
  {
    accessorKey: 'categoria',
    header: () => render('div', {}, 'Categoria'),
    cell: ({ row }) =>
      render(EntityLink, {
        kind: 'categoriaProduto',
        recordId: row.original.categoriaId,
        label: row.original.categoria || 'Sem categoria',
      }),
    enableSorting: false,
  },
  {
    accessorKey: 'totalVariantes',
    header: () => render('div', {}, 'Variantes'),
    cell: ({ row }) =>
      render(BadgeCell, {
        label: `${row.original.totalVariantes || 0}`,
        color: 'gray',
        icon: Boxes,
        capitalize: false,
      }),
    enableSorting: false,
  },
  {
    accessorKey: 'estoqueTotal',
    header: () => render('div', {}, 'Estoque total'),
    cell: ({ row }) =>
      render(BadgeCell, {
        label: `${formatStock(row.original.estoqueTotal)} ${row.original.unidade || 'un'}`,
        color: 'gray',
      }),
    enableSorting: false,
  },
  {
    accessorKey: 'preco',
    header: () => render('div', {}, 'Preço padrão'),
    cell: ({ row }) =>
      render(BadgeCell, {
        label: formatCurrencyBR(Number(row.original.preco || 0)),
        color: 'green',
      }),
    enableSorting: false,
  },
  {
    accessorKey: 'codigo',
    header: () => render('div', {}, 'Código padrão'),
    cell: ({ row }) =>
      render(BadgeCell, {
        label: `${row.original.codigo || '-'}`,
        color: 'blue',
        icon: ScanQrCode,
        capitalize: false,
      }),
    enableSorting: false,
  },
  {
    accessorKey: 'acoes',
    enableSorting: false,
    enableColumnFilter: false,
    enableHiding: false,
    header: () => render('div', { class: 'text-right' }, 'Ações'),
    cell: ({ row, table }) =>
      render('div', { class: 'text-right' }, [render(Actions, { data: { ...row.original }, table })]),
  },
]

export const columnsVariantes: ColumnDef<ProdutoVarianteRow>[] = [
  {
    id: 'select',
    header: selectAllHeader,
    cell: ({ row }) =>
      render(Checkbox, {
        modelValue: store.selectedIds.includes(row.original.id!),
        'onUpdate:modelValue': (value: boolean | string) => {
          row.toggleSelected(!!value)
          if (value) store.addSelectedId(row.original.id!)
          else store.removeSelectedId(row.original.id!)
        },
        ariaLabel: 'Selecionar linha',
      }),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'imagem',
    id: 'foto',
    header: () => render('div', {}, 'Foto'),
    cell: ({ row }) =>
      render(ThumbCell, { image: row.original.imagem ?? null, alt: row.original.nomeVariante || row.original.nome }),
    enableSorting: false,
  },
  {
    accessorKey: 'Uid',
    header: ({ column }) =>
      render(DataTableColumnHeader, { column, title: 'ID' }),
    cell: ({ row }) =>
      // render(BadgeCell, {
      //   label: row.getValue('Uid') as string,
      //   color: 'gray',
      //   icon: Package,
      //   capitalize: false,
      // }),
       render(RouterLink, { to: `/produtos/detalhes?id=${row.original.produtoBaseId}&varianteId=${row.original.id}` }, () =>
        render(BadgeCell, {
          label: row.getValue('Uid') as string,
          color: 'gray',
          icon: Package,
          capitalize: false,
        }),
      ),
  },
  {
    accessorKey: 'produtoBaseNome',
    header: ({ column }) =>
      render(DataTableColumnHeader, { column, title: 'Produto' }),
    cell: ({ row }) =>
      render(RouterLink, { to: `/produtos/detalhes?id=${row.original.produtoBaseId}&varianteId=${row.original.id}` }, () => {
        const base = row.original.produtoBaseNome || row.original.nome
        const variante = row.original.nomeVariante || ''
        return base + ' ' + variante;
      }),
  },
  {
    accessorKey: 'categoria',
    header: () => render('div', {}, 'Categoria'),
    cell: ({ row }) =>
      render(EntityLink, {
        kind: 'categoriaProduto',
        recordId: row.original.categoriaId,
        label: row.original.categoria || 'Sem categoria',
      }),
    enableSorting: false,
  },
  {
    accessorKey: 'estoque',
    header: ({ column }) =>
      render(DataTableColumnHeader, { column, title: 'Estoque' }),
    cell: ({ row }) =>
      render(BadgeCell, {
        label: `${formatStock(row.original.estoque)} ${row.original.unidade || 'un'}`,
        color: 'gray',
        capitalize: false,
      }),
  },
  {
    accessorKey: 'preco',
    header: ({ column }) =>
      render(DataTableColumnHeader, { column, title: 'Preço' }),
    cell: ({ row }) =>
      render(BadgeCell, {
        label: formatCurrencyBR(Number(row.original.preco || 0)),
        color: 'green',
      }),
  },
  {
    accessorKey: 'codigo',
    header: () => render('div', {}, 'Código'),
    cell: ({ row }) =>
      render(BadgeCell, {
        label: `${row.original.codigo || '-'}`,
        color: 'blue',
        icon: ScanQrCode,
        capitalize: false,
      }),
    enableSorting: false,
  },
  {
    accessorKey: 'acoes',
    enableSorting: false,
    enableColumnFilter: false,
    enableHiding: false,
    header: () => render('div', { class: 'text-right' }, 'Ações'),
    cell: ({ row, table }) =>
      render('div', { class: 'text-right' }, [render(ActionsVariante, { data: { ...row.original }, table })]),
  },
]
