<script setup lang="ts">
import { computed, h, reactive, watch } from 'vue'
import { BadgeCheck, Eye, FileDown, Pencil, Printer, Trash2, Undo2 } from 'lucide-vue-next'
import DataTable from '@/components/tabela/DataTable.vue'
import { useTablePeriod } from '@/composables/useTablePeriod'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import ListingRowActions, { type ListingAction } from '@/components/tabela/ListingRowActions.vue'
import { standardColumns } from '@/components/tabela/standardColumns'
import EntityLink from '@/components/navigation/EntityLink.vue'
import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useVendasStore } from '@/stores/vendas/useVenda'
import { useUiStore } from '@/stores/ui/uiStore'
import { canPerform } from '@/hooks/authorize'
import { useConfirm } from '@/composables/useConfirm'
import { useToast } from 'vue-toastification'
import { VendaRepository } from '@/repositories/venda-repository'
import { formatPrivateCurrency } from '@/utils/monetaryVisibility'
import {
  deletarVenda,
  estornarVenda,
  gerarCupomVenda,
  openModalFaturarVenda,
} from '@/pages/vendas/ActionsVendas'
const store = useVendasStore(),
  ui = useUiStore(),
  toast = useToast()
const filters = reactive({ status: 'PENDENTE', inicio: '', fim: '', update: store.filters.update })
const period = useTablePeriod(filters)
const status = computed({
  get: () => filters.status || 'TODAS',
  set: (value: string) => {
    filters.status = value === 'TODAS' ? '' : value
  },
})
watch(
  () => store.filters.update,
  (value) => {
    filters.update = value
  },
)
function clearFilters() {
  filters.status = ''
  period.value = null
  filters.inicio = ''
  filters.fim = ''
}
async function printCupom(id: number) {
  if (
    !(await useConfirm().confirm({
      title: 'Imprimir cupom?',
      message: 'O comprovante de venda será enviado para a impressora.',
      confirmText: 'Sim, imprimir!',
      cancelText: 'Cancelar',
      colorButton: 'primary',
    }))
  )
    return
  try {
    await VendaRepository.printCupom(id)
    toast.success('Cupom enviado para a impressora!')
  } catch {
    toast.error('Não foi possível imprimir o cupom.')
  }
}
function actions(row: any): ListingAction[] {
  const items: ListingAction[] = [
    { label: 'Detalhes da venda', icon: Eye, run: () => store.openDetalhes(row.id) },
  ]
  const paid = row.faturado || ['FATURADO', 'FINALIZADO'].includes(row.status)
  if (!paid && row.status !== 'CANCELADO') {
    if (canPerform(ui.usuarioLogged, 'vendas:editar'))
      items.push({ label: 'Editar venda', icon: Pencil, run: () => store.openUpdate(row.id) })
    if (canPerform(ui.usuarioLogged, 'vendas:faturar'))
      items.push({
        label: 'Faturar venda',
        icon: BadgeCheck,
        run: () => openModalFaturarVenda(row.id),
      })
  }
  if (paid && canPerform(ui.usuarioLogged, 'vendas:estornar'))
    items.push({ label: 'Estornar faturamento', icon: Undo2, run: () => estornarVenda(row.id) })
  if (canPerform(ui.usuarioLogged, 'vendas:imprimir'))
    items.push(
      { label: 'Baixar comprovante', icon: FileDown, run: () => gerarCupomVenda(row.id) },
      { label: 'Imprimir cupom', icon: Printer, run: () => printCupom(row.id) },
    )
  if (canPerform(ui.usuarioLogged, 'vendas:excluir'))
    items.push({
      label: 'Excluir venda',
      icon: Trash2,
      destructive: true,
      run: () => deletarVenda(row.id),
    })
  return items
}
const labels: Record<string, string> = {
  PENDENTE: 'Pendente',
  FATURADO: 'Faturada',
  FINALIZADO: 'Finalizada',
  CANCELADO: 'Cancelada',
}
const columns = standardColumns<any>([
  {
    accessorKey: 'Uid',
    header: 'Venda',
    cell: ({ row }) =>
      h('p', { class: 'font-medium text-primary' }, row.original.Uid || `#${row.original.id}`),
  },
  {
    id: 'cliente',
    header: 'Cliente',
    enableSorting: false,
    cell: ({ row }) =>
      h(EntityLink, {
        kind: 'cliente',
        recordId: row.original.clienteId ?? row.original.cliente?.id,
        label: row.original.cliente?.nome || 'Cliente não informado',
      }),
  },
  {
    accessorKey: 'valor',
    header: 'Valor',
    meta: { align: 'right' },
    cell: ({ row }) =>
      h(
        'p',
        { class: 'text-right font-medium tabular-nums' },
        formatPrivateCurrency(Number(row.original.valor || 0)),
      ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) =>
      h(BadgeCell, {
        label: labels[row.original.status] || row.original.status,
        color:
          row.original.status === 'CANCELADO'
            ? 'red'
            : ['FATURADO', 'FINALIZADO'].includes(row.original.status)
              ? 'green'
              : 'orange',
        size: 'sm',
        capitalize: false,
      }),
  },
  {
    accessorKey: 'data',
    header: 'Data da venda',
    cell: ({ row }) =>
      row.original.data ? new Date(row.original.data).toLocaleDateString('pt-BR') : '—',
  },
  {
    id: 'acoes',
    header: 'Ações',
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) =>
      h(ListingRowActions, {
        label: `Ações da venda ${row.original.Uid || row.original.id}`,
        items: actions(row.original),
      }),
  },
])
</script>
<template>
  <DataTable
    :columns="columns"
    api="/vendas"
    :filters="filters"
    :filter-reset="clearFilters"
    state-key="arena:vendas"
    record-label="vendas"
    search-placeholder="Buscar venda, cliente ou observação…"
    empty-title="Nenhuma venda encontrada"
    empty-description="Ajuste o período ou o status para consultar as vendas."
    ><template #filters
      ><div class="w-full min-w-0 sm:w-72 sm:shrink-0">
        <Calendarpicker v-model="period" :range="true" aria-label="Período das vendas" />
      </div>
      <Select v-model="status"
        ><SelectTrigger class="w-full sm:w-44 sm:shrink-0" aria-label="Filtrar status das vendas"
          ><SelectValue /></SelectTrigger
        ><SelectContent
          ><SelectItem value="TODAS">Todas as vendas</SelectItem
          ><SelectItem v-for="(label, key) in labels" :key="key" :value="key">{{
            label
          }}</SelectItem></SelectContent
        ></Select
      ></template
    ></DataTable
  >
</template>
