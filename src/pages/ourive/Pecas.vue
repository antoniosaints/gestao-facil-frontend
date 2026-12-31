<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Eye, Gem, Grid2X2, ImageOff, List, RefreshCw } from 'lucide-vue-next'
import DataTable from '@/components/tabela/DataTable.vue'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import ListingRowActions from '@/components/tabela/ListingRowActions.vue'
import { standardColumns } from '@/components/tabela/standardColumns'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { AppTooltip } from '@/components/ui/tooltip'
import { OuriveRepository } from '@/repositories/ourive-repository'

const router = useRouter(),
  toast = useToast()
const loading = ref(true),
  error = ref(''),
  view = ref('lista')
const pieces = ref<any[]>([])
const filters = reactive({ metal: '', status: '' })
const metal = computed({
  get: () => filters.metal || 'TODOS',
  set: (value: string) => {
    filters.metal = value === 'TODOS' ? '' : value
  },
})
const status = computed({
  get: () => filters.status || 'TODOS',
  set: (value: string) => {
    filters.status = value === 'TODOS' ? '' : value
  },
})
const labels: Record<string, string> = {
  RECEBIDA: 'Recebida',
  ORCAMENTO: 'Orçamento',
  AGUARDANDO_MATERIAL: 'Aguardando material',
  PRONTA_PRODUCAO: 'Pronta para produção',
  PRODUCAO: 'Em produção',
  FINALIZADA: 'Finalizada',
  REVISAO: 'Revisão',
  PRONTA_ENTREGA: 'Pronta para entrega',
  ENTREGUE: 'Entregue',
  RECUSADA: 'Recusada',
  CANCELADA: 'Cancelada',
}
const metals = computed(() =>
  [...new Set(pieces.value.map((piece) => piece.metal).filter(Boolean))].sort(),
)
const statuses = computed(() => [
  ...new Set(pieces.value.map((piece) => piece.orderStatus).filter(Boolean)),
])
const filteredPieces = computed(() =>
  pieces.value.filter(
    (piece) =>
      (!filters.metal || piece.metal === filters.metal) &&
      (!filters.status || piece.orderStatus === filters.status),
  ),
)
const openOrder = (piece: any) =>
  router.push({ name: 'ourive-ordem', params: { id: piece.orderId } })
const rowAction = {
  label: (piece: any) => `Abrir ordem da peça ${piece.codigoRastreio}`,
  onClick: openOrder,
}
const columns = standardColumns<any>([
  {
    accessorKey: 'codigoRastreio',
    header: 'Peça',
    enableHiding: false,
    cell: ({ row }) =>
      h('div', { class: 'flex items-center gap-3' }, [
        row.original.foto
          ? h('img', { src: row.original.foto, alt: '', class: 'size-10 rounded-md object-cover' })
          : h(
              'span',
              {
                class: 'grid size-10 place-items-center rounded-md bg-muted text-muted-foreground',
              },
              [h(ImageOff, { class: 'size-4', 'aria-hidden': true })],
            ),
        h('div', [
          h('p', { class: 'font-medium' }, row.original.codigoRastreio),
          h(
            'p',
            { class: 'max-w-60 truncate text-xs text-muted-foreground' },
            row.original.descricao,
          ),
        ]),
      ]),
  },
  {
    accessorKey: 'cliente',
    header: 'Cliente',
    cell: ({ row }) => h('p', { class: 'max-w-56 truncate' }, row.original.cliente),
  },
  {
    accessorKey: 'metal',
    header: 'Metal',
    cell: ({ row }) => row.original.metal || 'Não informado',
  },
  {
    accessorKey: 'pesoInformado',
    header: 'Peso informado',
    accessorFn: (row) => (row.pesoInformado == null ? null : Number(row.pesoInformado)),
    cell: ({ row }) =>
      row.original.pesoInformado == null
        ? '—'
        : `${Number(row.original.pesoInformado).toLocaleString('pt-BR', { maximumFractionDigits: 3 })} g`,
  },
  { accessorKey: 'orderCode', header: 'Ordem' },
  {
    accessorKey: 'orderStatus',
    header: 'Status da ordem',
    cell: ({ row }) =>
      h(BadgeCell, {
        label: labels[row.original.orderStatus] || row.original.orderStatus,
        color:
          row.original.orderStatus === 'ENTREGUE'
            ? 'green'
            : row.original.orderStatus === 'CANCELADA'
              ? 'red'
              : 'blue',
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
        label: `Ações da peça ${row.original.codigoRastreio}`,
        items: [{ label: 'Abrir ordem', icon: Eye, run: () => openOrder(row.original) }],
      }),
  },
])
async function load() {
  loading.value = true
  error.value = ''
  try {
    const orders = await OuriveRepository.ordensTodas()
    const details: any[] = []
    for (let index = 0; index < orders.length; index += 8)
      details.push(
        ...(await Promise.all(
          orders.slice(index, index + 8).map((order) => OuriveRepository.ordem(order.id)),
        )),
      )
    pieces.value = details.flatMap((order) =>
      (order.pecas || []).map((piece: any) => ({
        ...piece,
        orderId: order.id,
        orderCode: order.codigoRastreio,
        orderStatus: order.status,
        cliente: order.ordemServico?.Cliente?.nome || 'Cliente não informado',
        foto: piece.fotos?.[0]?.url,
      })),
    )
  } catch {
    error.value = 'Não foi possível carregar as peças.'
    toast.error(error.value)
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>
<template>
  <section class="operations-workspace space-y-5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="flex items-center gap-2 text-2xl font-bold">
          <Gem class="size-6 text-primary" aria-hidden="true" />Peças
        </h2>
        <p class="text-sm text-muted-foreground">
          Consulte peças, clientes e o andamento das ordens em custódia.
        </p>
      </div>
      <div class="flex items-center gap-2">
        <div
          class="flex rounded-md border bg-card p-0.5"
          role="group"
          aria-label="Visualização das peças"
        >
          <AppTooltip text="Visualizar em lista"
            ><Button
              variant="ghost"
              size="icon"
              class="size-8"
              :aria-pressed="view === 'lista'"
              :class="view === 'lista' ? 'bg-primary/10 text-primary' : ''"
              aria-label="Visualizar peças em lista"
              @click="view = 'lista'"
              ><List class="size-4" /></Button></AppTooltip
          ><AppTooltip text="Visualizar galeria"
            ><Button
              variant="ghost"
              size="icon"
              class="size-8"
              :aria-pressed="view === 'galeria'"
              :class="view === 'galeria' ? 'bg-primary/10 text-primary' : ''"
              aria-label="Visualizar galeria de peças"
              @click="view = 'galeria'"
              ><Grid2X2 class="size-4" /></Button
          ></AppTooltip>
        </div>
        <AppTooltip text="Atualizar peças"
          ><Button
            variant="outline"
            size="icon"
            :disabled="loading"
            aria-label="Atualizar peças"
            @click="load"
            ><RefreshCw class="size-4" :class="{ 'motion-safe:animate-spin': loading }" /></Button
        ></AppTooltip>
      </div>
    </div>
    <DataTable
      :rows="filteredPieces"
      :columns="columns"
      :filters="filters"
      :busy="loading"
      :error-message="error"
      state-key="ourive:pecas"
      record-label="peças"
      search-placeholder="Buscar peça, código, cliente ou metal…"
      empty-title="Nenhuma peça encontrada"
      empty-description="As peças recebidas nas ordens aparecerão aqui."
      :row-action="rowAction"
      @retry="load"
    >
      <template #filters
        ><Select v-model="metal"
          ><SelectTrigger class="w-full sm:w-44 sm:shrink-0" aria-label="Filtrar metal"
            ><SelectValue placeholder="Todos os metais" /></SelectTrigger
          ><SelectContent
            ><SelectItem value="TODOS">Todos os metais</SelectItem
            ><SelectItem v-for="item in metals" :key="item" :value="item">{{
              item
            }}</SelectItem></SelectContent
          ></Select
        ><Select v-model="status"
          ><SelectTrigger class="w-full sm:w-48 sm:shrink-0" aria-label="Filtrar status da ordem"
            ><SelectValue placeholder="Todos os status" /></SelectTrigger
          ><SelectContent
            ><SelectItem value="TODOS">Todos os status</SelectItem
            ><SelectItem v-for="item in statuses" :key="item" :value="item">{{
              labels[item] || item
            }}</SelectItem></SelectContent
          ></Select
        ></template
      >
      <template v-if="view === 'galeria'" #records="{ rows, loading: galleryLoading }"
        ><p
          v-if="galleryLoading"
          role="status"
          class="py-8 text-center text-sm text-muted-foreground"
        >
          Carregando peças…
        </p>
        <div v-else-if="rows.length" class="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
          <RouterLink
            v-for="piece in rows"
            :key="piece.id"
            :to="{ name: 'ourive-ordem', params: { id: piece.orderId } }"
            class="overflow-hidden rounded-lg border bg-card transition-colors hover:border-primary"
            ><div class="grid aspect-square place-items-center overflow-hidden bg-muted">
              <img
                v-if="piece.foto"
                :src="piece.foto"
                :alt="piece.descricao"
                class="size-full object-cover"
              /><ImageOff v-else class="size-8 text-muted-foreground" />
            </div>
            <div class="space-y-1 p-3">
              <p class="text-xs text-muted-foreground">{{ piece.codigoRastreio }}</p>
              <p class="truncate text-sm font-medium">{{ piece.descricao }}</p>
              <p class="truncate text-xs text-muted-foreground">{{ piece.cliente }}</p>
              <p class="text-xs text-muted-foreground">
                {{ piece.metal || 'Metal não informado' }}
              </p>
            </div></RouterLink
          >
        </div>
        <p
          v-else
          class="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground"
        >
          Nenhuma peça encontrada. Ajuste a busca ou os filtros.
        </p></template
      >
    </DataTable>
  </section>
</template>
