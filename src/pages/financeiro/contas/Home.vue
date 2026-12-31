<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import CompactMetricCard from '@/components/dashboard/CompactMetricCard.vue'
import CompactMetricRow from '@/components/dashboard/CompactMetricRow.vue'
import type { ListingOverviewCard } from '@/components/dashboard/listingOverview'
import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'

import { includesSearchText } from '@/utils/searchText'

import { computed, onMounted, ref, watch } from 'vue'
import {
  BadgePlus,
  BadgeQuestionMark,
  Loader,
  RefreshCcw,
  RotateCw,
  Search,
  Wallet,
  X,
} from 'lucide-vue-next'
import { useToast } from 'vue-toastification'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { useUiStore } from '@/stores/ui/uiStore'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import ModalView from '@/components/formulario/ModalView.vue'
import MobileBottomBar from '@/components/mobile/MobileBottomBar.vue'
import type { ContasFinanceiro } from '@/types/schemas'
import ModalConta from './ModalConta.vue'
import ContaActions from './tabela/Actions.vue'
import { RouterLink } from 'vue-router'
import Tabela from './tabela/Tabela.vue'
import PrevisaoMes from './PrevisaoMes.vue'
import { useContasFinanceirasStore } from '@/stores/lancamentos/useContasFinanceiras'
import { useSocketEvent } from '@/composables/useSocketEvent'
import { formatCurrencyBR } from '@/utils/formatters'
import { resolveFileUrl } from '@/utils/fileUrl'
import { financialDateKey, formatFinancialMonth } from '@/utils/financialDate'

const uiStore = useUiStore()
const store = useContasFinanceirasStore()
const toast = useToast()

const contas = ref<ContasFinanceiro[]>([])
const loading = ref(false)
const hasLoaded = ref(false)
const loadedMonth = ref('')
let latestRequest = 0
const search = ref('')
const showSearchModal = ref(false)

const overviewCards = computed<ListingOverviewCard[]>(() => {
  const consideradas = contas.value.filter((c) => !c.ignorarNosCalculos)
  const excluidas = contas.value.length - consideradas.length
  const soma = (campo: 'saldoAtual' | 'saldoInicial' | 'saldoPrevisto') =>
    consideradas.reduce(
      (total, conta) => total + Math.round(Number(conta[campo] ?? conta.saldoInicial ?? 0) * 100),
      0,
    ) / 100
  const positivas = consideradas.filter(
    (c) => Number(c.saldoAtual ?? c.saldoInicial ?? 0) > 0,
  ).length
  const negativas = consideradas.filter(
    (c) => Number(c.saldoAtual ?? c.saldoInicial ?? 0) < 0,
  ).length
  return [
    {
      label: 'Saldo atual',
      value: formatCurrencyBR(soma('saldoAtual')),
      description: 'Contas incluídas nos cálculos gerais',
      chart: {
        type: 'bar',
        tone: 'blue',
        values: [positivas, consideradas.length - positivas - negativas, negativas],
        labels: ['Saldo positivo', 'Saldo zerado', 'Saldo negativo'],
        description: 'Contas incluídas por situação do saldo',
      },
    },
    {
      label: 'Saldo previsto',
      value: loadedMonth.value === store.filters.previsaoMes && consideradas.every((c) => c.saldoPrevisto != null)
        ? formatCurrencyBR(soma('saldoPrevisto')) : '—',
      description: `Em aberto · ${formatFinancialMonth(store.filters.previsaoMes, 'numeric')}`,
    },
    {
      label: 'Saldo inicial',
      value: formatCurrencyBR(soma('saldoInicial')),
      description: 'Contas incluídas nos cálculos gerais',
    },
    {
      label: 'Contas cadastradas',
      value: contas.value.length.toLocaleString('pt-BR'),
      description: `${consideradas.length} nos cálculos gerais`,
      chart: {
        type: 'bar',
        tone: 'blue',
        values: [consideradas.length, excluidas],
        labels: ['Incluídas', 'Fora dos cálculos'],
        description: 'Contas por participação nos cálculos',
        highlight: 0,
      },
    },
    {
      label: 'Fora dos cálculos',
      value: excluidas.toLocaleString('pt-BR'),
      description: 'Não compõem os saldos do resumo',
      chart: {
        type: 'bar',
        tone: 'amber',
        values: [consideradas.length, excluidas],
        labels: ['Incluídas', 'Fora dos cálculos'],
        description: 'Contas por participação nos cálculos',
        highlight: 1,
      },
    },
  ]
})

const contasFiltradas = computed(() => {
  const term = search.value.trim().toLowerCase()
  if (!term) return contas.value

  return contas.value.filter((item) =>
    includesSearchText(`${item.nome} ${item.id} ${item.Uid || ''}`, term),
  )
})

async function loadContas() {
  const requestId = ++latestRequest
  const mes = store.filters.previsaoMes
  try {
    loading.value = true
    const response = await LancamentosRepository.listarContas(mes)
    if (requestId !== latestRequest) return
    contas.value = (response.data ?? []).map((item: ContasFinanceiro) => ({
      id: Number(item.id),
      Uid: item.Uid,
      nome: item.nome,
      icone: item.icone ?? null,
      corDestaque: item.corDestaque ?? null,
      saldoInicial: item.saldoInicial ?? 0,
      saldoAtual: item.saldoAtual ?? item.saldoInicial ?? 0,
      saldoPrevisto: item.saldoPrevisto,
      previsaoMes: item.previsaoMes,
      entradasPendentesMes: item.entradasPendentesMes,
      saidasPendentesMes: item.saidasPendentesMes,
      ignorarNosCalculos: item.ignorarNosCalculos,
    }))
    hasLoaded.value = true
    loadedMonth.value = mes
  } catch (error) {
    if (requestId !== latestRequest) return
    console.log(error)
    toast.error('Erro ao carregar as contas')
  } finally {
    if (requestId === latestRequest) loading.value = false
  }
}

function handleSaved() {
  store.updateTable()
}

function applySearch() {
  showSearchModal.value = false
}

function clearSearch() {
  search.value = ''
  showSearchModal.value = false
}

watch(
  () => [store.filters.update, store.filters.previsaoMes],
  () => {
    loadContas()
  },
)

useSocketEvent('financeiro:updated', () => {
  loadContas()
})

onMounted(() => {
  // A referência mensal começa no mês financeiro atual ao entrar na tela.
  const mesAtual = financialDateKey().slice(0, 7)
  if (store.filters.previsaoMes !== mesAtual) store.filters.previsaoMes = mesAtual
  else void loadContas()
})

const filterFeedback = provideFilterFeedback({
  filters: () => store.filters,
  ignore: ['previsaoMes'],
  clear: () => {
    clearSearch()
    store.updateTable()
  },
  search: search,
})
</script>

<template>
  <div class="operations-workspace space-y-4">
    <div class="flex flex-col justify-between gap-2 md:flex-row">
      <div>
        <h2 class="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Wallet class="h-6 w-6 text-primary dark:text-white" :stroke-width="2.5" />
          Contas financeiras
        </h2>
        <p class="text-sm text-muted-foreground">
          Gerencie as contas usadas para movimentação e pagamento
        </p>
      </div>
      <div class="hidden items-center justify-between gap-2 md:flex">
        <button
          v-if="uiStore.permissoes.financeiro.criar"
          @click="store.openSave"
          class="flex items-center gap-1 rounded-md bg-primary px-2 py-1.5 text-sm text-white"
        >
          <BadgePlus class="inline-flex h-5 w-5" />
          <span class="hidden md:inline">Nova conta</span>
        </button>
        <button
          @click="store.updateTable"
          class="rounded-md border border-border bg-background px-2 py-1.5 text-sm"
        >
          <RotateCw class="h-5 w-5" />
        </button>
      </div>
    </div>

    <CompactMetricRow
      title="Indicadores de contas financeiras"
      description="Saldos das contas operacionais incluídas nos cálculos gerais e quantidade de todas as contas, independentes da busca e da paginação."
    >
      <CompactMetricCard
        v-for="card in overviewCards"
        :key="card.label"
        :label="card.label"
        :value="hasLoaded ? card.value : '—'"
        :description="card.description"
        :chart="card.chart"
        :loading="loading && !hasLoaded"
      />
    </CompactMetricRow>

    <p class="text-xs text-muted-foreground">
      Previsão de {{ formatFinancialMonth(store.filters.previsaoMes) }}: saldo atual + receitas em aberto − despesas em aberto com vencimento no mês, incluindo as vencidas.
    </p>

    <div v-if="!uiStore.isMobile" class="hidden rounded-lg md:block">
      <ActiveFilterStatus :count="filterFeedback.count.value" @clear="filterFeedback.clear" />
      <Tabela />
    </div>

    <div v-else class="flex max-h-[calc(100vh-13rem)] flex-col gap-2 overflow-auto md:max-h-full">
      <div class="flex min-w-0 items-center gap-2">
        <Input v-model="search" type="search" aria-label="Buscar contas" placeholder="Buscar conta..." class="min-w-0 flex-1" />
        <div class="w-48 min-w-0 shrink-0"><PrevisaoMes /></div>
      </div>
      <div class="text-xs text-muted-foreground">
        {{ contasFiltradas.length }} conta(s) encontrada(s)
      </div>

      <div v-if="loading && !contasFiltradas.length" class="rounded-2xl border border-border p-6">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Loader class="h-6 w-6 animate-spin text-info" />
            </EmptyMedia>
            <EmptyTitle>Carregando...</EmptyTitle>
            <EmptyDescription>Buscando contas financeiras cadastradas.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>

      <div v-else class="flex flex-col gap-2">
        <div
          v-if="!loading && !contasFiltradas.length"
          class="rounded-2xl border border-border p-6"
        >
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BadgeQuestionMark />
              </EmptyMedia>
              <EmptyTitle>Nenhuma conta encontrada</EmptyTitle>
              <EmptyDescription
                >Cadastre contas para usar nos lançamentos e pagamentos.</EmptyDescription
              >
            </EmptyHeader>
          </Empty>
        </div>

        <article
          v-for="item in contasFiltradas"
          :key="item.id"
          class="rounded-2xl border border-border bg-card p-4 shadow-sm"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-start gap-3">
              <div
                class="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border"
                :style="{
                  backgroundColor: `${item.corDestaque || '#2563EB'}14`,
                  borderColor: item.corDestaque || undefined,
                }"
              >
                <img
                  v-if="item.icone"
                  :src="resolveFileUrl(item.icone, { fallback: '/imgs/logo.png' })"
                  alt="Ícone da conta"
                  class="h-full w-full object-cover"
                />
                <Wallet v-else class="h-5 w-5" :style="{ color: item.corDestaque || '#2563EB' }" />
              </div>
              <div>
                <div class="text-sm font-semibold text-foreground">
                  {{ item.Uid || `#${item.id}` }}
                </div>
                <div class="text-sm font-medium text-foreground">{{ item.nome }}</div>
                <div class="text-xs text-muted-foreground">
                  Saldo inicial: {{ privateCurrency(Number(item.saldoInicial || 0)) }}
                </div>
              </div>
            </div>
            <div v-if="item.ignorarNosCalculos" class="text-right text-xs text-muted-foreground">
              Fora dos cálculos gerais
            </div>
          </div>
          <div
            class="mt-3 text-sm font-semibold"
            :class="Number(item.saldoAtual || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'"
          >
            Saldo atual: {{ privateCurrency(Number(item.saldoAtual || 0)) }}
          </div>
          <div class="text-xs text-muted-foreground">
            <span class="font-medium text-foreground">Saldo previsto: {{ item.previsaoMes === store.filters.previsaoMes && item.saldoPrevisto != null ? privateCurrency(Number(item.saldoPrevisto)) : '—' }}</span>
            <span class="block">A receber no mês: {{ item.previsaoMes === store.filters.previsaoMes ? privateCurrency(Number(item.entradasPendentesMes ?? 0)) : '—' }} · A pagar: {{ item.previsaoMes === store.filters.previsaoMes ? privateCurrency(Number(item.saidasPendentesMes ?? 0)) : '—' }}</span>
          </div>
          <div class="text-xs text-muted-foreground">
            Use os detalhes para acompanhar entradas, saídas e pendências da conta.
          </div>
          <div class="mt-3 flex items-center justify-between gap-2">
            <Button
              v-if="item.id && uiStore.permissoes.financeiro.visualizar"
              as-child
              size="sm"
              variant="outline"
            >
              <RouterLink :to="{ name: 'financeiro-conta-detalhes', params: { id: item.id } }">
                Detalhes
              </RouterLink>
            </Button>
            <ContaActions :data="item" />
          </div>
        </article>
      </div>
    </div>

    <ModalView
      content-class="operations-dialog"
      v-model:open="showSearchModal"
      title="Buscar contas"
      description="Encontre uma conta pelo nome ou identificador."
      mobile-variant="dialog"
    >
      <div class="space-y-3 px-4">
        <Input
          v-model="search"
          type="search"
          placeholder="Buscar conta..."
          @keyup.enter="applySearch"
        />
        <div class="flex gap-2">
          <Button variant="outline" class="flex-1" @click="clearSearch">Limpar</Button>
          <Button class="flex-1" @click="applySearch">Buscar</Button>
        </div>
      </div>
    </ModalView>

    <MobileBottomBar v-if="uiStore.isMobile">
      <button
        type="button"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
        @click="showSearchModal = true"
      >
        <Search class="h-5 w-5" />
        <span class="text-xs">Busca</span>
      </button>
      <button
        type="button"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
        @click="clearSearch"
      >
        <X class="h-5 w-5" />
        <span class="text-xs">Limpar</span>
      </button>
      <button
        v-if="uiStore.permissoes.financeiro.criar"
        type="button"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
        @click="store.openSave"
      >
        <BadgePlus class="h-5 w-5" />
        <span class="text-xs">Nova</span>
      </button>
      <button
        type="button"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
        @click="loadContas"
      >
        <RefreshCcw class="h-5 w-5" />
        <span class="text-xs">Atualizar</span>
      </button>
    </MobileBottomBar>

    <ModalConta
      v-model:open="store.openModal"
      :conta="store.selectedConta"
      :somente-calculos="store.somenteCalculos"
      @saved="handleSaved"
    />
  </div>
</template>
