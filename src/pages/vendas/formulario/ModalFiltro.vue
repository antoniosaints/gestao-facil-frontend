<script setup lang="ts">
import { useListingContext } from '@/composables/useListingContext'
import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import ModalView from '@/components/formulario/ModalView.vue'
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'
import Button from '@/components/ui/button/Button.vue'
import { useVendasStore } from '@/stores/vendas/useVenda'
import { BadgePercent, CalendarDays, CheckCircle2, Funnel, Package, UserRound, Users, Wallet, Wrench } from 'lucide-vue-next'
import { computed, inject, ref, watch } from 'vue'
import { format, isValid, parseISO } from 'date-fns'

const open = inject('openModalFiltroVendas', ref(false))
const store = useVendasStore()
const listing = useListingContext(store)
const { filters } = listing

const periodo = ref<Date[] | null>(null)
const status = ref<string | number | null>(null)
const clienteId = ref<string | number | null>(null)
const produtoId = ref<string | number | null>(null)
const servicoId = ref<string | number | null>(null)
const vendedorId = ref<string | number | null>(null)
const caixaId = ref<string | number | null>(null)
const desconto = ref<string | number | null>(null)
const periodoIncompleto = computed(() => periodo.value != null && (
  !isValid(periodo.value[0]) || !isValid(periodo.value[1])
))

function parseDate(value?: string | null) {
  if (!value) return null
  const date = parseISO(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function syncFromStore() {
  const inicio = parseDate(filters.periodo?.inicio || null)
  const fim = parseDate(filters.periodo?.fim || null)

  periodo.value = inicio && fim ? [inicio, fim] : null
  status.value = filters.status || null
  clienteId.value = filters.clienteId || null
  produtoId.value = filters.produtoId || null
  servicoId.value = filters.servicoId || null
  vendedorId.value = filters.vendedorId || null
  caixaId.value = filters.caixaId || null
  desconto.value = filters.desconto || null
}

watch(
  () => open.value,
  (isOpen) => {
    if (isOpen) {
      syncFromStore()
    }
  },
  { immediate: true },
)

function aplicarFiltro() {
  if (periodoIncompleto.value) return
  const formated: { inicio: string | null; fim: string | null } = {
    inicio: null,
    fim: null,
  }

  if (periodo.value?.length === 2) {
    formated.inicio = format(periodo.value[0], 'yyyy-MM-dd')
    formated.fim = format(periodo.value[1], 'yyyy-MM-dd')
  }

  filters.periodo = formated
  filters.status = (status.value as string) || ''
  filters.clienteId = clienteId.value ? Number(clienteId.value) : null
  filters.produtoId = produtoId.value ? Number(produtoId.value) : null
  filters.servicoId = servicoId.value ? Number(servicoId.value) : null
  filters.vendedorId = vendedorId.value ? Number(vendedorId.value) : null
  filters.caixaId = caixaId.value ? Number(caixaId.value) : null
  filters.desconto = (desconto.value as string) || ''
  store.updateTable()
  open.value = false
}

function limparFiltro() {
  periodo.value = null
  status.value = null
  clienteId.value = null
  produtoId.value = null
  servicoId.value = null
  vendedorId.value = null
  caixaId.value = null
  desconto.value = null

  filters.periodo = { inicio: null, fim: null }
  filters.status = ''
  filters.clienteId = null
  filters.produtoId = null
  filters.servicoId = null
  filters.vendedorId = null
  filters.caixaId = null
  filters.desconto = ''
  store.updateTable()
  open.value = false
}
</script>

<template>
  <ModalView
    v-model:open="open"
    title="Filtrar vendas"
    size="lg"
    desktop-variant="sheet"
    description="Preencha os dados para filtrar as vendas"
  >
    <div class="flex flex-col px-4">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div class="md:col-span-6">
          <label class="mb-1 flex items-center gap-1.5 text-sm"><CalendarDays class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Período de vendas</label>
          <Calendarpicker v-model="periodo" placeholder="Período" :range="true" :teleport="true" />
          <p v-if="periodoIncompleto" role="alert" class="mt-1 text-sm text-destructive">Selecione o início e o fim do período.</p>
        </div>

        <div class="md:col-span-6">
          <label class="mb-1 flex items-center gap-1.5 text-sm"><CheckCircle2 class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Status</label>
          <Select2Ajax
            v-model="status"
            class="w-full"
            url="/vendas/filtros/select2"
            :params="[{ key: 'kind', value: 'status' }]"
            placeholder="Selecione o status"
            allow-clear
          />
        </div>

        <div v-if="!listing.clienteId" class="md:col-span-6">
          <label class="mb-1 flex items-center gap-1.5 text-sm"><UserRound class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Cliente</label>
          <Select2Ajax
            v-model="clienteId"
            class="w-full"
            url="/clientes/select2"
            placeholder="Selecione o cliente"
            allow-clear
          />
        </div>

        <div class="md:col-span-6">
          <label class="mb-1 flex items-center gap-1.5 text-sm"><Users class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Vendedor</label>
          <Select2Ajax
            v-model="vendedorId"
            class="w-full"
            url="/usuarios/select2"
            placeholder="Selecione o vendedor"
            allow-clear
          />
        </div>

        <div class="md:col-span-6">
          <label class="mb-1 flex items-center gap-1.5 text-sm"><Wallet class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Caixa</label>
          <Select2Ajax
            v-model="caixaId"
            class="w-full"
            url="/vendas/filtros/select2"
            :params="[{ key: 'kind', value: 'caixa' }]"
            placeholder="Selecione o caixa"
            allow-clear
          />
        </div>

        <div class="md:col-span-6">
          <label class="mb-1 flex items-center gap-1.5 text-sm"><Package class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Produto</label>
          <Select2Ajax
            v-model="produtoId"
            class="w-full"
            url="/produtos/select2"
            placeholder="Selecione o produto"
            allow-clear
          />
        </div>

        <div class="md:col-span-6">
          <label class="mb-1 flex items-center gap-1.5 text-sm"><Wrench class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Serviço</label>
          <Select2Ajax
            v-model="servicoId"
            class="w-full"
            url="/servicos/select2"
            placeholder="Selecione o serviço"
            allow-clear
          />
        </div>

        <div class="md:col-span-6">
          <label class="mb-1 flex items-center gap-1.5 text-sm"><BadgePercent class="hidden h-3.5 w-3.5 text-muted-foreground md:inline-flex" aria-hidden="true" />Desconto</label>
          <Select2Ajax
            v-model="desconto"
            class="w-full"
            url="/vendas/filtros/select2"
            :params="[{ key: 'kind', value: 'desconto' }]"
            placeholder="Selecione a regra de desconto"
            allow-clear
          />
        </div>

        <div class="md:col-span-12 flex flex-wrap justify-end gap-2 text-end">
          <Button variant="outline" @click="limparFiltro">
            Limpar
          </Button>
          <Button class="text-white" :disabled="periodoIncompleto" @click="aplicarFiltro">
            <Funnel />
            Filtrar
          </Button>
        </div>
      </div>
    </div>
  </ModalView>
</template>
