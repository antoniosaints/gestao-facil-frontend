<script setup lang="ts">
import { vTableTextTooltips } from '@/directives/tableTextTooltips'
import { useConfirm } from '@/composables/useConfirm'
import { maskMonetaryText, formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { AppTooltip } from '@/components/ui/tooltip'
import FilterCount from '@/components/formulario/FilterCount.vue'
import CompactMetricCard, { type MetricMiniChart } from '@/components/dashboard/CompactMetricCard.vue'
import CompactMetricRow from '@/components/dashboard/CompactMetricRow.vue'

import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'

import EntityLink from '@/components/navigation/EntityLink.vue'
import { promptAppAccess } from '@/composables/useAppAccessPrompt'
import { hasPermission } from '@/hooks/authorize'
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import {
  AlarmClock,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MessageCircle,
  QrCode,
  RotateCw,
  Search,
  Send,
  Settings2,
  SlidersHorizontal,
  TriangleAlert,
  UserCog,
} from 'lucide-vue-next'
import { useToast } from 'vue-toastification'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { appAccessCatalog, appActivationLocation } from '@/utils/appAccess'
import { formatCurrencyBR } from '@/utils/formatters'
import { useUiStore } from '@/stores/ui/uiStore'
import {
  InadimplenciaRepository,
  type InadimplenciaConfig,
  type InadimplenciaItem,
  type InadimplenciaResumo,
  type InadimplenciaStatusFiltro,
  type LembreteConfigPayload,
} from '@/repositories/inadimplencia-repository'
import LembreteModal from './LembreteModal.vue'
import ConfiguracoesModal from './ConfiguracoesModal.vue'
import CobrancaRapidaModal from './CobrancaRapidaModal.vue'
import AcoesCobrancaModal from './AcoesCobrancaModal.vue'

const toast = useToast()
const uiStore = useUiStore()
const route = useRoute()
const whatsapp = appAccessCatalog.whatsapp
const whatsappAtivo = computed(() => uiStore.hasActiveModule('whatsapp'))
const atalhoWhatsApp = computed(() => {
  if (!whatsappAtivo.value) return appActivationLocation('whatsapp', route.fullPath)
  if (uiStore.usuarioLogged && hasPermission(uiStore.usuarioLogged, whatsapp.permission ?? 2, 'whatsapp:visualizar')) {
    return whatsapp.open
  }
})

const loading = ref(false)
const items = ref<InadimplenciaItem[]>([])
const resumo = ref<InadimplenciaResumo | null>(null)
const sistemaConfig = ref<InadimplenciaConfig | null>(null)
const search = ref('')
const status = ref<InadimplenciaStatusFiltro>('TODOS')
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const totalPages = ref(1)
const selected = ref<Set<number>>(new Set())
const enviandoId = ref<number | null>(null)
const alternandoLembreteIds = ref<Set<number>>(new Set())

const overviewCards = computed(() => {
  const data = resumo.value
  const overdue = Number(data?.totalAtrasado || 0)
  const receivable = Number(data?.totalAReceber || 0)
  const balanceChart = (tone: MetricMiniChart['tone'], highlight?: number): MetricMiniChart | undefined =>
    data ? {
      type: 'bar',
      tone,
      labels: ['Atrasado', 'A vencer'],
      values: [overdue, Math.max(0, receivable - overdue)],
      description: 'Distribuição atual dos valores a receber, em reais',
      highlight,
    } : undefined

  return [
    {
      label: 'A receber',
      value: formatCurrencyBR(receivable),
      description: 'valores em aberto dos clientes',
      chart: balanceChart('blue'),
      statusFilter: 'TODOS' as const,
    },
    {
      label: 'Atrasado',
      value: formatCurrencyBR(overdue),
      description: 'parcelas com vencimento passado',
      chart: balanceChart('red', 0),
      statusFilter: 'ATRASADOS' as const,
    },
    {
      label: 'Inadimplentes',
      value: Number(data?.clientesInadimplentes || 0).toLocaleString('pt-BR'),
      description: 'clientes com parcelas atrasadas',
    },
    {
      label: 'Com lembrete',
      value: Number(data?.lancamentosComLembrete || 0).toLocaleString('pt-BR'),
      description: 'lançamentos com lembrete ativo',
    },
  ]
})

// Modal
const modalOpen = ref(false)
const modalSaving = ref(false)
const modalTitulo = ref('')
const modalDescricao = ref('')
const modalConfig = ref<LembreteConfigPayload>(defaultConfig())
const modalShowRemover = ref(false)
const modalMode = ref<'cliente' | 'lancamento' | 'massa'>('lancamento')
const modalTargetId = ref<number | null>(null)
const configOpen = ref(false)
const cobrancaRapidaOpen = ref(false)
const cobrancaRapidaItem = ref<InadimplenciaItem | null>(null)
const acoesCobrancaOpen = ref(false)
const acoesCobrancaItem = ref<InadimplenciaItem | null>(null)

function abrirAcoesCobranca(item: InadimplenciaItem) {
  acoesCobrancaItem.value = item
  acoesCobrancaOpen.value = true
}

function padraoDias(): number[] {
  return sistemaConfig.value?.dias?.length ? [...sistemaConfig.value.dias] : [-3, -1, 0, 1]
}

function padraoMensagem(): string | null {
  return sistemaConfig.value?.mensagem ?? null
}

function defaultConfig(): LembreteConfigPayload {
  return {
    ativo: true,
    dias: padraoDias(),
    canalWhatsapp: true,
    canalEmail: false,
    canalSms: false,
    mensagemCustom: padraoMensagem(),
  }
}

async function load() {
  try {
    loading.value = true
    const [lista, res, config] = await Promise.all([
      InadimplenciaRepository.listar({
        search: search.value.trim() || undefined,
        status: status.value,
        page: page.value,
        pageSize: pageSize.value,
      }),
      InadimplenciaRepository.resumo(),
      InadimplenciaRepository.getConfig(),
    ])
    items.value = lista.data
    total.value = lista.total
    totalPages.value = lista.totalPages
    resumo.value = res
    sistemaConfig.value = config
    selected.value = new Set()
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Erro ao carregar inadimplência.')
  } finally {
    loading.value = false
  }
}

function aplicarFiltros() {
  page.value = 1
  load()
}

function filtrarPeloCard(value: InadimplenciaStatusFiltro) {
  const next = value === 'ATRASADOS' && status.value === value ? 'TODOS' : value
  if (status.value === next) aplicarFiltros()
  else status.value = next
}

watch(status, aplicarFiltros)

function irPara(p: number) {
  if (p < 1 || p > totalPages.value) return
  page.value = p
  load()
}

// Seleção
const todosSelecionados = computed(() => items.value.length > 0 && items.value.every((i) => selected.value.has(i.id)))
function toggleTodos() {
  if (todosSelecionados.value) selected.value = new Set()
  else selected.value = new Set(items.value.map((i) => i.id))
}
function toggleUm(id: number) {
  const next = new Set(selected.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  selected.value = next
}

// Badges de lembrete
function lembreteBadge(item: InadimplenciaItem) {
  if (!item.lembrete.ativo) return { label: 'Sem lembrete', cls: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300' }
  if (item.lembrete.origem === 'OVERRIDE_LANCAMENTO') return { label: 'Personalizado', cls: 'bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300' }
  if (item.lembrete.origem === 'CONFIG_CLIENTE') return { label: 'Padrão do cliente', cls: 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300' }
  return { label: 'Padrão do sistema', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' }
}

function fmtData(value: string | null) {
  return value ? new Date(value).toLocaleDateString('pt-BR') : '—'
}

// Abrir modais
function configFromItem(item: InadimplenciaItem): LembreteConfigPayload {
  const temAgenda = item.lembrete.ativo && item.lembrete.dias.length > 0
  return {
    // Ao abrir para configurar, começa ativo — exceto se já houver um override de opt-out.
    ativo: item.lembrete.temOverride ? item.lembrete.overrideAtivo !== false : true,
    // Sem agenda própria → usa os dias padrão do sistema (config salva), não um hardcoded.
    dias: item.lembrete.dias.length ? [...item.lembrete.dias] : padraoDias(),
    canalWhatsapp: temAgenda ? item.lembrete.canais.whatsapp : true,
    canalEmail: item.lembrete.canais.email,
    canalSms: item.lembrete.canais.sms,
    // Mensagem própria do lembrete → senão o template padrão do sistema.
    mensagemCustom: item.lembrete.mensagemCustom ?? padraoMensagem(),
  }
}

function setAlternandoLembrete(id: number, value: boolean) {
  const next = new Set(alternandoLembreteIds.value)
  if (value) next.add(id)
  else next.delete(id)
  alternandoLembreteIds.value = next
}

function isAlternandoLembrete(id: number) {
  return alternandoLembreteIds.value.has(id)
}

function configToggleFromItem(item: InadimplenciaItem, ativo: boolean): LembreteConfigPayload {
  const base = item.lembrete.ativo || item.lembrete.temOverride ? configFromItem(item) : defaultConfig()
  return {
    ...base,
    ativo,
    dias: base.dias.length ? base.dias : padraoDias(),
    canalWhatsapp: base.canalWhatsapp ?? true,
    canalEmail: base.canalEmail ?? false,
    canalSms: base.canalSms ?? false,
    mensagemCustom: base.mensagemCustom ?? padraoMensagem(),
  }
}

async function alternarLembrete(item: InadimplenciaItem, value: boolean) {
  const ativo = Boolean(value)
  try {
    setAlternandoLembrete(item.id, true)
    await InadimplenciaRepository.salvarLembreteLancamento(item.id, configToggleFromItem(item, ativo))
    toast.success(ativo ? 'Lembrete ativado.' : 'Lembrete desativado.')
    await load()
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Não foi possível alterar o lembrete.')
  } finally {
    setAlternandoLembrete(item.id, false)
  }
}

function abrirOverride(item: InadimplenciaItem) {
  modalMode.value = 'lancamento'
  modalTargetId.value = item.id
  modalTitulo.value = `Lembrete de "${item.descricao}"`
  modalDescricao.value = 'Agenda específica deste lançamento (sobrepõe o padrão do cliente).'
  modalConfig.value = configFromItem(item)
  modalShowRemover.value = item.lembrete.temOverride
  modalOpen.value = true
}

function abrirCliente(item: InadimplenciaItem) {
  if (!item.cliente) return
  modalMode.value = 'cliente'
  modalTargetId.value = item.cliente.id
  modalTitulo.value = `Padrão de ${item.cliente.nome}`
  modalDescricao.value = 'Vale para todos os lançamentos a receber deste cliente, salvo override.'
  modalConfig.value = configFromItem(item)
  modalShowRemover.value = false
  modalOpen.value = true
}

function abrirMassa() {
  if (!selected.value.size) return
  modalMode.value = 'massa'
  modalTargetId.value = null
  modalTitulo.value = `Configurar ${selected.value.size} lançamento(s)`
  modalDescricao.value = 'Aplica a mesma agenda de lembrete (override) aos lançamentos selecionados.'
  modalConfig.value = defaultConfig()
  modalShowRemover.value = false
  modalOpen.value = true
}

async function salvarModal(payload: LembreteConfigPayload) {
  try {
    modalSaving.value = true
    if (modalMode.value === 'cliente' && modalTargetId.value) {
      await InadimplenciaRepository.salvarLembreteCliente(modalTargetId.value, payload)
    } else if (modalMode.value === 'lancamento' && modalTargetId.value) {
      await InadimplenciaRepository.salvarLembreteLancamento(modalTargetId.value, payload)
    } else if (modalMode.value === 'massa') {
      await InadimplenciaRepository.salvarEmMassa([...selected.value], payload)
    }
    toast.success('Agenda de lembretes salva.')
    modalOpen.value = false
    await load()
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Não foi possível salvar.')
  } finally {
    modalSaving.value = false
  }
}

async function removerOverride() {
  if (modalMode.value !== 'lancamento' || !modalTargetId.value || modalSaving.value) return
  const id = modalTargetId.value
  try {
    modalSaving.value = true
    if (!await useConfirm().confirm({
      variant: 'alert-dialog',
      title: 'Remover lembrete personalizado',
      message: 'Remover a configuração específica deste lançamento? A configuração geral de lembretes voltará a ser usada.',
      confirmText: 'Remover configuração',
    })) return
    await InadimplenciaRepository.removerLembreteLancamento(id)
    toast.success('Override removido.')
    modalOpen.value = false
    await load()
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Não foi possível remover.')
  } finally {
    modalSaving.value = false
  }
}

function abrirCobrancaRapida(item: InadimplenciaItem) {
  if (!whatsappAtivo.value) {
    promptAppAccess({ error: { code: 'whatsapp_module_inactive' } })
    return
  }
  cobrancaRapidaItem.value = item
  cobrancaRapidaOpen.value = true
}

async function enviarAgora(mensagem?: string) {
  const item = cobrancaRapidaItem.value
  if (!item) return

  try {
    enviandoId.value = item.id
    await InadimplenciaRepository.enviarAgora(item.id, mensagem)
    toast.success('Cobrança colocada na fila para envio imediato.')
    cobrancaRapidaOpen.value = false
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Falha ao enfileirar a cobrança.')
  } finally {
    enviandoId.value = null
  }
}

onMounted(load)

const filterFeedback = provideFilterFeedback({
  filters: () => ({}),
  clear: () => { search.value = ''; const changed = status.value !== 'TODOS'; status.value = 'TODOS'; if (!changed) aplicarFiltros() },
  count: () => Number(status.value !== 'TODOS'),
  search,
  appliedOn: loading,
})
</script>

<template>
  <div class="operations-workspace space-y-5">
    <!-- Cabeçalho -->
    <div class="flex flex-col justify-between gap-2 md:flex-row md:items-center">
      <div>
        <h2 class="flex items-center gap-2 text-2xl font-bold text-foreground">
          <TriangleAlert class="h-6 w-6 text-amber-500" :stroke-width="2.5" />
          Inadimplência
        </h2>
        <p class="text-sm text-muted-foreground">
          Controle quem tem valores a receber e configure os lembretes de cobrança ao cliente.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <Button v-if="atalhoWhatsApp" variant="outline" as-child>
          <RouterLink :to="atalhoWhatsApp">
            <MessageCircle class="h-4 w-4" aria-hidden="true" />
            {{ whatsappAtivo ? 'Abrir WhatsApp' : 'Configurar WhatsApp' }}
          </RouterLink>
        </Button>
        <Button type="button" variant="outline" size="icon" aria-label="Atualizar tabela" v-tooltip="'Atualizar'" @click="load">
          <RotateCw class="h-4 w-4" :class="loading ? 'animate-spin' : ''" aria-hidden="true" />
        </Button>
      </div>
    </div>

    <!-- KPIs -->
    <CompactMetricRow
      title="Indicadores de inadimplência"
      description="Totais gerais dos clientes, independentes da busca, dos filtros e da página da tabela."
    >
      <CompactMetricCard
        v-for="card in overviewCards"
        :key="card.label"
        :label="card.label"
        :value="card.value"
        :description="card.description"
        :chart="card.chart"
        :loading="loading && !resumo"
        :interactive="!!card.statusFilter"
        :active="status === card.statusFilter"
        @select="card.statusFilter && filtrarPeloCard(card.statusFilter)"
      />
    </CompactMetricRow>

    <!-- Filtros -->
    <div class="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
      <div class="flex w-full min-w-0 items-center gap-2 md:max-w-xl md:flex-1" aria-label="Busca e limpeza de filtros">
      <Input
        v-model="search"
        placeholder="Buscar por cliente, descrição ou UID..."
        class="min-w-0 flex-1"
        @keyup.enter="aplicarFiltros"
      />
        <ActiveFilterStatus inline class="shrink-0" :count="filterFeedback.count.value" @clear="filterFeedback.clear" />
      </div>
      <Select v-model="status">
        <SelectTrigger class="w-full md:w-[200px] relative overflow-visible">
          <SelectValue placeholder="Status" />
          <FilterCount :count="filterFeedback.count.value" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="TODOS">Todos a receber</SelectItem>
          <SelectItem value="ATRASADOS">Somente atrasados</SelectItem>
          <SelectItem value="A_VENCER">Somente a vencer</SelectItem>
        </SelectContent>
      </Select>
      <Button variant="outline" @click="aplicarFiltros">
        <Search class="mr-2 h-4 w-4" /> Buscar</Button>
      <Button variant="outline" class="md:ml-auto" @click="configOpen = true">
        <SlidersHorizontal class="mr-2 h-4 w-4" /> Configurações
      </Button>
    </div>

    <!-- Barra de ações em massa -->
    <div
      v-if="selected.size"
      class="flex items-center justify-between rounded-xl border border-primary/40 bg-primary/5 px-4 py-2"
    >
      <span class="text-sm font-medium">{{ selected.size }} selecionado(s)</span>
      <div class="flex gap-2">
        <Button size="sm" variant="ghost" @click="selected = new Set()">Limpar</Button>
        <Button size="sm" @click="abrirMassa">
          <Settings2 class="mr-2 h-4 w-4" /> Configurar lembrete
        </Button>
      </div>
    </div>

    <!-- Tabela desktop -->
    <div v-if="!uiStore.isMobile" class="overflow-hidden rounded-xl border">
      <table v-table-text-tooltips class="w-full text-sm bg-card">
        <thead class="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
          <tr>
            <th class="w-10 px-3 py-2">
              <Checkbox :model-value="todosSelecionados" @update:model-value="toggleTodos" />
            </th>
            <th class="px-3 py-2">Cliente / Lançamento</th>
            <th class="px-3 py-2 text-right">A receber</th>
            <th class="px-3 py-2 text-center">Parcelas</th>
            <th class="px-3 py-2 text-center">Atraso</th>
            <th class="px-3 py-2">Lembrete</th>
            <th class="px-3 py-2 text-center">Ativo</th>
            <th class="px-3 py-2 text-right">Ações</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading && !items.length">
            <td colspan="8" class="px-3 py-8 text-center text-muted-foreground">Carregando...</td>
          </tr>
          <tr v-else-if="!items.length">
            <td colspan="8" class="px-3 py-8 text-center text-muted-foreground">Nenhum lançamento a receber encontrado.</td>
          </tr>
          <tr v-for="item in items" :key="item.id" class="border-t hover:bg-muted/20">
            <td class="px-3 py-2">
              <Checkbox :model-value="selected.has(item.id)" @update:model-value="toggleUm(item.id)" />
            </td>
            <td class="px-3 py-2">
              <div class="font-medium text-foreground"><EntityLink kind="cliente" :record-id="item.cliente?.id" :label="item.cliente?.nome || 'Sem cliente'" /></div>
              <div class="text-xs text-muted-foreground">{{ maskMonetaryText(item.descricao) }} · {{ item.Uid }}</div>
            </td>
            <td class="px-3 py-2 text-right">
              <div class="font-semibold text-foreground">{{ privateCurrency(item.valorPendente) }}</div>
              <div v-if="item.valorAtrasado > 0" class="text-xs text-red-600">{{ privateCurrency(item.valorAtrasado) }} atrasado</div>
            </td>
            <td class="px-3 py-2 text-center">
              {{ item.parcelasPendentes }}
              <span v-if="item.parcelasAtrasadas > 0" class="text-red-600">({{ item.parcelasAtrasadas }})</span>
            </td>
            <td class="px-3 py-2 text-center">
              <Badge v-if="item.diasAtraso > 0" class="bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300">
                {{ item.diasAtraso }}d
              </Badge>
              <Badge v-else variant="outline">
                <Check class="mr-2 h-4 w-4" />
                Em dia
              </Badge>
            </td>
            <td class="px-3 py-1">
              <span class="inline-block rounded-lg px-2 py-0.5 text-sm border border-dotted" :class="lembreteBadge(item).cls">{{ lembreteBadge(item).label }}</span>
              <div v-if="item.lembrete.ativo && item.proximoLembrete" class="ml-1 text-[11px] text-muted-foreground">
                próximo: {{ fmtData(item.proximoLembrete) }}
              </div>
            </td>
            <td class="px-3 py-2 text-center">
              <AppTooltip :text="item.lembrete.ativo ? 'Desativar lembrete deste lançamento' : 'Ativar lembrete deste lançamento'">
                <Switch :aria-label="item.lembrete.ativo ? 'Desativar lembrete deste lançamento' : 'Ativar lembrete deste lançamento'"
                  :model-value="item.lembrete.ativo"
                  :disabled="isAlternandoLembrete(item.id)"

                  @update:model-value="(value) => alternarLembrete(item, value)"
                />
              </AppTooltip>
            </td>
            <td class="px-3 py-2">
              <div class="flex justify-end gap-1">
                <Button size="sm" variant="outline" :disabled="!item.cliente" @click="abrirAcoesCobranca(item)">
                  <QrCode class="h-4 w-4" />Cobrar / PDF
                </Button>
                <Button size="icon" variant="ghost" v-tooltip="'Configurar lembrete deste lançamento'" @click="abrirOverride(item)">
                  <Settings2 class="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" v-tooltip="'Padrão do cliente'" :disabled="!item.cliente" @click="abrirCliente(item)">
                  <UserCog class="h-4 w-4" />
                </Button>
                <RouterLink :to="`/financeiro/detalhes?id=${item.id}`">
                  <Button size="icon" variant="ghost" v-tooltip="'Abrir lançamento financeiro'">
                    <ExternalLink class="h-4 w-4" />
                  </Button>
                </RouterLink>
                <Button
                  size="icon"
                  variant="ghost"
                  v-tooltip="'Enviar lembrete agora (WhatsApp)'"
                  :disabled="enviandoId === item.id"
                  @click="abrirCobrancaRapida(item)"
                >
                  <Send class="h-4 w-4" :class="enviandoId === item.id ? 'animate-pulse' : ''" />
                </Button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Cards mobile -->
    <div v-else class="space-y-2">
      <div v-if="loading && !items.length" class="rounded-xl border p-6 text-center text-sm text-muted-foreground">Carregando...</div>
      <Empty v-else-if="!items.length" class="rounded-xl border">
        <EmptyHeader>
          <EmptyMedia variant="icon"><AlarmClock class="h-6 w-6" /></EmptyMedia>
          <EmptyTitle>Nada a receber</EmptyTitle>
          <EmptyDescription>Nenhum lançamento a receber encontrado com os filtros atuais.</EmptyDescription>
        </EmptyHeader>
      </Empty>
      <article v-for="item in items" :key="item.id" class="rounded-xl border bg-card p-4">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="truncate font-semibold text-foreground"><EntityLink kind="cliente" :record-id="item.cliente?.id" :label="item.cliente?.nome || 'Sem cliente'" /></div>
            <div class="truncate text-xs text-muted-foreground">{{ maskMonetaryText(item.descricao) }}</div>
          </div>
          <div class="text-right">
            <div class="font-semibold text-foreground">{{ privateCurrency(item.valorPendente) }}</div>
            <Badge v-if="item.diasAtraso > 0" class="bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300">{{ item.diasAtraso }}d atraso</Badge>
          </div>
        </div>
        <div class="mt-2 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <Badge :class="lembreteBadge(item).cls">{{ lembreteBadge(item).label }}</Badge>
            <div v-if="item.lembrete.ativo && item.proximoLembrete" class="mt-0.5 text-[11px] text-muted-foreground">
              próximo: {{ fmtData(item.proximoLembrete) }}
            </div>
          </div>
          <div class="flex items-center gap-2">
            <AppTooltip :text="item.lembrete.ativo ? 'Desativar lembrete deste lançamento' : 'Ativar lembrete deste lançamento'">
              <Switch :aria-label="item.lembrete.ativo ? 'Desativar lembrete deste lançamento' : 'Ativar lembrete deste lançamento'"
                :model-value="item.lembrete.ativo"
                :disabled="isAlternandoLembrete(item.id)"

                @update:model-value="(value) => alternarLembrete(item, value)"
              />
            </AppTooltip>
            <div class="flex gap-1">
              <Button size="sm" variant="outline" :disabled="!item.cliente" aria-label="Gerar PIX, PDF ou copiar mensagem" @click="abrirAcoesCobranca(item)"><QrCode class="h-4 w-4" /></Button>
              <Button size="sm" variant="outline" @click="abrirOverride(item)"><Settings2 class="h-4 w-4" /></Button>
              <Button size="sm" variant="outline" :disabled="!item.cliente" @click="abrirCliente(item)"><UserCog class="h-4 w-4" /></Button>
              <AppTooltip text="Abrir lançamento financeiro">
                <RouterLink :to="`/financeiro/detalhes?id=${item.id}`">
                  <Button aria-label="Abrir lançamento financeiro" size="sm" variant="outline" ><ExternalLink class="h-4 w-4" /></Button>
                </RouterLink>
              </AppTooltip>
              <Button size="sm" variant="outline" :disabled="enviandoId === item.id" @click="abrirCobrancaRapida(item)"><Send class="h-4 w-4" /></Button>
            </div>
          </div>
        </div>
      </article>
    </div>

    <!-- Paginação -->
    <div v-if="totalPages > 1" class="flex items-center justify-between">
      <span class="text-xs text-muted-foreground">{{ total }} lançamento(s)</span>
      <div class="flex items-center gap-2">
        <Button size="icon" variant="outline" v-tooltip="'Página anterior'" :disabled="page <= 1" @click="irPara(page - 1)"><ChevronLeft class="h-4 w-4" /></Button>
        <span class="text-sm">{{ page }} / {{ totalPages }}</span>
        <Button size="icon" variant="outline" v-tooltip="'Próxima página'" :disabled="page >= totalPages" @click="irPara(page + 1)"><ChevronRight class="h-4 w-4" /></Button>
      </div>
    </div>

    <LembreteModal
      v-model:open="modalOpen"
      :titulo="modalTitulo"
      :descricao="modalDescricao"
      :config="modalConfig"
      :show-remover="modalShowRemover"
      :saving="modalSaving"
      @salvar="salvarModal"
      @remover="removerOverride"
    />

    <ConfiguracoesModal v-model:open="configOpen" @salvo="load" />
    <AcoesCobrancaModal v-model:open="acoesCobrancaOpen" :item="acoesCobrancaItem"
      :template="acoesCobrancaItem?.lembrete.mensagemCustom || sistemaConfig?.mensagemModelo || 'Olá {cliente}, o total das parcelas selecionadas é {valor}. Total atrasado: {totalAtrasado}.'" />
    <CobrancaRapidaModal
      v-model:open="cobrancaRapidaOpen"
      :cliente="cobrancaRapidaItem?.cliente?.nome"
      :descricao="cobrancaRapidaItem?.descricao"
      :valor="cobrancaRapidaItem?.valorPendente"
      :mensagem-inicial="cobrancaRapidaItem?.lembrete.mensagemCustom || sistemaConfig?.mensagemModelo"
      :sending="enviandoId === cobrancaRapidaItem?.id"
      @enviar="enviarAgora"
    />
  </div>
</template>
