<template>
  <section class="operations-workspace space-y-5">
    <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
      <div>
        <h2 class="flex items-center gap-2 text-2xl font-bold text-foreground"><WalletCards class="size-6 text-primary" aria-hidden="true" />Financeiro da ourivesaria</h2>
        <p class="mt-1 text-sm text-muted-foreground">Acompanhe repasses aos ourives, pagamentos e pró-labore.</p>
      </div>
      <div class="flex shrink-0 items-center gap-2">
        <MonetaryVisibilityToggle />
        <AppTooltip text="Atualizar financeiro"><Button variant="outline" size="icon" :disabled="loading" aria-label="Atualizar financeiro" @click="refresh"><RefreshCw class="size-4" :class="{ 'motion-safe:animate-spin': loading }" aria-hidden="true" /></Button></AppTooltip>
      </div>
    </div>
    <div class="grid gap-3 sm:grid-cols-3">
      <CompactMetricCard label="Repasses pendentes" :value="summaryError ? '—' : money(totalPending)" description="Valores aguardando pagamento aos ourives." :loading="loading" />
      <CompactMetricCard label="Ourives com saldo" :value="summaryError ? '—' : String(goldsmithsWithBalance)" description="Profissionais com repasses pendentes." :loading="loading" />
      <CompactMetricCard label="Pró-labore pendente" :value="summaryError ? '—' : money(totalProLaborePending)" description="Retiradas que ainda aguardam pagamento." :loading="loading" />
    </div>
    <div v-if="summaryError" role="alert" class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><span>{{ summaryError }}</span><Button variant="outline" size="sm" @click="loadSummary">Tentar novamente</Button></div>

    <p v-if="!canPay && !canManageProLabore" class="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Seu perfil não possui acesso a repasses ou pró-labore.</p>
    <Tabs v-else v-model="tab" class="space-y-4">
      <TabsList aria-label="Visões do financeiro da ourivesaria" class="w-full justify-start rounded-md">
        <TabsTrigger v-if="canPay" value="repasses" class="gap-2"><HandCoins class="size-4" aria-hidden="true" />Repasses pendentes</TabsTrigger>
        <TabsTrigger v-if="canPay" value="historico" class="gap-2"><History class="size-4" aria-hidden="true" />Histórico de pagamentos</TabsTrigger>
        <TabsTrigger v-if="canManageProLabore" value="prolabore" class="gap-2"><WalletCards class="size-4" aria-hidden="true" />Pró-labore</TabsTrigger>
      </TabsList>
      <TabsContent v-if="canPay" value="repasses" class="space-y-3">
        <p class="text-sm text-muted-foreground">Selecione as ordens de um mesmo ourives para consolidar o pagamento.</p>
        <DataTable :key="tableUpdate" :columns="transferColumns" :sticky-last-column="false" api="/v1/ourive/repasses" :fixed-filter-keys="['status']" :filters="transferFilters" record-label="repasses" search-placeholder="Buscar ourives, ordem ou cliente…" empty-title="Nenhum repasse pendente" empty-description="Os repasses aguardando pagamento aparecerão aqui.">
          <template #toolbar>
            <div v-if="selectedItems.length" class="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3" aria-label="Repasses selecionados">
              <div><p class="text-sm font-medium">{{ selectedItems.length }} repasse(s) selecionado(s) <span class="ml-1 tabular-nums text-primary">{{ money(selectedTotal) }}</span></p><p class="mt-0.5 text-xs text-muted-foreground">{{ selectedItems[0]?.usuario?.nome || 'Ourive selecionado' }}</p><p v-if="selectionIsMixed" class="mt-1 text-xs text-destructive">Selecione repasses de apenas um ourives.</p></div>
              <div class="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" :disabled="paying" @click="clearSelection"><X class="size-3.5" aria-hidden="true" />Limpar seleção</Button><Button v-if="canPay" type="button" size="sm" :disabled="paying || selectionIsMixed" @click="paySelectedTransfers"><LoaderCircle v-if="paying" class="size-4 animate-spin" aria-hidden="true" /><HandCoins v-else class="size-4" aria-hidden="true" />{{ paying ? 'Consolidando…' : 'Consolidar pagamento' }}</Button></div>
            </div>
          </template>
        </DataTable>
      </TabsContent>
      <TabsContent v-if="canPay" value="historico">
        <DataTable :key="tableUpdate" :columns="paymentColumns" :sticky-last-column="false" api="/v1/ourive/pagamentos" :filters="otherFilters" record-label="pagamentos" search-placeholder="Buscar ourives ou observação…" empty-title="Nenhum pagamento registrado" empty-description="Os pagamentos consolidados aparecerão neste histórico." />
      </TabsContent>
      <TabsContent v-if="canManageProLabore" value="prolabore" class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3"><p class="text-sm text-muted-foreground">Consulte as retiradas por beneficiário, competência e situação.</p><Button v-if="canManageProLabore" type="button" size="sm" @click="openProLaboreModal"><Plus class="size-4" aria-hidden="true" />Novo pró-labore</Button></div>
        <DataTable :key="tableUpdate" :columns="proLaboreColumns" api="/v1/ourive/pro-labore" :filters="otherFilters" record-label="registros" search-placeholder="Buscar beneficiário ou observação…" empty-title="Nenhum pró-labore registrado" empty-description="Cadastre uma retirada para acompanhar sua situação financeira." />
      </TabsContent>
    </Tabs>
    <ModalView v-model:open="proLaboreModalOpen" title="Novo pró-labore" description="Informe o beneficiário, a competência e o valor. O lançamento será criado em Contas a pagar." size="lg">
        <form id="ourive-prolabore-form" class="px-4" @submit.prevent="createProLabore">
        <div class="grid gap-4 py-2">
          <label class="grid gap-1 text-sm font-medium">
            Beneficiário
            <Select2Ajax
              v-model="proForm.beneficiarioId"
              url="/usuarios/select2"
              placeholder="Selecione o beneficiário"
            />
          </label>
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="grid gap-1 text-sm font-medium">
              Competência
              <Calendarpicker :required="false" v-model="proForm.competencia" model-type="yyyy-MM" mode="month" />
            </label>
            <label class="grid gap-1 text-sm font-medium">
              Valor (R$)
              <Input
                v-model="proForm.valor"
                v-maska="moneyMaskOptions"
                type="text"
                inputmode="decimal"
                placeholder="0,00"
              />
            </label>
          </div>
          <label class="grid gap-1 text-sm font-medium">
            Observação <span class="font-normal text-muted-foreground">(opcional)</span>
            <Input v-model="proForm.observacao" placeholder="Ex.: retirada mensal" />
          </label>
        </div>
        </form>
        <template #footer><div class="flex justify-end gap-2">
          <Button type="button" variant="outline" :disabled="creatingProLabore" @click="proLaboreModalOpen = false">Cancelar</Button>
          <Button type="submit" form="ourive-prolabore-form" :disabled="creatingProLabore"><LoaderCircle v-if="creatingProLabore" class="size-4 animate-spin" />{{ creatingProLabore ? 'Salvando…' : 'Criar pró-labore' }}</Button>
        </div></template>
    </ModalView>
  </section>
</template>

<script setup lang="ts">
import { formatPrivateCurrency } from '@/utils/monetaryVisibility'

import { formatFinancialMonth } from '@/utils/financialDate'

import Calendarpicker from '@/components/formulario/calendarpicker.vue'

import { computed, h, onMounted, reactive, ref } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { CalendarDays, CheckCheck, Clock3, HandCoins, History, LoaderCircle, Plus, RefreshCw, WalletCards, X } from 'lucide-vue-next'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/tabela/DataTable.vue'
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import CompactMetricCard from '@/components/dashboard/CompactMetricCard.vue'
import MonetaryVisibilityToggle from '@/components/financeiro/MonetaryVisibilityToggle.vue'
import ModalView from '@/components/formulario/ModalView.vue'
import { AppTooltip } from '@/components/ui/tooltip'
import { Checkbox } from '@/components/ui/checkbox'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { useUiStore } from '@/stores/ui/uiStore'
import { ouriveColumns } from './listingPresentation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { moneyMaskOptions } from '@/lib/imaska'
import { OuriveRepository } from '@/repositories/ourive-repository'
import { formatToNumberValue } from '@/utils/formatters'
import { vMaska } from '@/lib/maska'

const toast = useToast()
const ui = useUiStore()
const canPay = computed(() => ui.hasOuriveCapability('PAGAMENTOS'))
const canManageProLabore = computed(() => ui.hasOuriveCapability('PROLABORE'))
const creatingProLabore = ref(false)
const payingProLabore = ref<number | null>(null)
const summaryError = ref('')
const tab = ref(ui.hasOuriveCapability('PAGAMENTOS') ? 'repasses' : 'prolabore')
const transfers = ref<any[]>([])
const proLaboreRows = ref<any[]>([])
const selectedTransfers = ref<number[]>([])
const tableUpdate = ref(0)
const transferFilters = reactive({ status: 'PENDENTE', update: 0 })
const otherFilters = reactive({ update: 0 })
const loading = ref(false)
const paying = ref(false)
const proLaboreModalOpen = ref(false)
const proForm = reactive({
  beneficiarioId: null as number | string | null,
  competencia: new Date().toISOString().slice(0, 7),
  valor: '',
  observacao: '',
})
const money = (value: unknown) =>
  formatPrivateCurrency(Number(value || 0))
const formatDate = (value: string) => new Date(value).toLocaleDateString('pt-BR')
const formatMonth = (value: string) => formatFinancialMonth(value, 'numeric')
const totalPending = computed(() =>
  transfers.value.reduce((total, item) => total + Number(item.valor || 0), 0),
)
const goldsmithsWithBalance = computed(
  () => new Set(transfers.value.map((item) => item.usuarioId)).size,
)
const totalProLaborePending = computed(() =>
  proLaboreRows.value
    .filter((item) => item.status === 'PENDENTE')
    .reduce((total, item) => total + Number(item.valor || 0), 0),
)

const selectedItems = computed(() => transfers.value.filter(item => selectedTransfers.value.includes(item.id)))
const selectedTotal = computed(() => selectedItems.value.reduce((total, item) => total + Number(item.valor || 0), 0))
const selectedOuriveId = computed(() => selectedItems.value[0]?.usuarioId)
const selectionIsMixed = computed(() => new Set(selectedItems.value.map(item => item.usuarioId)).size > 1)
function clearSelection() { selectedTransfers.value = [] }
function toggleTransfer(item: any, checked: boolean) {
  if (!canPay.value || paying.value || (checked && selectedOuriveId.value && selectedOuriveId.value !== item.usuarioId)) return
  selectedTransfers.value = checked ? [...new Set([...selectedTransfers.value, item.id])] : selectedTransfers.value.filter(id => id !== item.id)
}
const amount = (value: unknown) => h('div', { class: 'text-right font-semibold tabular-nums' }, money(value))
const person = (name: string, fallback = 'Ourive') => h('p', { class: 'max-w-56 truncate font-medium text-foreground' }, name || fallback)
const note = (value: string) => h('p', { class: 'max-w-72 truncate text-sm text-muted-foreground' }, value || '—')
const paymentStatus = (status: string) => h(BadgeCell, { label: status === 'PAGO' ? 'Pago' : status === 'CANCELADO' ? 'Cancelado' : 'Pendente', color: status === 'PAGO' ? 'green' : status === 'CANCELADO' ? 'red' : 'orange', icon: status === 'PAGO' ? CheckCheck : status === 'CANCELADO' ? X : Clock3, capitalize: false, size: 'sm' })
const transferColumns: ColumnDef<any>[] = ouriveColumns([
  {
    id: 'selecionar', header: 'Selecionar', enableHiding: false, enableSorting: false,
    cell: ({ row }) => {
      const item = row.original
      const anotherOurive = selectedOuriveId.value != null && selectedOuriveId.value !== item.usuarioId
      const disabled = !canPay.value || paying.value || anotherOurive
      return h(AppTooltip, { text: anotherOurive ? 'Selecione repasses do mesmo ourives. Limpe a seleção para escolher outro profissional.' : !canPay.value ? 'Seu perfil permite consultar estes repasses.' : undefined, disabledTrigger: disabled && !paying.value }, { default: () => h(Checkbox, { modelValue: selectedTransfers.value.includes(item.id), disabled, 'aria-label': `Selecionar repasse ${item.id}`, 'onUpdate:modelValue': (value: boolean | 'indeterminate') => toggleTransfer(item, value === true) }) })
    },
  },
  { id: 'ourive', header: 'Ourive', cell: ({ row }) => person(row.original.usuario?.nome) },
  {
    id: 'ordem', header: 'Ordem e cliente',
    cell: ({ row }) => h('div', { class: 'min-w-48 space-y-0.5' }, [h('p', { class: 'font-medium' }, row.original.ordem?.codigoRastreio || 'OS não disponível'), h('p', { class: 'max-w-56 truncate text-xs text-muted-foreground' }, row.original.ordem?.cliente?.nome || 'Cliente não informado')]),
  },
  { id: 'valor', header: 'Valor do repasse', meta: { align: 'right' }, cell: ({ row }) => amount(row.original.valor) },
  { id: 'status', header: 'Situação', cell: ({ row }) => paymentStatus(row.original.status || 'PENDENTE') },
])
const paymentColumns: ColumnDef<any>[] = ouriveColumns([
  { id: 'ourive', header: 'Ourive', cell: ({ row }) => person(row.original.usuario?.nome) },
  { id: 'data', header: 'Data do pagamento', cell: ({ row }) => h('span', { class: 'inline-flex items-center gap-1.5 text-xs tabular-nums text-muted-foreground' }, [h(CalendarDays, { class: 'size-3.5', 'aria-hidden': true }), formatDate(row.original.dataPagamento)]) },
  { id: 'ordens', header: 'Ordens incluídas', cell: ({ row }) => `${row.original.itens?.length || 0} OS` },
  { id: 'observacao', header: 'Observação', cell: ({ row }) => note(row.original.observacao) },
  { id: 'valor', header: 'Total pago', meta: { align: 'right' }, cell: ({ row }) => amount(row.original.valorTotal) },
  { id: 'status', header: 'Situação', enableSorting: false, cell: () => paymentStatus('PAGO') },
])
const proLaboreColumns: ColumnDef<any>[] = ouriveColumns([
  { id: 'beneficiario', header: 'Beneficiário', cell: ({ row }) => person(row.original.beneficiario?.nome, 'Beneficiário') },
  { id: 'competencia', header: 'Competência', cell: ({ row }) => formatMonth(row.original.competencia) },
  { id: 'observacao', header: 'Observação', cell: ({ row }) => note(row.original.observacao) },
  { id: 'valor', header: 'Valor', meta: { align: 'right' }, cell: ({ row }) => amount(row.original.valor) },
  { id: 'status', header: 'Situação', cell: ({ row }) => paymentStatus(row.original.status) },
  {
    id: 'acoes', header: 'Ações', enableHiding: false, enableSorting: false,
    cell: ({ row }) => row.original.status === 'PENDENTE' && canManageProLabore.value
      ? h(Button, { variant: 'outline', size: 'sm', disabled: payingProLabore.value != null, onClick: () => payProLabore(row.original) }, () => [h(payingProLabore.value === row.original.id ? LoaderCircle : HandCoins, { class: ['size-4', payingProLabore.value === row.original.id ? 'animate-spin' : ''], 'aria-hidden': true }), 'Pagar'])
      : h('span', { class: 'text-muted-foreground' }, '—'),
  },
])

async function loadSummary() {
  loading.value = true
  summaryError.value = ''
  try {
    const [transferData, proData] = await Promise.all([
      canPay.value ? OuriveRepository.repasses('PENDENTE') : Promise.resolve([]),
      canManageProLabore.value ? OuriveRepository.proLabore() : Promise.resolve([]),
    ])
    transfers.value = transferData
    proLaboreRows.value = proData
    selectedTransfers.value = selectedTransfers.value.filter(id => transferData.some((item: any) => item.id === id))
  } catch (error: any) {
    summaryError.value = error?.response?.data?.error?.message || 'Não foi possível carregar o resumo financeiro.'
    toast.error(summaryError.value)
  } finally {
    loading.value = false
  }
}
async function refresh() {
  await loadSummary()
  tableUpdate.value += 1
}
function openProLaboreModal() {
  proForm.beneficiarioId = null
  proForm.competencia = new Date().toISOString().slice(0, 7)
  proForm.valor = ''
  proForm.observacao = ''
  proLaboreModalOpen.value = true
}
async function paySelectedTransfers() {
  if (!canPay.value || paying.value) return
  const selectedItems = transfers.value.filter((item) => selectedTransfers.value.includes(item.id))
  if (!selectedItems.length) return toast.info('Selecione ao menos um repasse.')
  if (new Set(selectedItems.map((item) => item.usuarioId)).size !== 1)
    return toast.info('Selecione repasses de apenas um ourives por vez.')
  paying.value = true
  try {
    await OuriveRepository.consolidarPagamento({
      repasseIds: selectedItems.map((item) => item.id),
      dataPagamento: new Date(),
      observacao: `Pagamento agrupado de ${selectedItems.length} OS`,
    })
    selectedTransfers.value = []
    toast.success('Pagamento consolidado e registrado no financeiro.')
    await refresh()
  } catch (error: any) {
    toast.error(error?.response?.data?.error?.message || 'Não foi possível consolidar o pagamento.')
  } finally {
    paying.value = false
  }
}
async function createProLabore() {
  if (!canManageProLabore.value || creatingProLabore.value) return
  const valor = formatToNumberValue(proForm.valor || 0)
  if (!proForm.beneficiarioId || valor <= 0 || !proForm.competencia)
    return toast.info('Complete beneficiário, competência e valor.')
  creatingProLabore.value = true
  try {
    await OuriveRepository.criarProLabore({
      ...proForm,
      beneficiarioId: Number(proForm.beneficiarioId),
      valor,
      competencia: `${proForm.competencia}-01T12:00:00`,
    })
    proForm.valor = ''
    proForm.observacao = ''
    proLaboreModalOpen.value = false
    toast.success('Pró-labore consolidado em Contas a pagar.')
    await refresh()
  } catch (error: any) {
    toast.error(error?.response?.data?.error?.message || 'Não foi possível criar o pró-labore.')
  } finally { creatingProLabore.value = false }
}
async function payProLabore(item: any) {
  if (!canManageProLabore.value || payingProLabore.value != null) return
  payingProLabore.value = item.id
  try {
    await OuriveRepository.pagarProLabore(item.id)
    toast.success('Pró-labore pago.')
    await refresh()
  } catch (error: any) {
    toast.error(error?.response?.data?.error?.message || 'Não foi possível pagar o pró-labore.')
  } finally { payingProLabore.value = null }
}
onMounted(loadSummary)
</script>
