<script setup lang="ts">
import { maskMonetaryText, formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { onMounted, ref, shallowRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowLeft, ArrowRight, Search } from 'lucide-vue-next'
import { useListingContext } from '@/composables/useListingContext'
import { useMobileFilterFeedback } from '@/composables/useFilterFeedback'
import { useViewRequest } from '@/composables/useViewRequest'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import http from '@/utils/axios'

import { formatFinancialDate } from '@/utils/financialDate'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import ParcelaBadge from './ParcelaBadge.vue'
import EntityLink from '@/components/navigation/EntityLink.vue'
import MobileBottomBar from '@/components/mobile/MobileBottomBar.vue'
import ModalView from '@/components/formulario/ModalView.vue'
import RefreshFeedback from '@/components/feedback/RefreshFeedback.vue'
import ListLoadingState from '@/components/feedback/ListLoadingState.vue'
import ResumoPagina from '../tabela/ResumoPagina.vue'
import Actions from './Actions.vue'
import Selecao from './Selecao.vue'
import ClienteNome from '../components/ClienteNome.vue'
import CartaoVinculadoIndicador from '../components/CartaoVinculadoIndicador.vue'
import { getParcelaStatusBadge } from '../tabela/statusBadge'
import BulkActions from './BulkActions.vue'
import { useParcelasLote } from './useParcelasLote'
useParcelasLote()
import { lancamentoLink, parcelaLabel, type ParcelaListing } from './columns'

const listing = useListingContext(useLancamentosStore())
const rows = shallowRef<ParcelaListing[]>([])
const currentPage = ref(1)
const totalPages = ref(1)
const total = ref(0)
const requestedPage = ref(1)
const searchQuery = ref(listing.tableSearch.value)
const showSearch = ref(false)
const { loading, error, hasLoaded, run } = useViewRequest()
const emit = defineEmits<{ 'loading-change': [loading: boolean] }>()
watch(loading, (value) => emit('loading-change', value), { immediate: true })
useMobileFilterFeedback(searchQuery)

async function load(page = 1) {
  listing.setTableSearch(searchQuery.value)
  requestedPage.value = page
  const success = await run(
    async (signal) => {
      const params = {
        ...listing.filters,
        search: searchQuery.value,
        page,
        pageSize: 10,
        sortBy: 'vencimento',
        order: 'asc',
      }
      let response = await http.get('/lancamentos/parcelas/tabela', { signal, params })
      const lastPage = Math.max(1, response.data.totalPages)
      if (page > lastPage)
        response = await http.get('/lancamentos/parcelas/tabela', {
          signal,
          params: { ...params, page: lastPage },
        })
      return response.data
    },
    (data) => {
      rows.value = data.data
      currentPage.value = data.page
      requestedPage.value = data.page
      totalPages.value = Math.max(1, data.totalPages)
      total.value = data.total
    },
  )
  if (success) showSearch.value = false
}
watch(
  () => listing.filters.update,
  () => load(),
)
watch(
  () => listing.clearSearchToken.value,
  () => {
    searchQuery.value = ''
  },
)
onMounted(() => load())
</script>

<template>
  <div class="operations-workspace space-y-2 pb-24">
    <RefreshFeedback
      :reserve-space="false"
      :loading="loading"
      :error="error"
      :has-data="hasLoaded"
      @retry="load(requestedPage)"
    />
    <ListLoadingState v-if="loading && !hasLoaded" />
    <div v-else class="space-y-2" :aria-busy="loading">
      <BulkActions :rows="rows" />
      <label
        v-if="rows.length"
        class="flex items-center gap-2 px-1 py-2 text-xs text-muted-foreground"
        ><Selecao :get-rows="() => rows" :disabled="loading" />Selecionar parcelas desta
        página</label
      >
      <p
        v-if="!error && !loading && !rows.length"
        class="rounded-lg border bg-card p-8 text-center text-muted-foreground"
      >
        Nenhuma parcela encontrada.
      </p>
      <article
        v-for="row in rows"
        :key="row.id"
        class="operation-card space-y-2 rounded-2xl border bg-card p-3"
      >
        <div class="flex items-start justify-between gap-2">
          <Selecao :data="row" :disabled="loading" class="mt-1 shrink-0" />
          <div class="min-w-0 flex-1">
            <div class="flex min-w-0 items-center gap-2">
              <RouterLink
                :to="lancamentoLink(row)"
                class="break-words text-sm font-semibold hover:text-primary"
                >{{ maskMonetaryText(row.descricao) }}</RouterLink
              >
              <CartaoVinculadoIndicador :parcelas="[row]" />
            </div>
            <ClienteNome :cliente="row.cliente" />
            <p class="text-xs text-muted-foreground">
              {{ parcelaLabel(row) }} <span v-if="row.ignorado">· Ignorada nos cálculos</span>
            </p>
          </div>
          <Actions :data="row" />
        </div>
        <p v-if="row.descricaoParcela" class="break-words text-xs text-muted-foreground">
          {{ row.descricaoParcela }}
        </p>
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <EntityLink kind="categoria" :record-id="row.categoriaId" :label="row.categoria.nome" />
          <ParcelaBadge kind="tipo" :tipo="row.tipo" :status="row.status" :modalidade="row.modalidade" />
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p
            class="text-base font-semibold tabular-nums"
            :class="
              row.tipo === 'RECEITA'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            "
          >
            {{ privateCurrency(Number(row.valor)) }}
          </p>
          <ParcelaBadge kind="status" :tipo="row.tipo" :status="getParcelaStatusBadge(row).status" />
        </div>
        <dl class="grid grid-cols-2 gap-2 text-xs">
          <div>
            <dt class="text-muted-foreground">Vencimento</dt>
            <dd>{{ formatFinancialDate(row.vencimento) }}</dd>
          </div>
          <div>
            <dt class="text-muted-foreground">Quitação</dt>
            <dd>{{ row.dataPagamento ? formatFinancialDate(row.dataPagamento) : '—' }}</dd>
          </div>
        </dl>
      </article>
      <p class="text-center text-xs text-muted-foreground">
        Página {{ currentPage }} de {{ totalPages }} · {{ total }} parcelas
      </p>
      <ResumoPagina :rows="rows" :loading="loading" :error="error" por-parcelas />
    </div>
    <MobileBottomBar>
      <button
        type="button"
        class="flex flex-col items-center"
        :disabled="loading || currentPage <= 1"
        @click="load(currentPage - 1)"
      >
        <ArrowLeft class="h-5 w-5" /><span class="text-xs">Anterior</span>
      </button>
      <button type="button" class="flex flex-col items-center" @click="showSearch = true">
        <Search class="h-5 w-5" /><span class="text-xs">Buscar</span>
      </button>
      <button
        type="button"
        class="flex flex-col items-center"
        :disabled="loading || currentPage >= totalPages"
        @click="load(currentPage + 1)"
      >
        <ArrowRight class="h-5 w-5" /><span class="text-xs">Próximo</span>
      </button>
    </MobileBottomBar>
    <ModalView
      v-model:open="showSearch"
      title="Buscar lançamentos"
      description="Encontre parcelas pela descrição ou pelos dados do lançamento."
      size="sm"
    >
      <form class="space-y-3 p-4" @submit.prevent="load()">
        <Input
          v-model="searchQuery"
          aria-label="Buscar lançamentos"
          placeholder="Buscar lançamentos…"
        />
        <Button type="submit" :disabled="loading" class="w-full">Buscar</Button>
      </form>
    </ModalView>
  </div>
</template>
