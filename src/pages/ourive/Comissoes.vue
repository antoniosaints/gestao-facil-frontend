<script setup lang="ts">
import { formatPrivateCurrency } from '@/utils/monetaryVisibility'
import { h, ref } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { HandCoins, CheckCheck, Clock3, RefreshCw } from 'lucide-vue-next'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/tabela/DataTable.vue'
import { Button } from '@/components/ui/button'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import MonetaryVisibilityToggle from '@/components/financeiro/MonetaryVisibilityToggle.vue'
import { AppTooltip } from '@/components/ui/tooltip'
import { ouriveColumns } from './listingPresentation'
import { OuriveRepository } from '@/repositories/ourive-repository'
import { useUiStore } from '@/stores/ui/uiStore'

const toast = useToast()
const ui = useUiStore()
const update = ref(0)
const settling = ref<number | null>(null)
const tableFilters = { update: 0 }
const money = (value: unknown) => formatPrivateCurrency(Number(value || 0))
async function settle(commission: any) {
  if (settling.value != null || !ui.hasOuriveCapability('FINANCEIRO')) return
  settling.value = commission.id
  try { await OuriveRepository.quitarComissao(commission.id); update.value++; toast.success('Comissão quitada e lançamento financeiro efetivado.') }
  catch (error: any) { toast.error(error?.response?.data?.error?.message || 'Não foi possível quitar a comissão.') }
  finally { settling.value = null }
}
const columns: ColumnDef<any>[] = ouriveColumns([
  { id: 'usuario', header: 'Profissional', cell: ({ row }) => h('div', [h('p', { class: 'font-medium' }, row.original.usuario?.nome || 'Ourive'), h('p', { class: 'text-xs text-muted-foreground' }, `Etapa #${row.original.etapaId}`)]) },
  { accessorKey: 'tipo', header: 'Regra', cell: ({ row }) => row.original.tipo === 'PERCENTUAL' ? `${row.original.referencia}%` : money(row.original.referencia) },
  { accessorKey: 'valorConsolidado', header: 'Valor', meta: { align: 'right' }, cell: ({ row }) => h('div', { class: 'text-right font-medium tabular-nums' }, row.original.valorConsolidado != null ? money(row.original.valorConsolidado) : 'Aguardando revisão') },
  { id: 'status', header: 'Status', cell: ({ row }) => h(BadgeCell, { label: row.original.quitadaEm ? 'Quitada' : row.original.valorConsolidado != null ? 'Pendente' : 'Em apuração', color: row.original.quitadaEm ? 'green' : 'orange', icon: row.original.quitadaEm ? CheckCheck : Clock3, capitalize: false, size: 'sm' }) },
  { id: 'acoes', header: 'Ações', enableHiding: false, enableSorting: false, cell: ({ row }) => ui.hasOuriveCapability('FINANCEIRO') && row.original.lancamentoFinanceiroId && !row.original.quitadaEm ? h(Button, { size: 'sm', variant: 'outline', disabled: settling.value != null, onClick: () => settle(row.original) }, () => 'Quitar') : h('span', { class: 'text-xs text-muted-foreground' }, '—') },
])
</script>

<template>
  <section class="operations-workspace space-y-5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div><h2 class="flex items-center gap-2 text-2xl font-bold"><HandCoins class="size-6 text-primary" aria-hidden="true" />Comissões</h2><p class="text-sm text-muted-foreground">Acompanhe valores consolidados e a quitação financeira por etapa.</p></div>
      <div class="flex items-center gap-2"><MonetaryVisibilityToggle /><AppTooltip text="Atualizar comissões"><Button variant="outline" size="icon" aria-label="Atualizar comissões" @click="update++"><RefreshCw class="size-4" aria-hidden="true" /></Button></AppTooltip></div>
    </div>
    <DataTable :key="update" :columns="columns" api="/v1/ourive/comissoes" :filters="tableFilters" record-label="comissões" search-placeholder="Buscar profissional ou etapa…" empty-title="Nenhuma comissão encontrada" empty-description="As comissões das ordens aparecerão aqui após a apuração." />
  </section>
</template>
