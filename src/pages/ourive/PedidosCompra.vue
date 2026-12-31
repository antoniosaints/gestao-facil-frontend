<template>
  <section class="operations-workspace space-y-5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="flex items-center gap-2 text-2xl font-bold">
          <ShoppingCart class="size-6 text-primary" />Pedidos de compra
        </h2>
        <p class="text-sm text-muted-foreground">
          Materiais pendentes de compra para liberar a produção.
        </p>
      </div>
      <div class="flex items-center gap-2">
        <MonetaryVisibilityToggle /><AppTooltip text="Atualizar pedidos de compra"
          ><Button
            variant="outline"
            size="icon"
            aria-label="Atualizar pedidos de compra"
            :disabled="loading"
            @click="load"
            ><RefreshCw class="size-4" :class="{ 'motion-safe:animate-spin': loading }" /></Button
        ></AppTooltip>
      </div>
    </div>
    <div class="grid gap-3 sm:grid-cols-2">
      <CompactMetricCard
        label="Compras pendentes"
        :value="String(needs.filter((need) => need.status === 'PENDENTE').length)"
        description="Materiais aguardando registro da compra."
        :loading="loading"
      /><CompactMetricCard
        label="Ordens afetadas"
        :value="String(affectedOrders)"
        description="Ordens que dependem dos materiais desta lista."
        :loading="loading"
      />
    </div>
    <DataTable
      :rows="visibleNeeds"
      :columns="columns"
      :filters="filters"
      :busy="loading"
      :error-message="error"
      state-key="ourive:compras"
      record-label="pedidos"
      search-placeholder="Buscar material, ordem ou cliente…"
      empty-title="Nenhuma compra pendente"
      empty-description="As necessidades de material das ordens aparecerão aqui."
      @retry="load"
      ><template #filters
        ><Select v-model="statusFilter"
          ><SelectTrigger class="w-full sm:w-44 sm:shrink-0" aria-label="Filtrar status da compra"
            ><SelectValue /></SelectTrigger
          ><SelectContent
            ><SelectItem value="TODOS">Todos os status</SelectItem
            ><SelectItem value="PENDENTE">Pendentes</SelectItem
            ><SelectItem value="ATENDIDA">Atendidas</SelectItem
            ><SelectItem value="CANCELADA">Canceladas</SelectItem></SelectContent
          ></Select
        ><Select v-model="unitFilter"
          ><SelectTrigger
            class="w-full sm:w-48 sm:shrink-0"
            aria-label="Filtrar unidade do material"
            ><SelectValue /></SelectTrigger
          ><SelectContent
            ><SelectItem value="TODAS">Todas as unidades</SelectItem
            ><SelectItem value="PESO">Peso (g)</SelectItem
            ><SelectItem value="QUANTIDADE">Quantidade (un.)</SelectItem></SelectContent
          ></Select
        ></template
      ></DataTable
    >
    <ModalView
      v-model:open="dialogOpen"
      title="Registrar compra de material"
      description="Informe a quantidade comprada e o custo real para atualizar o estoque."
      size="lg"
    >
      <form
        v-if="selected"
        id="ourive-compra-form"
        class="space-y-4 px-4"
        @submit.prevent="fulfillPurchase(selected)"
      >
        <div class="rounded-lg bg-muted/40 p-3">
          <p class="font-medium">
            {{ selected.produto?.nome || `Material #${selected.produtoId}` }}
          </p>
          <p class="text-xs text-muted-foreground">
            {{ selected.ordem?.codigoRastreio }} ·
            {{ measure(selected.quantidadeNecessaria, selected.unidade) }} necessários
          </p>
        </div>
        <div class="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <label class="grid gap-1 text-xs font-medium text-muted-foreground">
            Quantidade comprada
            <Input
              :icon-label="'Qtd'"
              v-model.number="purchaseFor(selected).quantidadeComprada"
              type="number"
              min="0.001"
              :step="selected.unidade === 'PESO' ? '0.001' : '1'"
              :placeholder="`Quantidade (${unitLabel(selected.unidade)})`"
            />
          </label>
          <label class="grid gap-1 text-xs font-medium text-muted-foreground">
            Custo por {{ unitLabel(selected.unidade) }}
            <Input
              :icon-label="'R$'"
              icon-label-position="left"
              v-model="purchaseFor(selected).custoUnitarioReal"
              v-maska="moneyMaskOptions"
              type="text"
              inputmode="decimal"
              placeholder="0,00"
            />
          </label>
        </div>
      </form>
      <template #footer
        ><div class="flex justify-end gap-2">
          <Button variant="outline" :disabled="registeringId != null" @click="dialogOpen = false"
            >Cancelar</Button
          ><Button type="submit" form="ourive-compra-form" :disabled="registeringId != null">{{
            registeringId != null ? 'Registrando…' : 'Registrar compra'
          }}</Button>
        </div></template
      >
    </ModalView>
  </section>
</template>

<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { CheckCheck, ExternalLink, RefreshCw, ShoppingCart } from 'lucide-vue-next'
import DataTable from '@/components/tabela/DataTable.vue'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import ListingRowActions from '@/components/tabela/ListingRowActions.vue'
import { standardColumns } from '@/components/tabela/standardColumns'
import CompactMetricCard from '@/components/dashboard/CompactMetricCard.vue'
import MonetaryVisibilityToggle from '@/components/financeiro/MonetaryVisibilityToggle.vue'
import ModalView from '@/components/formulario/ModalView.vue'
import { AppTooltip } from '@/components/ui/tooltip'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { OuriveRepository } from '@/repositories/ourive-repository'
import { moneyMaskOptions } from '@/lib/imaska'
import { formatToNumberValue } from '@/utils/formatters'
import { vMaska } from '@/lib/maska'

const router = useRouter()
const toast = useToast()
const needs = ref<any[]>([])
const loading = ref(false)
const error = ref(''),
  dialogOpen = ref(false),
  selected = ref<any>(null)
const filters = reactive({ unidade: '', status: 'PENDENTE' })
const unitFilter = computed({
  get: () => filters.unidade || 'TODAS',
  set: (value: string) => {
    filters.unidade = value === 'TODAS' ? '' : value
  },
})
const statusFilter = computed({
  get: () => filters.status || 'TODOS',
  set: (value: string) => {
    filters.status = value === 'TODOS' ? '' : value
  },
})
const visibleNeeds = computed(() =>
  needs.value.filter(
    (need) =>
      (!filters.unidade || need.unidade === filters.unidade) &&
      (!filters.status || need.status === filters.status),
  ),
)
function openPurchase(need: any) {
  selected.value = need
  purchaseFor(need)
  dialogOpen.value = true
}
const registeringId = ref<number | null>(null)
const purchaseInputs = reactive<
  Record<number, { quantidadeComprada: number; custoUnitarioReal: number | string }>
>({})
const affectedOrders = computed(
  () =>
    new Set(
      needs.value.filter((need) => need.status === 'PENDENTE').map((need) => need.ordemOuriveId),
    ).size,
)
const unitLabel = (unit: string) => (unit === 'PESO' ? 'g' : 'un.')
const measure = (value: unknown, unit: string) =>
  `${Number(value || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: unit === 'PESO' ? 3 : 0,
  })} ${unitLabel(unit)}`
function purchaseFor(need: any) {
  if (!purchaseInputs[need.id]) {
    purchaseInputs[need.id] = {
      quantidadeComprada: Number(need.quantidadeNecessaria || 0),
      custoUnitarioReal: 0,
    }
  }
  return purchaseInputs[need.id]
}
async function load() {
  loading.value = true
  error.value = ''
  try {
    needs.value = (
      await Promise.all(
        ['PENDENTE', 'ATENDIDA', 'CANCELADA'].map((status) =>
          OuriveRepository.necessidadesCompra(status),
        ),
      )
    ).flat()
  } catch (cause: any) {
    error.value =
      cause?.response?.data?.error?.message || 'Não foi possível carregar os pedidos de compra.'
    toast.error(error.value)
  } finally {
    loading.value = false
  }
}
async function fulfillPurchase(need: any) {
  if (registeringId.value != null) return
  const purchase = purchaseFor(need)
  if (
    !Number.isFinite(Number(purchase.quantidadeComprada)) ||
    Number(purchase.quantidadeComprada) <= 0
  )
    return toast.info('Informe a quantidade comprada.')
  registeringId.value = need.id
  try {
    await OuriveRepository.atenderNecessidadeCompra(need.id, {
      quantidadeComprada: Number(purchase.quantidadeComprada),
      custoUnitarioReal: formatToNumberValue(purchase.custoUnitarioReal),
    })
    toast.success('Compra registrada e estoque atualizado.')
    dialogOpen.value = false
    await load()
  } catch (error: any) {
    toast.error(error?.response?.data?.error?.message || 'Não foi possível registrar a compra.')
  } finally {
    registeringId.value = null
  }
}

const columns = standardColumns<any>([
  {
    id: 'material',
    accessorFn: (row) => row.produto?.nome || `Material #${row.produtoId}`,
    header: 'Material',
    cell: ({ row }) =>
      h(
        'p',
        { class: 'max-w-64 truncate font-medium' },
        row.original.produto?.nome || `Material #${row.original.produtoId}`,
      ),
  },
  {
    accessorKey: 'quantidadeNecessaria',
    accessorFn: (row) => Number(row.quantidadeNecessaria),
    header: 'Quantidade necessária',
    cell: ({ row }) => measure(row.original.quantidadeNecessaria, row.original.unidade),
  },
  {
    id: 'ordem',
    accessorFn: (row) => row.ordem?.codigoRastreio,
    header: 'Ordem e cliente',
    cell: ({ row }) =>
      h('div', [
        h(
          'p',
          { class: 'font-medium' },
          row.original.ordem?.codigoRastreio || 'Ordem não disponível',
        ),
        h(
          'p',
          { class: 'max-w-56 truncate text-xs text-muted-foreground' },
          row.original.ordem?.cliente?.nome || 'Cliente não informado',
        ),
      ]),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) =>
      h(BadgeCell, {
        label:
          row.original.status === 'ATENDIDA'
            ? 'Atendida'
            : row.original.status === 'CANCELADA'
              ? 'Cancelada'
              : 'Pendente',
        color:
          row.original.status === 'ATENDIDA'
            ? 'green'
            : row.original.status === 'CANCELADA'
              ? 'red'
              : 'orange',
        size: 'sm',
        capitalize: false,
      }),
  },
  {
    id: 'acoes',
    header: 'Ações',
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) =>
      h(ListingRowActions, {
        label: `Ações da compra ${row.original.id}`,
        items: [
          ...(row.original.status === 'PENDENTE'
            ? [
                {
                  label: 'Registrar compra',
                  icon: CheckCheck,
                  run: () => openPurchase(row.original),
                },
              ]
            : []),
          {
            label: 'Abrir ordem',
            icon: ExternalLink,
            run: () =>
              router.push({ name: 'ourive-ordem', params: { id: row.original.ordemOuriveId } }),
          },
        ],
      }),
  },
])

onMounted(load)
</script>
