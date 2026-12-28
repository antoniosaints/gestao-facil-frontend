<script setup lang="ts">
import { AppTooltip } from '@/components/ui/tooltip'
import FilterCount from '@/components/formulario/FilterCount.vue'

import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'
import { countActiveFilters } from '@/utils/filterFeedback'

import ModalView from '@/components/formulario/ModalView.vue'
import { Card, CardHeader } from '@/components/ui/card'
import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import DataTable from '@/components/tabela/DataTable.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { loadServerTableState } from '@/composables/serverTableState'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { useContasFinanceirasStore } from '@/stores/lancamentos/useContasFinanceiras'
import { useUiStore } from '@/stores/ui/uiStore'
import type {
  ContaFinanceiraDetalhesResponse,
  FiltroStatusFinanceiro,
  FiltroTipoFinanceiro,
} from '@/types/schemas'
import { resolveFileUrl } from '@/utils/fileUrl'
import { isAxiosError } from 'axios'
import { endOfMonth, isValid, parseISO, startOfMonth } from 'date-fns'
import {
  ArrowLeft,
  ArrowRightLeft,
  CircleDollarSign,
  CalendarDays,
  Filter,
  LayoutDashboard,
  ListChecks,
  Loader2,
  Pencil,
  RotateCw,
  Wallet,
} from 'lucide-vue-next'
import { computed, reactive, ref, useId, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import ModalAjusteSaldoConta from './ModalAjusteSaldoConta.vue'
import ModalConta from './ModalConta.vue'
import ModalTransferenciaConta from './ModalTransferenciaConta.vue'
import { columnsMovimentacoesConta } from './tabela/columnDefMovimentacoes'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import ContaFinanceiraResumo from './partials/ContaFinanceiraResumo.vue'
import ContaFinanceiraPerfilSidebar from './partials/ContaFinanceiraPerfilSidebar.vue'

type FiltroStatusParcela = Exclude<FiltroStatusFinanceiro, 'PARCIAL'>

const displayTab = ref('resumo')
const heroGradientId = `account-hero-${useId()}`
const route = useRoute()
const uiStore = useUiStore()
const store = useContasFinanceirasStore()
const contaId = computed(() => {
  const id = Number(route.params.id)
  return Number.isSafeInteger(id) && id > 0 ? id : null
})
const chaveTabela = computed(() => 'financeiro-conta-detalhes-' + contaId.value)

const loading = ref(false)
const erro = ref('')
const openTransferModal = ref(false)
const openAjusteModal = ref(false)
const openFiltros = ref(false)
const rascunhoFiltros = reactive<{
  periodo: Date[] | null
  tipo: FiltroTipoFinanceiro
  status: FiltroStatusParcela
}>({ periodo: null, tipo: 'TODOS', status: 'TODOS' })
const detalhes = ref<ContaFinanceiraDetalhesResponse | null>(null)
const filtroPeriodo = ref<Date[] | null>(null)
const filtroTipo = ref<FiltroTipoFinanceiro>('TODOS')
const filtroStatus = ref<FiltroStatusParcela>('TODOS')
const limparBusca = ref(0)
const filtrosTabela = reactive({
  inicio: '',
  fim: '',
  tipo: 'TODOS',
  status: 'TODOS',
  update: false,
})
let ultimaConsulta = 0

const conta = computed(() => detalhes.value?.conta ?? null)
const resumo = computed(() => detalhes.value?.resumo ?? null)
const podeEditar = computed(() => uiStore.permissoes.financeiro.editar)

function periodoPadrao(): [Date, Date] {
  const hoje = new Date()
  return [startOfMonth(hoje), endOfMonth(hoje)]
}

const filtrosTransferencia = computed(() => {
  const [inicioPadrao, fimPadrao] = periodoPadrao()
  return {
    inicio: filtroPeriodo.value?.[0] ?? inicioPadrao,
    fim: filtroPeriodo.value?.[1] ?? filtroPeriodo.value?.[0] ?? fimPadrao,
    tipo: filtroTipo.value,
    status: filtroStatus.value,
  }
})

const periodoLabel = computed(() => {
  const { inicio, fim } = filtrosTransferencia.value
  return `${inicio.toLocaleDateString('pt-BR')} a ${fim.toLocaleDateString('pt-BR')}`
})

function resetFiltros() {
  filtroPeriodo.value = periodoPadrao()
  filtroTipo.value = 'TODOS'
  filtroStatus.value = 'TODOS'
  limparBusca.value++
}

function abrirFiltros() {
  rascunhoFiltros.periodo = filtroPeriodo.value ? [...filtroPeriodo.value] : null
  rascunhoFiltros.tipo = filtroTipo.value
  rascunhoFiltros.status = filtroStatus.value
  openFiltros.value = true
}

function aplicarFiltros() {
  filtroPeriodo.value = rascunhoFiltros.periodo ? [...rascunhoFiltros.periodo] : periodoPadrao()
  filtroTipo.value = rascunhoFiltros.tipo
  filtroStatus.value = rascunhoFiltros.status
  openFiltros.value = false
}

async function carregarDetalhes() {
  const consulta = ++ultimaConsulta
  const id = contaId.value
  if (!id) {
    erro.value = 'Conta financeira inválida.'
    loading.value = false
    return
  }

  loading.value = true
  erro.value = ''
  const { inicio, fim, tipo, status } = filtrosTransferencia.value
  const filtros = { inicio: inicio.toISOString(), fim: fim.toISOString(), tipo, status }
  Object.assign(filtrosTabela, filtros, { update: !filtrosTabela.update })

  try {
    const response = await LancamentosRepository.getContaFinanceiraDetalhes(id, filtros)
    if (consulta === ultimaConsulta) detalhes.value = response.data
  } catch (error) {
    if (consulta !== ultimaConsulta) return
    erro.value =
      isAxiosError(error) && error.response?.status === 404
        ? 'Conta financeira não encontrada.'
        : 'Não foi possível carregar os detalhes da conta.'
  } finally {
    if (consulta === ultimaConsulta) loading.value = false
  }
}

async function aposAlteracao() {
  store.updateTable()
  await carregarDetalhes()
}

watch(
  contaId,
  () => {
    detalhes.value = null
    displayTab.value = 'resumo'
    openAjusteModal.value = false
    openTransferModal.value = false
    store.openModal = false
    openFiltros.value = false
    resetFiltros()

    const salvo = loadServerTableState(chaveTabela.value)?.filters
    if (!salvo) return
    if (typeof salvo.inicio === 'string' && typeof salvo.fim === 'string') {
      const inicio = parseISO(salvo.inicio)
      const fim = parseISO(salvo.fim)
      if (isValid(inicio) && isValid(fim) && inicio <= fim) filtroPeriodo.value = [inicio, fim]
    }
    if (salvo.tipo === 'RECEITA' || salvo.tipo === 'DESPESA') filtroTipo.value = salvo.tipo
    if (salvo.status === 'PAGO' || salvo.status === 'PENDENTE' || salvo.status === 'ATRASADO') {
      filtroStatus.value = salvo.status
    }
  },
  { immediate: true },
)

watch([contaId, filtrosTransferencia], carregarDetalhes, { immediate: true })

const filterFeedback = provideFilterFeedback({
  filters: () => filtrosTabela,
  clear: () => {
    resetFiltros()
  },
  count: () =>
    countActiveFilters(filtrosTabela, ['inicio', 'fim']) +
    Number(
      Boolean(filtroPeriodo.value?.length) &&
        (filtroPeriodo.value?.[0]?.getTime() !== periodoPadrao()[0].getTime() ||
          filtroPeriodo.value?.[1]?.getTime() !== periodoPadrao()[1].getTime()),
    ),
})
</script>

<template>
  <div class="account-profile operations-workspace min-w-0 space-y-4 pb-8">
    <Tabs v-model="displayTab" class="min-w-0 space-y-4">
      <Card class="account-hero relative isolate overflow-hidden rounded-2xl">
        <svg
          viewBox="0 0 1000 180"
          preserveAspectRatio="none"
          class="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden h-full w-3/4 opacity-80 md:block"
          aria-hidden="true"
        >
          <defs>
            <linearGradient :id="heroGradientId" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stop-color="currentColor" stop-opacity="0" />
              <stop offset="0.5" stop-color="currentColor" stop-opacity="0.35" />
              <stop offset="1" stop-color="currentColor" stop-opacity="0.03" />
            </linearGradient>
          </defs>
          <path
            d="M280 180 C360 176 368 62 468 54 C550 45 597 149 697 136 C797 123 798 8 885 0 H1000 V180 Z"
            :fill="`url(#${heroGradientId})`"
          />
          <path
            d="M280 180 C360 176 368 62 468 54 C550 45 597 149 697 136 C797 123 798 8 885 0 M470 180 C543 130 563 20 674 0"
            fill="none"
            stroke="currentColor"
            stroke-opacity="0.5"
            stroke-width="1"
          />
        </svg>
        <CardHeader
          class="flex flex-col gap-4 space-y-0 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5"
        >
          <div class="flex min-w-0 items-center gap-4 sm:gap-5">
            <div
              class="account-avatar flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary text-primary-foreground sm:size-[4.75rem]"
            >
              <img
                v-if="conta?.icone"
                :src="resolveFileUrl(conta.icone, { fallback: '/imgs/logo.png' })"
                alt=""
                class="size-full object-cover"
              />
              <Wallet v-else class="size-8" aria-hidden="true" />
            </div>
            <div class="min-w-0">
              <h1
                class="break-words text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-[1.75rem]"
              >
                {{ conta?.nome || 'Detalhes da conta' }}
              </h1>
              <div class="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="secondary">Conta financeira</Badge
                ><Badge v-if="conta" variant="outline" class="gap-1 text-muted-foreground"
                  ><span class="size-1.5 rounded-full bg-current" />{{
                    conta.ignorarNosCalculos ? 'Visão individual' : 'Cálculos gerais'
                  }}</Badge
                >
              </div>
              <p class="mt-1 text-xs text-muted-foreground">
                {{ conta?.Uid || (conta ? `Conta #${conta.id}` : 'Saldo e movimentações') }}
              </p>
            </div>
          </div>
          <div class="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
            <Button as-child variant="outline" class="bg-background/70"
              ><RouterLink :to="{ name: 'financeiro-contas' }"
                ><ArrowLeft class="size-4" />Voltar</RouterLink
              ></Button
            >
            <AppTooltip text="Atualizar dados da conta">
              <Button
                type="button"
                variant="outline"
                size="icon"
                class="bg-background/70"
                :disabled="loading || !contaId"
                aria-label="Atualizar dados da conta"
                @click="carregarDetalhes"
                ><RotateCw class="size-4" :class="{ 'motion-safe:animate-spin': loading }"
              /></Button>
            </AppTooltip>
            <Button v-if="conta && podeEditar" type="button" @click="store.openUpdate(conta)"
              ><Pencil class="size-4" />Editar conta</Button
            >
          </div>
        </CardHeader>
        <div
          v-if="conta"
          class="flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-border/60 px-4 py-3 sm:px-5"
        >
          <div class="max-w-full overflow-x-auto overflow-y-hidden pb-1">
            <TabsList
              aria-label="Detalhes da conta financeira"
              class="flex h-auto w-max min-w-max max-w-none flex-row gap-1 overflow-visible rounded-md border p-1"
            >
              <TabsTrigger value="resumo" class="gap-2"
                ><LayoutDashboard class="size-4" />Resumo</TabsTrigger
              >
              <TabsTrigger value="movimentacoes" class="gap-2"
                ><ListChecks class="size-4" />Movimentações</TabsTrigger
              >
            </TabsList>
          </div>
          <div
            v-if="podeEditar"
            class="account-quick-actions flex flex-wrap items-center gap-2"
            aria-label="Ações da conta"
          >
            <Button type="button" @click="openAjusteModal = true"
              ><CircleDollarSign class="size-4" />Ajustar saldo</Button
            >
            <Button type="button" variant="outline" @click="openTransferModal = true"
              ><ArrowRightLeft class="size-4" />Transferir entre contas</Button
            >
          </div>
        </div>
      </Card>

      <Alert v-if="erro" variant="destructive"
        ><AlertTitle>{{ erro }}</AlertTitle
        ><AlertDescription v-if="contaId"
          ><Button variant="outline" size="sm" class="mt-2" @click="carregarDetalhes"
            >Tentar novamente</Button
          ></AlertDescription
        ></Alert
      >
      <div
        v-if="loading && !conta"
        role="status"
        class="flex items-center gap-2 rounded-xl border bg-card p-4 text-sm"
      >
        <Loader2 class="size-4 animate-spin" />Carregando conta financeira…
      </div>

      <div
        v-if="conta"
        class="grid min-w-0 grid-cols-1 items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_300px]"
      >
        <div class="min-w-0 space-y-4">
          <div
            class="flex min-w-0 flex-wrap items-center justify-between gap-3"
            aria-label="Filtros da conta financeira"
          >
            <p class="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
              <Loader2
                v-if="loading"
                class="size-3.5 shrink-0 animate-spin"
                aria-label="Atualizando resumo"
              />
              <CalendarDays v-else class="size-4 shrink-0" aria-hidden="true" />
              <span>Vencimento: {{ periodoLabel }}</span>
            </p>
            <div class="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                class="relative overflow-visible"
                aria-label="Filtrar conta financeira"
                @click="abrirFiltros"
              >
                <Filter class="size-4" />Filtros<FilterCount :count="filterFeedback.count.value" />
              </Button>
              <ActiveFilterStatus
                :count="filterFeedback.count.value"
                @clear="filterFeedback.clear"
              />
            </div>
          </div>
          <TabsContent value="resumo" class="mt-0 space-y-4">
            <ContaFinanceiraResumo
              v-if="resumo"
              :resumo="resumo"
              :periodo="periodoLabel"
              @ver-movimentacoes="displayTab = 'movimentacoes'"
            />
          </TabsContent>
          <TabsContent value="movimentacoes" class="mt-0 min-w-0">
            <section class="min-w-0" aria-label="Movimentações da conta">
              <DataTable
                feedback="subtle"
                :key="conta.id"
                :state-key="chaveTabela"
                :columns="columnsMovimentacoesConta"
                :api="'/lancamentos/contas/' + conta.id + '/detalhes?tabela=true'"
                :filters="filtrosTabela"
                :clear-search-token="limparBusca"
                search-placeholder="Buscar movimentações…"
                empty-title="Nenhuma movimentação encontrada"
                empty-description="Revise o período, os filtros ou a busca desta conta."
              />
            </section>
          </TabsContent>
        </div>
        <ContaFinanceiraPerfilSidebar
          :conta="conta"
          :resumo="resumo"
          :pode-editar="podeEditar"
          :suporte-ativo="store.suporteAtivo"
          @editar="store.openUpdate(conta)"
          @calculos="store.openUpdate(conta, true)"
        />
      </div>
    </Tabs>
    <ModalView
      v-model:open="openFiltros"
      title="Filtros da conta financeira"
      description="Filtre o resumo e as movimentações desta conta."
      size="lg"
      mobile-variant="dialog"
    >
      <form
        id="filtros-conta-financeira"
        class="grid min-w-0 gap-4 px-4 sm:grid-cols-2"
        @submit.prevent="aplicarFiltros"
      >
        <div class="min-w-0 space-y-2 sm:col-span-2">
          <Label for="contaPeriodo">Período por vencimento</Label>
          <Calendarpicker id="contaPeriodo" v-model="rascunhoFiltros.periodo" :range="true" />
        </div>
        <div class="min-w-0 space-y-2">
          <Label for="contaTipo">Tipo</Label>
          <Select v-model="rascunhoFiltros.tipo"
            ><SelectTrigger id="contaTipo"><SelectValue /></SelectTrigger
            ><SelectContent
              ><SelectItem value="TODOS">Todos</SelectItem
              ><SelectItem value="RECEITA">Entradas</SelectItem
              ><SelectItem value="DESPESA">Saídas</SelectItem></SelectContent
            ></Select
          >
        </div>
        <div class="min-w-0 space-y-2">
          <Label for="contaStatus">Status</Label>
          <Select v-model="rascunhoFiltros.status"
            ><SelectTrigger id="contaStatus"><SelectValue /></SelectTrigger
            ><SelectContent
              ><SelectItem value="TODOS">Todos</SelectItem
              ><SelectItem value="PAGO">Pagos</SelectItem
              ><SelectItem value="PENDENTE">Pendentes</SelectItem
              ><SelectItem value="ATRASADO">Atrasados</SelectItem></SelectContent
            ></Select
          >
        </div>
      </form>
      <template #footer
        ><div class="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" @click="openFiltros = false">Cancelar</Button
          ><Button type="submit" form="filtros-conta-financeira"
            ><Filter class="size-4" />Aplicar filtros</Button
          >
        </div></template
      >
    </ModalView>
    <ModalConta
      v-model:open="store.openModal"
      :conta="store.selectedConta"
      :somente-calculos="store.somenteCalculos"
      @saved="aposAlteracao"
    />
    <ModalTransferenciaConta
      v-model:open="openTransferModal"
      :conta-origem="conta"
      :filtros="filtrosTransferencia"
      @completed="aposAlteracao"
    />
    <ModalAjusteSaldoConta
      v-model:open="openAjusteModal"
      :conta="conta"
      @completed="aposAlteracao"
    />
  </div>
</template>

<style scoped>
.account-hero {
  border-color: hsl(var(--primary) / 0.35);
  background:
    radial-gradient(ellipse at 70% 115%, hsl(var(--primary) / 0.18), transparent 62%),
    linear-gradient(120deg, hsl(var(--card)), hsl(var(--background)));
  box-shadow: none;
}
.account-hero > svg {
  color: hsl(var(--primary));
}
.account-avatar {
  box-shadow: none;
}
.account-profile :deep(.account-detail-card) {
  background: linear-gradient(145deg, hsl(var(--card)), hsl(var(--primary) / 0.035));
  border-color: hsl(var(--border) / 0.85);
  box-shadow: none;
}
@media (max-width: 767px) {
  .account-quick-actions :deep(button) {
    min-height: 44px;
  }
}
</style>
