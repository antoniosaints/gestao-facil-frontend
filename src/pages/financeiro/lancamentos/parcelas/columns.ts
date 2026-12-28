import { h } from 'vue'
import type { Column, ColumnDef } from '@tanstack/vue-table'
import { RouterLink } from 'vue-router'
import DataTableColumnHeader from '@/components/tabela/DataTableColumnHeader.vue'
import EntityLink from '@/components/navigation/EntityLink.vue'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import Actions from './Actions.vue'
import ParcelaBadge from './ParcelaBadge.vue'
import Selecao from './Selecao.vue'
import ClienteNome from '../components/ClienteNome.vue'
import CartaoVinculadoIndicador from '../components/CartaoVinculadoIndicador.vue'
import type { ModalidadeLancamento } from '../tabela/modalidade'
import { getParcelaStatusBadge } from '../tabela/statusBadge'
import { ArrowUpRightSquare, Calendar, EyeOff } from 'lucide-vue-next'
import { formatCurrencyBR } from '@/utils/formatters'
import { formatFinancialDate } from '@/utils/financialDate'

export interface ParcelaListing {
  id: number
  lancamentoId: number
  descricao: string
  descricaoParcela: string | null
  numero: number
  totalParcelas: number
  categoriaId: number
  categoria: { id: number; nome: string }
  tipo: 'RECEITA' | 'DESPESA'
  modalidade: ModalidadeLancamento
  status: 'PAGO' | 'PENDENTE' | 'ATRASADO'
  valor: number
  vencimento: string
  dataPagamento: string | null
  ignorado: boolean
  pago: boolean
  ignoradoParcela?: boolean
  contaFinanceira?: number | null
  contasFinanceiroId?: number | null
  clienteId?: number | null
  cliente?: { id: number; nome: string } | null
  cartaoVinculo?: { fatura: { referencia: string; paga: boolean; cartao?: { id?: number; nome: string; final: string | null } } } | null
  CobrancasFinanceiras?: { id: number; externalLink: string | null }[]
}

export const parcelaLabel = (row: ParcelaListing) =>
  row.numero === 0
    ? 'Entrada'
    : row.modalidade === 'AVISTA'
      ? 'À vista'
      : `Parcela ${row.numero}${row.totalParcelas >= row.numero ? `/${row.totalParcelas}` : ''}`
export const lancamentoLink = (row: ParcelaListing) => ({
  path: '/financeiro/detalhes',
  query: { id: row.lancamentoId },
})

const header =
  (title: string) =>
  ({ column }: { column: Column<ParcelaListing, unknown> }) =>
    h(DataTableColumnHeader, { column, title })
export const columnsParcelas: ColumnDef<ParcelaListing>[] = [
  {
    id: 'select',
    enableSorting: false,
    enableHiding: false,
    header: ({ table }) =>
      h(Selecao, { getRows: () => table.getRowModel().rows.map((row) => row.original) }),
    cell: ({ row }) => h(Selecao, { data: row.original }),
  },
  {
    accessorKey: 'descricao',
    header: header('Descrição'),
    cell: ({ row: { original: row } }) =>
      h('div', { class: 'flex min-w-0 flex-col pl-3' }, [
        h('div', { class: 'flex min-w-0 items-center gap-2 whitespace-nowrap' }, [
          row.ignorado
            ? h(BadgeCell, {
                label: 'Ignorada',
                color: 'gray',
                icon: EyeOff,
                size: 'sm',
                capitalize: false,
              })
            : null,
          h(
            RouterLink,
            {
              to: lancamentoLink(row),
              class: 'flex min-w-0 items-center gap-2 font-medium hover:text-primary',
              title: [row.descricao, parcelaLabel(row), row.descricaoParcela]
                .filter(Boolean)
                .join(' · '),
            },
            () => [
              h('span', { class: 'max-w-[420px] truncate' }, row.descricao),
              h(ArrowUpRightSquare, { class: 'h-4 w-4 shrink-0 text-muted-foreground' }),
            ],
          ),
          h(CartaoVinculadoIndicador, { parcelas: [row] }),
          h('span', { class: 'shrink-0 text-xs text-muted-foreground' }, parcelaLabel(row)),
        ]),
        h(ClienteNome, { cliente: row.cliente }),
      ]),
  },
  {
    accessorKey: 'categoriaId',
    header: header('Categoria'),
    cell: ({ row }) =>
      h(EntityLink, {
        kind: 'categoria',
        recordId: row.original.categoriaId,
        label: row.original.categoria.nome,
      }),
  },
  {
    accessorKey: 'tipo',
    header: header('Tipo/Pagamento'),
    cell: ({ row }) =>
      h(ParcelaBadge, {
        kind: 'tipo',
        tipo: row.original.tipo,
        status: row.original.status,
        modalidade: row.original.modalidade,
      }),
  },
  {
    accessorKey: 'status',
    enableSorting: false,
    header: 'Status',
    cell: ({ row }) =>
      h(ParcelaBadge, {
        kind: 'status',
        tipo: row.original.tipo,
        ...getParcelaStatusBadge(row.original),
      }),
  },
  {
    accessorKey: 'valor',
    header: header('Valor da parcela'),
    cell: ({ row }) =>
      h(
        'span',
        {
          class: `whitespace-nowrap font-semibold tabular-nums ${row.original.tipo === 'RECEITA' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`,
        },
        formatCurrencyBR(Number(row.original.valor)),
      ),
  },
  {
    accessorKey: 'vencimento',
    header: header('Vencimento'),
    cell: ({ row }) =>
      h('span', { class: 'whitespace-nowrap tabular-nums' }, [
        h(Calendar, { class: 'mr-1 inline h-4 w-4', 'aria-hidden': true }),
        formatFinancialDate(row.original.vencimento),
      ]),
  },
  {
    accessorKey: 'dataPagamento',
    header: header('Quitação'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'whitespace-nowrap tabular-nums' },
        row.original.dataPagamento ? formatFinancialDate(row.original.dataPagamento) : '—',
      ),
  },
  {
    id: 'actions',
    enableSorting: false,
    enableHiding: false,
    header: () => h('div', { class: 'text-right' }, 'Ações'),
    cell: ({ row }) => h('div', { class: 'text-right' }, [h(Actions, { data: row.original })]),
  },
]
