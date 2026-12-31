import { formatPrivateCurrency as formatCurrencyBR } from '@/utils/monetaryVisibility'
import EntityLink from '@/components/navigation/EntityLink.vue'
import DataTableColumnHeader from '@/components/tabela/DataTableColumnHeader.vue'
import { Button } from '@/components/ui/button'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import { render } from '@/lib/utils'
import type { AssinaturaCicloListItem } from '@/repositories/assinatura-repository'
import { formatDateToPtBR } from '@/utils/formatters'
import type { ColumnDef } from '@tanstack/vue-table'
import {
  CalendarClock,
  CircleDollarSign,
  ExternalLink,
  ReceiptText,
  UserRound,
} from 'lucide-vue-next'
import { RouterLink } from 'vue-router'
import { getStatusCicloMeta } from '../shared'
import CobrancasActions from './CobrancasActions.vue'

export const columnsCobrancasAssinatura: ColumnDef<AssinaturaCicloListItem>[] = [
  {
    accessorKey: 'referencia',
    header: ({ column }) =>
      render(DataTableColumnHeader, { column, title: 'Referência' }),
    cell: ({ row }) =>
      render(BadgeCell, {
        label: row.original.referencia,
        color: 'gray',
        icon: CalendarClock,
        capitalize: false,
      }),
  },
  {
    accessorKey: 'status',
    header: ({ column }) =>
      render(DataTableColumnHeader, { column, title: 'Status' }),
    cell: ({ row }) => {
      const status = getStatusCicloMeta(row.original.status)
      const color =
        row.original.status === 'PAGO'
          ? 'green'
          : row.original.status === 'ATRASADO'
            ? 'red'
            : row.original.status === 'COBRADO'
              ? 'blue'
              : row.original.status === 'FALHA'
                ? 'orange'
                : row.original.status === 'CANCELADO'
                  ? 'gray'
                  : 'yellow'

      return render(BadgeCell, {
        label: status.label,
        color,
        icon: ReceiptText,
        capitalize: false,
      })
    },
  },
  {
    accessorKey: 'assinatura',
    header: () => render('div', {}, 'Contrato / cliente'),
    cell: ({ row }) =>
      render('div', {}, [
        render(EntityLink, { kind: 'assinatura', recordId: row.original.assinatura.id, label: row.original.assinatura.nomeContrato, class: 'font-medium' }),
        render('div', { class: 'text-xs text-muted-foreground' }, row.original.assinatura.cliente),
      ]),
    enableSorting: false,
  },
  {
    accessorKey: 'valorCobrado',
    header: ({ column }) =>
      render(DataTableColumnHeader, { column, title: 'Valor' }),
    cell: ({ row }) =>
      render('div', { class: 'space-y-0' }, [
        render('div', { class: 'font-medium text-md -m-1 pl-1 text-foreground' }, formatCurrencyBR(row.original.valorCobrado)),
        row.original.cobranca?.idCobranca
          ? render('div', { class: 'text-xs text-muted-foreground' }, `Cobrança: ${row.original.cobranca.idCobranca}`)
          : null,
      ]),
  },
  {
    accessorKey: 'cobranca',
    header: () => render('div', {}, 'Gateway / link'),
    cell: ({ row }) => {
      if (!row.original.cobranca) {
        return render('div', { class: 'text-sm text-muted-foreground' }, 'Sem cobrança vinculada')
      }

      return render('div', { class: 'space-y-0' }, [
        render('div', { class: 'text-sm font-medium text-foreground' }, `${row.original.cobranca.gateway} / ${row.original.tipoCobrancaUsado || '-'}`),
        row.original.cobranca.externalLink
          ? render(
              'a',
              {
                href: row.original.cobranca.externalLink,
                target: '_blank',
                rel: 'noreferrer',
                class: 'inline-flex items-center gap-1 text-xs text-primary underline underline-offset-2',
              },
              [render(ExternalLink, { class: 'h-3.5 w-3.5' }), 'Abrir cobrança'],
            )
          : null,
      ])
    },
    enableSorting: false,
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) =>
      render(DataTableColumnHeader, { column, title: 'Criada em' }),
    cell: ({ row }) => render('div', {}, formatDateToPtBR(row.original.createdAt, true)),
  },
  {
    id: 'acoes',
    enableSorting: false,
    enableColumnFilter: false,
    enableHiding: false,
    header: () => render('div', { class: 'text-right' }, 'Ações'),
    cell: ({ row }) =>
      render('div', { class: 'flex items-center justify-end gap-2' }, [
        render(
          RouterLink,
          { to: `/assinaturas/assinaturas/${row.original.assinatura.id}` },
          () => render(Button, { variant: 'outline', size: 'sm' }, () => {
            return [
              render(ReceiptText, { class: 'h-4 w-4' }),
              render('span', { class: 'ml-2' }, 'Detalhes'),
            ]
          }),
        ),
        render(CobrancasActions, { data: row.original }),
      ]),
  },
]
