import { formatPrivateCurrency as formatCurrencyBR } from '@/utils/monetaryVisibility'
import EntityLink from '@/components/navigation/EntityLink.vue'
import DataTableColumnHeader from '@/components/tabela/DataTableColumnHeader.vue'
import { render } from '@/lib/utils'
import type { ContasFinanceiro } from '@/types/schemas'
import type { ColumnDef } from '@tanstack/vue-table'
import { Wallet } from 'lucide-vue-next'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import Actions from './Actions.vue'

import { resolveFileUrl } from '@/utils/fileUrl'
import { formatFinancialMonth } from '@/utils/financialDate'
import { useContasFinanceirasStore } from '@/stores/lancamentos/useContasFinanceiras'

export const columnsContasFinanceiras: ColumnDef<ContasFinanceiro>[] = [
  {
    accessorKey: 'nome',
    header: ({ column }) =>
      render(DataTableColumnHeader, { column, title: 'Conta' }),
    cell: ({ row }) =>
      render('div', { class: 'flex items-center gap-2 min-w-[220px]' }, [
        render(
          'div',
          {
            class: 'flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-md border',
            style: {
              backgroundColor: `${row.original.corDestaque || '#2563EB'}14`,
              borderColor: row.original.corDestaque || undefined,
            },
          },
          row.original.icone
            ? render('img', {
                src: resolveFileUrl(row.original.icone, { fallback: '/imgs/logo.png' }),
                alt: 'Ícone da conta',
                class: 'h-full w-full object-cover',
              })
            : render(Wallet, {
                class: 'h-4 w-4',
                style: { color: row.original.corDestaque || '#2563EB' },
              }),
        ),
        render('div', { class: 'flex min-w-0 flex-col gap-0.5' }, [
          render(EntityLink, { kind: 'conta', recordId: row.original.id, label: row.original.nome, class: 'font-medium leading-4' }),
          render('div', { class: 'flex items-center gap-2 text-xs leading-4 text-muted-foreground' }, [
            render('span', {}, row.original.Uid || `#${row.original.id}`),
            ...(row.original.ignorarNosCalculos
              ? [render('span', {}, '· Fora dos cálculos gerais')]
              : []),
          ]),
        ]),
      ]),
  },
  {
    accessorKey: 'saldoInicial',
    header: ({ column }) =>
      render(DataTableColumnHeader, { column, title: 'Saldo inicial' }),
    cell: ({ row }) =>
      render(BadgeCell, {
        label: formatCurrencyBR(Number(row.original.saldoInicial || 0)),
        color: 'gray',
        capitalize: false,
      }),
  },
  {
    accessorKey: 'saldoAtual',
    header: ({ column }) =>
      render(DataTableColumnHeader, { column, title: 'Saldo atual' }),
    cell: ({ row }) =>
      render(BadgeCell, {
        label: formatCurrencyBR(Number(row.original.saldoAtual || 0)),
        color: Number(row.original.saldoAtual || 0) >= 0 ? 'green' : 'red',
        capitalize: false,
      }),
  },
  {
    accessorKey: 'saldoPrevisto',
    header: ({ column }) =>
      render(DataTableColumnHeader, { column, title: 'Saldo previsto' }),
    cell: ({ row }) => {
      const conta = row.original
      if (conta.saldoPrevisto == null || conta.previsaoMes !== useContasFinanceirasStore().filters.previsaoMes) {
        return render('span', { class: 'text-muted-foreground' }, '—')
      }
      return render('div', {
        title: `${formatFinancialMonth(conta.previsaoMes)} · Saldo atual + ${formatCurrencyBR(Number(conta.entradasPendentesMes ?? 0))} a receber − ${formatCurrencyBR(Number(conta.saidasPendentesMes ?? 0))} a pagar`,
      }, [render(BadgeCell, {
        label: formatCurrencyBR(Number(conta.saldoPrevisto)),
        color: Number(conta.saldoPrevisto) >= 0 ? 'blue' : 'red',
        capitalize: false,
      })])
    },
  },
  {
    accessorKey: 'acoes',
    enableSorting: false,
    enableColumnFilter: false,
    enableHiding: false,
    header: () => render('div', { class: 'text-right' }, 'Ações'),
    cell: ({ row }) => render('div', { class: 'text-right' }, [render(Actions, { data: { ...row.original } })]),
  },
]
