<template>
  <section class="operations-workspace space-y-5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="flex items-center gap-2 text-2xl font-bold">
          <Scale class="size-6 text-primary" />Sobras e quebras
        </h2>
        <p class="text-sm text-muted-foreground">
          Consulte os materiais pendentes e registre o destino após a pesagem.
        </p>
      </div>
      <AppTooltip text="Atualizar sobras e quebras"
        ><Button
          variant="outline"
          size="icon"
          aria-label="Atualizar sobras e quebras"
          :disabled="loading"
          @click="load"
          ><RefreshCw class="size-4" :class="{ 'motion-safe:animate-spin': loading }" /></Button
      ></AppTooltip>
    </div>
    <div class="grid gap-3 sm:grid-cols-3">
      <CompactMetricCard
        label="Materiais pendentes"
        :value="String(leftovers.length)"
        description="Materiais aguardando pesagem e classificação."
        :loading="loading"
      /><CompactMetricCard
        label="Sobras"
        :value="String(leftovers.filter((item) => item.tipo !== 'QUEBRA').length)"
        description="Sobras reaproveitáveis pendentes."
        :loading="loading"
      /><CompactMetricCard
        label="Quebras"
        :value="String(leftovers.filter((item) => item.tipo === 'QUEBRA').length)"
        description="Quebras recuperáveis pendentes."
        :loading="loading"
      />
    </div>
    <DataTable
      :rows="visibleLeftovers"
      :columns="columns"
      :filters="filters"
      :busy="loading"
      :error-message="error"
      state-key="ourive:sobras"
      record-label="materiais"
      search-placeholder="Buscar material, ordem ou observação…"
      empty-title="Nenhum material pendente"
      empty-description="As sobras e quebras recuperáveis aparecerão aqui após o fechamento dos materiais."
      @retry="load"
      ><template #filters
        ><Select v-model="typeFilter"
          ><SelectTrigger class="w-full sm:w-44 sm:shrink-0" aria-label="Filtrar tipo de material"
            ><SelectValue /></SelectTrigger
          ><SelectContent
            ><SelectItem value="TODOS">Todos os tipos</SelectItem
            ><SelectItem value="SOBRA">Sobras</SelectItem
            ><SelectItem value="QUEBRA">Quebras</SelectItem></SelectContent
          ></Select
        ><Select v-model="unitFilter"
          ><SelectTrigger class="w-full sm:w-44 sm:shrink-0" aria-label="Filtrar unidade"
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
      title="Classificar material recuperável"
      description="Informe a medida real e o destino. A entrada no estoque será feita sem custo."
      size="lg"
    >
      <form
        v-if="selected"
        id="ourive-sobra-form"
        class="space-y-4 px-4"
        @submit.prevent="consolidate(selected)"
      >
        <div class="rounded-lg bg-muted/40 p-3">
          <p class="font-medium">{{ materialName(selected) }}</p>
          <p class="text-xs text-muted-foreground">
            {{ selected.ordem?.codigoRastreio }} ·
            {{ measure(selected.medidaInformada, selected.unidade) }} informados
          </p>
          <p
            v-for="piece in selected.pecas?.filter((item: any) => item.pesoInformado != null)"
            :key="piece.id || piece.descricao"
            class="mt-1 text-xs text-muted-foreground"
          >
            {{ piece.descricao }}: {{ measure(piece.pesoInformado, 'PESO') }} estimados
          </p>
        </div>
        <div class="grid gap-3">
          <label class="grid gap-1 text-xs font-medium text-muted-foreground">
            {{ realMeasureLabel(selected.unidade) }}
            <Input
              v-model.number="formFor(selected).medidaReal"
              type="number"
              :min="selected.unidade === 'PESO' ? '0.001' : '1'"
              :step="selected.unidade === 'PESO' ? '0.001' : '1'"
              :placeholder="selected.unidade === 'PESO' ? 'Ex.: 8,250' : 'Ex.: 1'"
            />
            <span class="font-normal">
              <template v-if="selected.unidade === 'PESO'"
                >Informe o peso real com até três casas decimais.</template
              >
              <template v-else>O estoque trabalha com unidades inteiras.</template>
            </span>
          </label>
          <label class="grid gap-1 text-xs font-medium text-muted-foreground">
            <span class="flex items-center justify-between gap-2">
              Produto ou variante de destino
              <Button
                v-if="selected.produtoOrigemId"
                type="button"
                size="sm"
                variant="link"
                class="h-auto px-0 text-xs"
                @click="useOrigin(selected)"
              >
                Usar material de origem
              </Button>
            </span>
            <Select2Ajax
              v-model="formFor(selected).produtoDestinoId"
              url="/produtos/select2"
              placeholder="Selecione onde esta sobra entrará"
            />
            <span class="font-normal">
              {{
                selected.produtoOrigemId
                  ? 'A origem já vem selecionada; pesquise e escolha outra variante quando necessário.'
                  : 'Selecione a variante de destino para registrar este material no estoque.'
              }}
            </span>
          </label>
          <label class="grid gap-1 text-xs font-medium text-muted-foreground">
            Observação (opcional)
            <Input
              v-model="formFor(selected).observacao"
              placeholder="Ex.: ouro 18k reaproveitável"
            />
          </label>
        </div>
      </form>
      <template #footer
        ><div class="flex justify-end gap-2">
          <Button variant="outline" :disabled="consolidatingId != null" @click="dialogOpen = false"
            >Cancelar</Button
          ><Button type="submit" form="ourive-sobra-form" :disabled="consolidatingId != null"
            ><PackagePlus class="size-4" />{{
              consolidatingId != null ? 'Consolidando…' : 'Consolidar no estoque'
            }}</Button
          >
        </div></template
      >
    </ModalView>
  </section>
</template>

<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { ExternalLink, PackagePlus, RefreshCw, Scale } from 'lucide-vue-next'
import DataTable from '@/components/tabela/DataTable.vue'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import ListingRowActions from '@/components/tabela/ListingRowActions.vue'
import { standardColumns } from '@/components/tabela/standardColumns'
import CompactMetricCard from '@/components/dashboard/CompactMetricCard.vue'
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
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'
import { OuriveRepository } from '@/repositories/ourive-repository'

const router = useRouter()
const toast = useToast()
const leftovers = ref<any[]>([])
const loading = ref(false)
const error = ref(''),
  dialogOpen = ref(false),
  selected = ref<any>(null)
const filters = reactive({ tipo: '', unidade: '' })
const typeFilter = computed({
  get: () => filters.tipo || 'TODOS',
  set: (value: string) => {
    filters.tipo = value === 'TODOS' ? '' : value
  },
})
const unitFilter = computed({
  get: () => filters.unidade || 'TODAS',
  set: (value: string) => {
    filters.unidade = value === 'TODAS' ? '' : value
  },
})
const visibleLeftovers = computed(() =>
  leftovers.value.filter(
    (item) =>
      (!filters.tipo || item.tipo === filters.tipo) &&
      (!filters.unidade || item.unidade === filters.unidade),
  ),
)
function openClassification(item: any) {
  selected.value = item
  formFor(item)
  dialogOpen.value = true
}
const consolidatingId = ref<number | null>(null)
const forms = reactive<
  Record<number, { medidaReal: number; produtoDestinoId: number | null; observacao: string }>
>({})
const unitLabel = (unit: string) => (unit === 'PESO' ? 'g' : 'un.')
const realMeasureLabel = (unit: string) =>
  unit === 'PESO' ? 'Peso real pesado (g)' : 'Quantidade real recuperável (un.)'
const measure = (value: unknown, unit: string) =>
  `${Number(value || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: unit === 'PESO' ? 3 : 0,
  })} ${unitLabel(unit)}`

function formFor(leftover: any) {
  if (!forms[leftover.id]) {
    forms[leftover.id] = {
      medidaReal: Number(leftover.medidaInformada || 0),
      produtoDestinoId: leftover.produtoDestinoId ? Number(leftover.produtoDestinoId) : null,
      observacao: leftover.observacao || '',
    }
  }
  return forms[leftover.id]
}
function useOrigin(leftover: any) {
  formFor(leftover).produtoDestinoId = Number(leftover.produtoOrigemId) || null
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    leftovers.value = await OuriveRepository.sobras()
  } catch (cause: any) {
    error.value = cause?.response?.data?.error?.message || 'Não foi possível carregar as sobras.'
    toast.error(error.value)
  } finally {
    loading.value = false
  }
}

function openOrder(leftover: any) {
  router.push({ name: 'ourive-ordem', params: { id: leftover.ordemOuriveId } })
}

async function consolidate(leftover: any) {
  if (consolidatingId.value != null) return
  const form = formFor(leftover)
  if (!Number.isFinite(form.medidaReal) || form.medidaReal <= 0)
    return toast.info(
      leftover.unidade === 'PESO'
        ? 'Informe o peso real pesado.'
        : 'Informe a quantidade real recuperável.',
    )
  if (leftover.unidade === 'QUANTIDADE' && !Number.isInteger(form.medidaReal))
    return toast.info('Materiais por quantidade devem usar números inteiros.')
  if (!form.produtoDestinoId) return toast.info('Selecione o produto ou variante de destino.')
  consolidatingId.value = leftover.id
  try {
    await OuriveRepository.consolidarSobra(leftover.id, {
      produtoDestinoId: Number(form.produtoDestinoId),
      medidaReal: form.medidaReal,
      observacao: form.observacao || undefined,
    })
    toast.success('Sobra consolidada no estoque sem custo para a empresa.')
    dialogOpen.value = false
    await load()
  } catch (error: any) {
    toast.error(error?.response?.data?.error?.message || 'Não foi possível consolidar a sobra.')
  } finally {
    consolidatingId.value = null
  }
}

const materialName = (item: any) =>
  item.produtoOrigem?.nome ||
  (item.materialFornecidoPeloCliente
    ? 'Material fornecido pelo cliente'
    : 'Material de origem não disponível')
const columns = standardColumns<any>([
  {
    id: 'material',
    accessorFn: materialName,
    header: 'Material de origem',
    cell: ({ row }) =>
      h('p', { class: 'max-w-64 truncate font-medium' }, materialName(row.original)),
  },
  {
    accessorKey: 'tipo',
    header: 'Tipo',
    cell: ({ row }) =>
      h(BadgeCell, {
        label: row.original.tipo === 'QUEBRA' ? 'Quebra recuperável' : 'Sobra reaproveitável',
        color: row.original.tipo === 'QUEBRA' ? 'orange' : 'blue',
        size: 'sm',
        capitalize: false,
      }),
  },
  {
    accessorKey: 'medidaInformada',
    accessorFn: (row) => Number(row.medidaInformada),
    header: 'Medida informada',
    cell: ({ row }) => measure(row.original.medidaInformada, row.original.unidade),
  },
  {
    id: 'ordem',
    accessorFn: (row) => row.ordem?.codigoRastreio,
    header: 'Ordem',
    cell: ({ row }) => row.original.ordem?.codigoRastreio || 'Não disponível',
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: () => h(BadgeCell, { label: 'Pendente', color: 'orange', size: 'sm', capitalize: false }),
  },
  {
    id: 'acoes',
    header: 'Ações',
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) =>
      h(ListingRowActions, {
        label: `Ações do material ${row.original.id}`,
        items: [
          {
            label: 'Classificar e consolidar',
            icon: PackagePlus,
            run: () => openClassification(row.original),
          },
          { label: 'Abrir ordem', icon: ExternalLink, run: () => openOrder(row.original) },
        ],
      }),
  },
])

onMounted(load)
</script>
