import EntityLink from '@/components/navigation/EntityLink.vue'
import { AppTooltip } from '@/components/ui/tooltip'
import DataTableColumnHeader from '@/components/tabela/DataTableColumnHeader.vue'
import { render } from '@/lib/utils'
import type { CategoriaFinanceiro, LancamentoFinanceiro, ParcelaFinanceiro } from '@/types/schemas'
import type { ColumnDef } from '@tanstack/vue-table'
import { ArrowUpRightSquare, Calendar, EyeOff, Tag } from 'lucide-vue-next'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import Actions from './Actions.vue'
import { formatCurrencyBR } from '@/utils/formatters'
import { formatFinancialDate } from '@/utils/financialDate'
import { RouterLink } from 'vue-router'
import { Checkbox } from '@/components/ui/checkbox'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { getDatasTabelaLancamento } from './dateColumns'
import { getResumoValorLancamento } from './valorExibido'
import ParcelaBadge from '../parcelas/ParcelaBadge.vue'
import { getLancamentoStatusBadge } from './statusBadge'
import ClienteNome from '../components/ClienteNome.vue'
import CartaoVinculadoIndicador from '../components/CartaoVinculadoIndicador.vue'
import { getModalidadeLancamento } from './modalidade'
const store = useLancamentosStore()
export const columnsLancamentos: ColumnDef<
  LancamentoFinanceiro & { parcelas: Array<ParcelaFinanceiro>; categoria: CategoriaFinanceiro }
>[] = [
  {
    id: 'select',
    enableSorting: false,
    enableHiding: false,
    header: ({ table }) => {
      const rows = table.getRowModel().rows
      // Ler selectedIds.length é essencial: garante que o header re-renderize a cada
      // mudança de seleção. O filter abaixo não acessa selectedIds quando `rows` está
      // vazio no render, então sem esta leitura o header nunca reflete o "selecionar todas".
      const totalSelecionados = store.selectedIds.length
      const naPagina = rows.filter((r) => store.selectedIds.includes(r.original.id!)).length
      const modelValue =
        rows.length > 0 && naPagina === rows.length
          ? true
          : naPagina > 0 || (rows.length === 0 && totalSelecionados > 0)
            ? 'indeterminate'
            : false
      return render(Checkbox, {
        modelValue,
        // Lê as linhas e o estado NO MOMENTO DO CLIQUE (não no render): o header não
        // re-renderiza quando os dados chegam, então um `rows` capturado no render fica
        // vazio/estale e a seleção não funcionaria.
        'onUpdate:modelValue': () => {
          const atuais = table.getRowModel().rows
          const todasSelecionadas =
            atuais.length > 0 && atuais.every((r) => store.selectedIds.includes(r.original.id!))
          const marcar = !todasSelecionadas
          atuais.forEach((r) => {
            r.toggleSelected(marcar)
            if (marcar) store.addSelectedId(r.original.id!)
            else store.removeSelectedId(r.original.id!)
          })
        },
        ariaLabel: 'Selecionar todos',
      })
    },
    cell: ({ row }) =>
      render(Checkbox, {
        modelValue: store.selectedIds.includes(row.original.id!),
        'onUpdate:modelValue': (value: boolean | string) => {
          row.toggleSelected(!!value)
          if (value) store.addSelectedId(row.original.id!)
          else store.removeSelectedId(row.original.id!)
        },
        ariaLabel: 'Select row',
      }),
  },
  {
    accessorKey: 'descricao',
    header: ({ column }) => render(DataTableColumnHeader, { column, title: 'Descrição' }),
    cell: ({ row }) =>
      render('div', { class: 'flex min-w-0 flex-col pl-3' }, [
        render(
          RouterLink,
          {
            to: `/financeiro/detalhes?id=${row.original.id}`,
            class: 'min-w-0 pr-2 flex items-center gap-2 cursor-pointer transition-colors',
          },
          () => [
            row.original.notificarVencimento
              ? render(AppTooltip, { text: 'Lembrete de vencimento ativado para este lançamento.' }, () =>
                  render('span', {
                    tabindex: 0, role: 'img', 'aria-label': 'Lembrete de vencimento ativado',
                    class: 'inline-flex shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  }, [render('i', { class: 'fa-solid fa-bell text-yellow-600', 'aria-hidden': 'true' })]),
                )
              : null,

            row.original.ignorado || row.original.parcelas.some((parcela) => parcela.ignorado)
              ? render(BadgeCell, {
                  label: 'Ignorado',
                  color: 'gray',
                  icon: EyeOff,
                  capitalize: false,
                  size: 'sm',
                })
              : null,

            render(
              'div',
              {
                class: 'truncate max-w-[420px] font-medium text-left',
              },
              row.original.vendaId
                ? `🏷️ ${row.getValue('descricao')}`
                : `${row.getValue('descricao') as string}`,
            ),

            render(CartaoVinculadoIndicador, { parcelas: row.original.parcelas }),
            render(
              'div',
              {
                class:
                  'shrink-0 text-gray-600 dark:text-gray-300 border border-border rounded flex items-center transition-colors',
              },
              [
                render(ArrowUpRightSquare, {
                  class: 'w-4 h-4',
                }),
              ],
            ),

            row.original.origemSistema === 'ASSINATURA_PAGAR' && row.original.assinaturaPagar
              ? render(
                  'div',
                  {
                    class: 'mt-1 flex flex-wrap items-center gap-2',
                  },
                  [
                    render(BadgeCell, {
                      label: 'Assinatura',
                      color: 'violet',
                      icon: Tag,
                      capitalize: false,
                      size: 'sm',
                    }),
                  ],
                )
              : null,
          ],
        ),
        render(ClienteNome, { cliente: row.original.cliente }),
      ]),
  },
  {
    accessorKey: 'categoriaId',
    enableColumnFilter: false,
    header: ({ column }) => render(DataTableColumnHeader, { column, title: 'Categoria' }),
    cell: ({ row }) => {
      return render(EntityLink, {
        kind: 'categoria',
        recordId: row.original.categoriaId,
        label: row.original.categoria?.nome,
      })
    },
  },
  {
    accessorKey: 'tipo',
    header: ({ column }) => render(DataTableColumnHeader, { column, title: 'Tipo/Pagamento' }),
    cell: ({ row }) => {
      return render(ParcelaBadge, {
        kind: 'tipo',
        modalidade: getModalidadeLancamento(row.original),
        tipo: row.original.tipo,
        status: row.original.status,
      })
    },
  },
  {
    accessorKey: 'status',
    header: ({ column }) => render(DataTableColumnHeader, { column, title: 'Status' }),
    cell: ({ row }) => {
      return render(ParcelaBadge, {
        kind: 'status',
        tipo: row.original.tipo,
        ...getLancamentoStatusBadge(row.original),
      })
    },
  },
  {
    accessorKey: 'valorTotal',
    header: ({ column }) =>
      render(DataTableColumnHeader, {
        column,
        title: store.exibirValorParcelasAtuais ? 'Pendente/Total' : 'Valor',
      }),
    cell: ({ row }) => {
      const { temParcelasEmAberto, valorPendente, valorTotal } = getResumoValorLancamento(
        row.original.parcelas,
      )
      const label =
        store.exibirValorParcelasAtuais && temParcelasEmAberto
          ? `${formatCurrencyBR(valorPendente)}/${formatCurrencyBR(valorTotal)}`
          : formatCurrencyBR(valorTotal)

      if (store.exibirValorParcelasAtuais && temParcelasEmAberto) {
        return render('span', { class: 'inline-flex items-center gap-1 font-medium' }, [
          render(
            'span',
            { class: 'text-yellow-700 dark:text-yellow-300' },
            formatCurrencyBR(valorPendente),
          ),
          render('span', { class: 'text-muted-foreground' }, '/'),
          render(
            'span',
            {
              class:
                row.original.tipo === 'RECEITA'
                  ? 'text-green-800 dark:text-green-300'
                  : 'text-red-800 dark:text-red-300',
            },
            formatCurrencyBR(valorTotal),
          ),
        ])
      }

      return render(BadgeCell, {
        label,
        color: row.original.tipo === 'RECEITA' ? 'green' : 'red',
        capitalize: false,
      })
    },
  },
  {
    id: 'vencimento',
    header: ({ column }) => render(DataTableColumnHeader, { column, title: 'Vencimento' }),
    cell: ({ row }) => {
      const { vencimento } = getDatasTabelaLancamento(row.original.parcelas)
      return render(BadgeCell, {
        label: vencimento ? formatFinancialDate(vencimento) : '—',
        color: 'gray',
        icon: Calendar,
        capitalize: false,
      })
    },
  },
  {
    id: 'quitacao',
    header: ({ column }) => render(DataTableColumnHeader, { column, title: 'Quitação' }),
    cell: ({ row }) => {
      const { quitacao } = getDatasTabelaLancamento(row.original.parcelas)
      return render(BadgeCell, {
        label: quitacao ? formatFinancialDate(quitacao) : '—',
        color: 'green',
        icon: Calendar,
        capitalize: false,
      })
    },
  },
  {
    accessorKey: 'acoes',
    enableSorting: false,
    enableColumnFilter: false,
    enableHiding: false,
    header: () => render('div', { class: 'text-right' }, 'Ações'),
    cell: ({ row }) => {
      return render('div', { class: 'text-right' }, [
        render(Actions, { data: { ...row.original } }),
      ])
    },
  },
]
