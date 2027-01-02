<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import CompactMetricCard from '@/components/dashboard/CompactMetricCard.vue'
import CompactMetricRow from '@/components/dashboard/CompactMetricRow.vue'
import type { ListingOverviewCard } from '@/components/dashboard/listingOverview'
import { Switch } from '@/components/ui/switch'
import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'

import { formatFinancialMonth } from '@/utils/financialDate'

import Calendarpicker from '@/components/formulario/calendarpicker.vue'

import { includesSearchText } from '@/utils/searchText'

import { computed, onBeforeUnmount, onMounted, reactive, ref, useId } from 'vue'
import {
  PiggyBank,
  Plus,
  ArrowDownToLine,
  ArrowUpFromLine,
  Pencil,
  History,
  CalendarClock,
  Target,
  ImagePlus,
  RotateCw,
  Trash2,
} from 'lucide-vue-next'
import { useToast } from 'vue-toastification'
import ModalView from '@/components/formulario/ModalView.vue'
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useViewRequest } from '@/composables/useViewRequest'
import { useSocketEvent } from '@/composables/useSocketEvent'
import {
  PlanejamentoFinanceiroRepository as repo,
  type Caixinha,
  type MovimentoCaixinha,
  type Pagina,
} from '@/repositories/planejamento-financeiro-repository'
import { formatCurrencyBR, formatToNumberValue } from '@/utils/formatters'
import {
  financialDateInput,
  financialDatePayload,
  formatFinancialDate,
} from '@/utils/financialDate'
import { resolveFileUrl } from '@/utils/fileUrl'
import { vMaska } from '@/lib/maska'
import { moneyMaskOptions } from '@/lib/imaska'
import { useUiStore } from '@/stores/ui/uiStore'
import { canPerform } from '@/hooks/authorize'
import { AppTooltip } from '@/components/ui/tooltip'
import { useConfirm } from '@/composables/useConfirm'
const ui = useUiStore()
const deletingId = ref<number | null>(null)
const toast = useToast(),
  rows = ref<Caixinha[]>([]),
  search = ref(''),
  arquivadas = ref(false)
const { loading, initialLoading, hasLoaded, error, run } = useViewRequest()
const arquivadasSwitchId = useId()
const filtered = computed(() =>
  rows.value.filter(
    (c) =>
      (arquivadas.value || c.ativa) && includesSearchText(c.nome, search.value.toLocaleLowerCase()),
  ),
)
const total = computed(() => rows.value.reduce((n, c) => n + c.saldo, 0))
const overviewCards = computed<ListingOverviewCard[]>(() => {
  const ativas = rows.value.filter((c) => c.ativa)
  const arquivadas = rows.value.filter((c) => !c.ativa)
  const metas = ativas.filter((c) => c.metaValor != null && c.metaValor > 0)
  const alcancadas = metas.filter((c) => c.saldo >= c.metaValor!)
  const lembretes = ativas.filter((c) => c.lembrete)
  const pendentes = lembretes.filter((c) => c.lembrete!.pendente)
  return [
    {
      label: 'Total guardado',
      value: formatCurrencyBR(total.value),
      description: 'Saldo de todas as caixinhas',
      chart: {
        type: 'bar',
        tone: 'green',
        values: [
          ativas.reduce((n, c) => n + c.saldo, 0),
          arquivadas.reduce((n, c) => n + c.saldo, 0),
        ],
        labels: ['Ativas', 'Arquivadas'],
        description: 'Saldo guardado por situação',
      },
    },
    {
      label: 'Caixinhas ativas',
      value: ativas.length.toLocaleString('pt-BR'),
      description: `${arquivadas.length} arquivada(s)`,
      chart: {
        type: 'bar',
        tone: 'blue',
        values: [ativas.length, arquivadas.length],
        labels: ['Ativas', 'Arquivadas'],
        description: 'Caixinhas por situação',
        highlight: 0,
      },
    },
    {
      label: 'Metas alcançadas',
      value: alcancadas.length.toLocaleString('pt-BR'),
      description: `De ${metas.length} meta(s) em caixinhas ativas`,
      chart: {
        type: 'bar',
        tone: 'green',
        values: [alcancadas.length, metas.length - alcancadas.length],
        labels: ['Alcançadas', 'Em andamento'],
        description: 'Metas das caixinhas ativas',
        highlight: 0,
      },
    },
    {
      label: 'Lembretes pendentes',
      value: pendentes.length.toLocaleString('pt-BR'),
      description: 'Depósitos aguardando confirmação',
      chart: {
        type: 'bar',
        tone: 'amber',
        values: [pendentes.length, lembretes.length - pendentes.length],
        labels: ['Pendentes', 'Programados'],
        description: 'Lembretes das caixinhas ativas',
        highlight: 0,
      },
    },
  ]
})
async function carregar() {
  await run(
    (signal) => repo.caixinhas(signal),
    (data) => {
      rows.value = data
    },
  )
}
async function excluir(c: Caixinha) {
  if (
    deletingId.value != null ||
    c.saldo !== 0 ||
    !canPerform(ui.usuarioLogged, 'caixinhas:excluir')
  )
    return
  const confirmed = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Excluir caixinha',
    message: `Deseja excluir a caixinha “${c.nome}”? Ela será removida da listagem. O histórico de movimentações será preservado.`,
    confirmText: 'Excluir caixinha',
    cancelText: 'Cancelar',
    colorButton: 'danger',
  })
  if (!confirmed || deletingId.value != null) return
  deletingId.value = c.id
  try {
    await repo.excluirCaixinha(c.id)
    toast.success('Caixinha excluída.')
    await carregar()
  } catch (cause: any) {
    toast.error(cause.response?.data?.message || 'Não foi possível excluir a caixinha.')
    await carregar()
  } finally {
    deletingId.value = null
  }
}
onMounted(carregar)
useSocketEvent('financeiro:updated', carregar)
const today = () => financialDatePayload(financialDateInput())
const editOpen = ref(false),
  editId = ref<number>(),
  saving = ref(false),
  formError = ref('')
const form = reactive({
  nome: '',
  descricao: '',
  cor: '#2563EB',
  ativa: true,
  metaValor: '',
  metaData: '',
  contaSaidaId: null as number | string | null,
  mensal: false,
  depositoMensal: '',
  diaDeposito: 5,
})
const file = ref<File | null>(null),
  preview = ref(''),
  removeImage = ref(false)
let objectUrl = ''
function clearPreview() {
  if (objectUrl) URL.revokeObjectURL(objectUrl)
  objectUrl = ''
}
onBeforeUnmount(clearPreview)
function editar(row?: Caixinha) {
  clearPreview()
  file.value = null
  removeImage.value = false
  formError.value = ''
  editId.value = row?.id
  Object.assign(form, {
    nome: row?.nome ?? '',
    descricao: row?.descricao ?? '',
    cor: row?.cor ?? '#2563EB',
    ativa: row?.ativa ?? true,
    metaValor: row?.metaValor ? formatCurrencyBR(row.metaValor).replace(/[^\d,.]/g, '') : '',
    metaData: row?.metaData ?? '',
    contaSaidaId: row?.contaSaidaId ?? null,
    mensal: !!row?.depositoMensal,
    depositoMensal: row?.depositoMensal
      ? formatCurrencyBR(row.depositoMensal).replace(/[^\d,.]/g, '')
      : '',
    diaDeposito: row?.diaDeposito ?? 5,
  })
  preview.value = row?.imagem ? resolveFileUrl(row.imagem) : ''
  editOpen.value = true
}
function imagem(event: Event) {
  const chosen = (event.target as HTMLInputElement).files?.[0]
  if (!chosen) return
  if (
    !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(chosen.type) ||
    chosen.size > 5 * 1024 * 1024
  ) {
    formError.value = 'Use JPG, PNG, GIF ou WebP até 5 MB.'
    return
  }
  clearPreview()
  file.value = chosen
  removeImage.value = false
  objectUrl = URL.createObjectURL(chosen)
  preview.value = objectUrl
}
function removerPreview() {
  clearPreview()
  file.value = null
  preview.value = ''
  removeImage.value = true
}
async function salvar() {
  if (saving.value) return
  saving.value = true
  formError.value = ''
  try {
    const metaValor = form.metaValor ? formatToNumberValue(form.metaValor) : null
    const data = {
      nome: form.nome,
      descricao: form.descricao || null,
      cor: form.cor,
      ativa: form.ativa,
      metaValor,
      metaData: form.metaData || null,
      contaSaidaId: form.contaSaidaId ? Number(form.contaSaidaId) : null,
      depositoMensal: form.mensal ? formatToNumberValue(form.depositoMensal) : null,
      diaDeposito: form.mensal ? Number(form.diaDeposito) : null,
    }
    const saved = await repo.salvarCaixinha(data, editId.value)
    editId.value = saved.id
    try {
      if (file.value) await repo.imagem(saved.id, file.value)
      else if (removeImage.value) await repo.removerImagem(saved.id)
    } catch {
      await carregar()
      formError.value =
        'A caixinha foi salva, mas a imagem não foi atualizada. Tente enviar a imagem novamente.'
      return
    }
    editOpen.value = false
    toast.success('Caixinha salva.')
    await carregar()
  } catch (e: any) {
    formError.value = e.response?.data?.message ?? 'Não foi possível salvar a caixinha.'
  } finally {
    saving.value = false
  }
}
const selected = ref<Caixinha | null>(null),
  moveOpen = ref(false),
  moving = ref(false),
  moveError = ref('')
const move = reactive({
  tipo: 'DEPOSITO' as 'DEPOSITO' | 'SAQUE',
  origem: 'CONTA',
  valor: '',
  data: today(),
  contaFinanceiraId: null as number | string | null,
  observacao: '',
  agendado: false,
})
let tentativa: { assinatura: string; chave: string } | null = null
function movimentar(row: Caixinha, tipo: 'DEPOSITO' | 'SAQUE', agendado = false) {
  selected.value = row
  moveError.value = ''
  Object.assign(move, {
    tipo,
    origem: row.contaSaidaId ? 'CONTA' : 'DIRETO',
    valor:
      agendado && row.lembrete ? formatCurrencyBR(row.lembrete.valor).replace(/[^\d,.]/g, '') : '',
    data: today(),
    contaFinanceiraId: row.contaSaidaId,
    observacao: '',
    agendado,
  })
  moveOpen.value = true
}
async function confirmarMovimento() {
  if (moving.value || !selected.value) return
  moving.value = true
  moveError.value = ''
  try {
    const payload = {
      tipo: move.tipo,
      valor: formatToNumberValue(move.valor),
      data: move.data,
      contaFinanceiraId:
        move.origem === 'CONTA' && move.contaFinanceiraId ? Number(move.contaFinanceiraId) : null,
      competencia: move.agendado ? selected.value.lembrete?.competencia : null,
      observacao: move.observacao || null,
    }
    if (move.origem === 'CONTA' && !payload.contaFinanceiraId)
      throw Error('Selecione a conta financeira.')
    const assinatura = JSON.stringify({ id: selected.value.id, ...payload })
    if (tentativa?.assinatura !== assinatura) tentativa = { assinatura, chave: crypto.randomUUID() }
    await repo.movimentar(selected.value.id, { ...payload, chaveOperacao: tentativa.chave })
    tentativa = null
    moveOpen.value = false
    toast.success(move.tipo === 'DEPOSITO' ? 'Depósito registrado.' : 'Saque registrado.')
    await carregar()
  } catch (e: any) {
    moveError.value =
      e.response?.data?.message ?? e.message ?? 'Não foi possível registrar a movimentação.'
  } finally {
    moving.value = false
  }
}
const historyOpen = ref(false),
  historyLoading = ref(false),
  historyError = ref(''),
  historyRows = ref<Pagina<MovimentoCaixinha>>({ items: [], page: 1, totalPages: 1, total: 0 })
async function historico(row: Caixinha, page = 1) {
  selected.value = row
  historyOpen.value = true
  historyLoading.value = true
  historyError.value = ''
  try {
    historyRows.value = await repo.movimentos(row.id, page)
  } catch {
    historyError.value = 'Não foi possível carregar o histórico.'
  } finally {
    historyLoading.value = false
  }
}
const metaPercentual = (c: Caixinha) =>
  c.metaValor ? Math.min(100, (c.saldo / c.metaValor) * 100) : 0

const filterFeedback = provideFilterFeedback({
  filters: () => ({ arquivadas: arquivadas.value }),
  search,
  clear: () => {
    arquivadas.value = false
  },
})
</script>
<template>
  <div class="operations-workspace space-y-4">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 class="flex items-center gap-2 text-2xl font-bold">
          <PiggyBank class="size-6 shrink-0 text-primary" />Caixinhas
        </h2>
        <p class="text-sm text-muted-foreground">
          Guarde dinheiro, acompanhe metas e confirme seus depósitos.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Atualizar caixinhas"
          :disabled="loading"
          @click="carregar"
          ><RotateCw class="size-4" :class="{ 'motion-safe:animate-spin': loading }" /></Button
        ><Button @click="editar()"><Plus class="size-4" />Nova caixinha</Button>
      </div>
    </header>
    <CompactMetricRow
      title="Indicadores de caixinhas"
      description="Total guardado de todas as caixinhas e indicadores das ativas, independentes da busca e do filtro de arquivadas."
    >
      <CompactMetricCard
        v-for="card in overviewCards"
        :key="card.label"
        :label="card.label"
        :value="hasLoaded ? card.value : '—'"
        :description="card.description"
        :chart="card.chart"
        :loading="initialLoading"
      />
      <template #feedback>
        <p class="mt-2 text-xs text-muted-foreground">
          Os agendamentos são lembretes. Nenhum valor é depositado sem a sua confirmação.
        </p>
      </template>
    </CompactMetricRow>
    <div class="flex flex-wrap items-center gap-3">
      <div
        class="flex w-full min-w-0 items-center gap-2 sm:max-w-xl"
        aria-label="Busca e limpeza de filtros"
      >
        <Input
          v-model="search"
          aria-label="Buscar caixinha"
          placeholder="Buscar caixinha..."
          class="min-w-0 flex-1"
        />
        <ActiveFilterStatus
          inline
          class="shrink-0"
          :count="filterFeedback.count.value"
          @clear="filterFeedback.clear"
        />
      </div>
      <div class="flex items-center gap-2">
        <Switch :id="arquivadasSwitchId" v-model="arquivadas" />
        <Label :for="arquivadasSwitchId" class="cursor-pointer font-normal"
          >Mostrar arquivadas</Label
        >
      </div>
    </div>
    <div v-if="initialLoading" class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <Skeleton v-for="i in 3" :key="i" class="h-64 rounded-xl" />
    </div>
    <div v-else-if="error" role="alert" class="space-y-2 rounded-lg border p-4 text-sm">
      <p>Não foi possível carregar as caixinhas.</p>
      <Button variant="outline" @click="carregar">Tentar novamente</Button>
    </div>
    <div
      v-else-if="!filtered.length"
      class="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground"
    >
      {{
        search
          ? 'Nenhuma caixinha encontrada.'
          : 'Crie uma caixinha e comece a guardar para o seu próximo objetivo.'
      }}
    </div>
    <div v-else class="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
      <Card v-for="c in filtered" :key="c.id" class="operation-card min-w-0"
        ><CardHeader class="space-y-2 p-4 pb-3"
          ><div class="flex min-w-0 items-start gap-3">
            <img
              v-if="c.imagem"
              :src="resolveFileUrl(c.imagem)"
              alt=""
              class="size-9 shrink-0 rounded-full object-cover"
              loading="lazy"
            />
            <div
              v-else
              class="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"
              :style="{ color: c.cor, backgroundColor: `${c.cor}14` }"
            >
              <PiggyBank class="size-4" />
            </div>
            <div class="min-w-0 flex-1">
              <CardTitle class="break-words text-base">{{ c.nome }}</CardTitle>
              <p class="mt-1 break-words text-xs text-muted-foreground">
                {{ c.ativa ? c.descricao || 'Seu dinheiro reservado.' : 'Arquivada' }}
              </p>
            </div>
            <div class="flex shrink-0 items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                :aria-label="`Editar ${c.nome}`"
                @click="editar(c)"
                ><Pencil class="size-4"
              /></Button>
              <AppTooltip
                v-if="canPerform(ui.usuarioLogged, 'caixinhas:excluir')"
                :text="
                  c.saldo !== 0
                    ? 'Retire o saldo da caixinha antes de excluí-la.'
                    : 'Excluir caixinha'
                "
                :disabled-trigger="c.saldo !== 0 || deletingId != null"
                ><Button
                  variant="ghost"
                  size="icon"
                  class="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  :aria-label="`Excluir caixinha ${c.nome}`"
                  :disabled="c.saldo !== 0 || deletingId != null"
                  @click="excluir(c)"
                  ><Trash2 class="size-4" aria-hidden="true" /></Button
              ></AppTooltip>
            </div>
          </div>
          <p class="whitespace-nowrap text-xl font-semibold tabular-nums">
            {{ privateCurrency(c.saldo) }}
          </p></CardHeader
        ><CardContent class="space-y-2 px-4 pb-4"
          ><div v-if="c.metaValor" class="space-y-1">
            <div class="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
              <span class="flex items-center gap-1"
                ><Target class="size-3" />Meta {{ privateCurrency(c.metaValor) }}</span
              ><span>{{ Math.floor(metaPercentual(c)) }}%</span>
            </div>
            <div
              role="progressbar"
              :aria-label="`Meta de ${c.nome}`"
              :aria-valuenow="Math.floor(metaPercentual(c))"
              aria-valuemin="0"
              aria-valuemax="100"
              class="h-1.5 overflow-hidden rounded-full bg-muted"
            >
              <div
                class="h-full rounded-full bg-primary"
                :style="{ width: `${metaPercentual(c)}%`, backgroundColor: c.cor }"
              />
            </div>
            <p v-if="c.metaData" class="text-xs text-muted-foreground">
              Até {{ formatFinancialDate(c.metaData) }} ·
              {{
                c.saldo >= c.metaValor
                  ? 'Meta alcançada'
                  : `Faltam ${privateCurrency(c.metaValor - c.saldo)}`
              }}
            </p>
          </div>
          <div
            v-if="c.lembrete"
            class="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/20 p-2"
          >
            <div class="min-w-0 space-y-1">
              <p class="flex items-center gap-1.5 text-xs font-medium">
                <CalendarClock class="size-4 shrink-0" />{{
                  c.lembrete.pendente ? 'Depósito agendado pendente' : 'Próximo depósito agendado'
                }}
              </p>
              <p class="text-xs text-muted-foreground">
                {{ privateCurrency(c.lembrete.valor) }} ·
                {{ formatFinancialDate(c.lembrete.data) }}
              </p>
            </div>
            <Button
              v-if="c.lembrete.pendente"
              size="sm"
              variant="outline"
              class="h-auto min-h-8 max-w-full whitespace-normal"
              @click="movimentar(c, 'DEPOSITO', true)"
              >Confirmar depósito do mês</Button
            >
          </div>
          <div class="flex flex-wrap gap-2">
            <Button v-if="c.ativa" size="sm" class="flex-1" @click="movimentar(c, 'DEPOSITO')"
              ><ArrowDownToLine class="size-4" />Depositar</Button
            ><Button
              v-if="c.ativa"
              variant="outline"
              size="sm"
              class="flex-1"
              :disabled="c.saldo <= 0"
              @click="movimentar(c, 'SAQUE')"
              ><ArrowUpFromLine class="size-4" />Sacar</Button
            ><Button
              variant="outline"
              size="icon"
              class="size-8"
              :aria-label="`Histórico de ${c.nome}`"
              @click="historico(c)"
              ><History class="size-4"
            /></Button></div></CardContent
      ></Card>
    </div>
    <ModalView
      :open="editOpen"
      @update:open="
        (v) => {
          if (!saving) editOpen = v
        }
      "
      :title="editId ? 'Editar caixinha' : 'Nova caixinha'"
      description="Defina seu objetivo e, se desejar, um lembrete mensal."
      size="2xl"
      ><form class="space-y-4 px-4" @submit.prevent="salvar">
        <fieldset :disabled="saving" class="min-w-0 space-y-4">
          <div class="flex flex-wrap items-center gap-3">
            <img
              v-if="preview"
              :src="preview"
              alt="Imagem da caixinha"
              class="size-16 rounded-full object-cover"
            />
            <div v-else class="grid size-16 place-items-center rounded-full bg-muted">
              <ImagePlus class="size-6 text-muted-foreground" />
            </div>
            <div class="min-w-0 flex-1 space-y-2">
              <Label for="caixinha-imagem">Imagem da caixinha</Label
              ><Input
                id="caixinha-imagem"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                @change="imagem"
              />
              <p class="text-xs text-muted-foreground">JPG, PNG, GIF ou WebP · até 5 MB.</p>
            </div>
            <Button v-if="preview" type="button" variant="ghost" size="sm" @click="removerPreview"
              >Remover</Button
            >
          </div>
          <div>
            <Label for="caixinha-nome">Nome *</Label
            ><Input
              id="caixinha-nome"
              v-model="form.nome"
              required
              minlength="2"
              maxlength="120"
              placeholder="Ex.: Reserva de emergência"
            />
          </div>
          <div>
            <Label for="caixinha-descricao">Descrição</Label
            ><Textarea
              id="caixinha-descricao"
              v-model="form.descricao"
              maxlength="500"
              placeholder="Ex.: Reserva para imprevistos da empresa"
            />
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <Label for="caixinha-meta">Valor da meta</Label
              ><Input
                id="caixinha-meta"
                v-model="form.metaValor"
                v-maska="moneyMaskOptions"
                inputmode="decimal"
                placeholder="0,00"
                icon-label="R$"
              />
            </div>
            <div>
              <Label for="dp-input-caixinha-data">Data da meta</Label
              ><Calendarpicker
                :required="false"
                id="caixinha-data"
                v-model="form.metaData"
                model-type="yyyy-MM-dd"
              />
            </div>
          </div>
          <div>
            <Label>Conta de saída padrão</Label
            ><Select2Ajax
              v-model="form.contaSaidaId"
              url="/lancamentos/contas/select2"
              placeholder="Selecione a conta de saída"
              aria-label="Conta de saída padrão"
              allow-clear
            />
            <p class="mt-1 text-xs text-muted-foreground">
              Você poderá trocar a conta ou escolher uma entrada direta ao depositar.
            </p>
          </div>
          <label class="flex items-center gap-2 rounded-lg border p-3 text-sm"
            ><input v-model="form.mensal" type="checkbox" />Lembrar de depositar todo mês</label
          >
          <div
            v-if="form.mensal"
            class="grid gap-4 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2"
          >
            <div>
              <Label for="caixinha-deposito">Valor mensal *</Label
              ><Input
                id="caixinha-deposito"
                v-model="form.depositoMensal"
                v-maska="moneyMaskOptions"
                inputmode="decimal"
                required
                placeholder="0,00"
                icon-label="R$"
              />
            </div>
            <div>
              <Label for="caixinha-dia">Dia do mês *</Label
              ><Input
                id="caixinha-dia"
                v-model="form.diaDeposito"
                type="number"
                min="1"
                max="31"
                placeholder="Ex.: 10"
                required
              />
            </div>
            <p class="text-xs text-muted-foreground sm:col-span-2">
              O lembrete aparece no acompanhamento. Em meses mais curtos, usamos o último dia. O
              depósito só acontece quando você confirma.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-4">
            <label class="flex items-center gap-2 text-sm"
              ><input v-model="form.ativa" type="checkbox" />Caixinha ativa</label
            ><label class="flex items-center gap-2 text-sm"
              >Cor<Input
                v-model="form.cor"
                type="color"
                class="h-9 w-14 p-1"
                aria-label="Cor da caixinha"
            /></label>
          </div>
        </fieldset>
        <p v-if="formError" role="alert" class="text-sm text-destructive">{{ formError }}</p>
        <div class="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" :disabled="saving" @click="editOpen = false"
            >Cancelar</Button
          ><Button type="submit" :disabled="saving">{{
            saving ? 'Salvando...' : 'Salvar caixinha'
          }}</Button>
        </div>
      </form></ModalView
    >
    <ModalView
      :open="moveOpen"
      @update:open="
        (v) => {
          if (!moving) moveOpen = v
        }
      "
      :title="`${move.tipo === 'DEPOSITO' ? 'Depositar em' : 'Sacar de'} ${selected?.nome ?? ''}`"
      description="Confirme o valor e a origem ou o destino do dinheiro."
      size="lg"
      ><form class="space-y-4 px-4" @submit.prevent="confirmarMovimento">
        <fieldset :disabled="moving" class="min-w-0 space-y-4">
          <p class="text-sm text-muted-foreground">
            Saldo guardado: {{ privateCurrency(selected?.saldo ?? 0) }}
          </p>
          <div>
            <Label>{{ move.tipo === 'DEPOSITO' ? 'Origem da entrada' : 'Destino do saque' }}</Label
            ><Select v-model="move.origem"
              ><SelectTrigger aria-label="Origem ou destino"><SelectValue /></SelectTrigger
              ><SelectContent
                ><SelectItem value="CONTA">Conta do sistema</SelectItem
                ><SelectItem value="DIRETO">{{
                  move.tipo === 'DEPOSITO' ? 'Entrada direta' : 'Saída direta'
                }}</SelectItem></SelectContent
              ></Select
            >
          </div>
          <div v-if="move.origem === 'CONTA'">
            <Label>Conta financeira *</Label
            ><Select2Ajax
              v-model="move.contaFinanceiraId"
              url="/lancamentos/contas/select2"
              placeholder="Selecione a conta financeira"
              aria-label="Conta financeira da movimentação"
              required
            />
          </div>
          <p class="text-xs text-muted-foreground">
            {{
              move.origem === 'DIRETO'
                ? 'Altera apenas o saldo da caixinha, sem gerar lançamento financeiro.'
                : move.tipo === 'DEPOSITO'
                  ? 'Desconta da conta selecionada e adiciona à caixinha. Essa movimentação não compõe o DRE.'
                  : 'Retira da caixinha e registra uma entrada na conta selecionada. Essa movimentação não compõe o DRE.'
            }}
          </p>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <Label for="movimento-valor">Valor *</Label
              ><Input
                id="movimento-valor"
                v-model="move.valor"
                v-maska="moneyMaskOptions"
                inputmode="decimal"
                required
                placeholder="0,00"
                icon-label="R$"
              />
            </div>
            <div>
              <Label for="dp-input-movimento-data">Data *</Label
              ><Calendarpicker
                id="movimento-data"
                v-model="move.data"
                model-type="yyyy-MM-dd"
                :max-date="today()"
                required
              />
            </div>
          </div>
          <div>
            <Label for="movimento-observacao">Observação</Label
            ><Textarea
              id="movimento-observacao"
              v-model="move.observacao"
              maxlength="500"
              placeholder="Ex.: Reserva referente às vendas do mês"
            />
          </div>
          <p v-if="move.agendado" class="rounded-lg border bg-muted/30 p-3 text-sm">
            Este depósito confirma o agendamento de
            {{ formatFinancialMonth(selected?.lembrete?.competencia) }}.
          </p>
        </fieldset>
        <p v-if="moveError" role="alert" class="text-sm text-destructive">{{ moveError }}</p>
        <div class="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" :disabled="moving" @click="moveOpen = false"
            >Cancelar</Button
          ><Button type="submit" :disabled="moving">{{
            moving
              ? 'Registrando...'
              : move.tipo === 'DEPOSITO'
                ? 'Confirmar depósito'
                : 'Confirmar saque'
          }}</Button>
        </div>
      </form></ModalView
    >
    <ModalView
      v-model:open="historyOpen"
      :title="`Histórico · ${selected?.nome ?? ''}`"
      description="Depósitos e saques registrados nesta caixinha."
      size="2xl"
      ><div class="space-y-3 px-4">
        <Skeleton v-if="historyLoading" class="h-32" />
        <div v-else-if="historyError" role="alert" class="space-y-2 text-sm">
          <p>{{ historyError }}</p>
          <Button variant="outline" @click="selected && historico(selected, historyRows.page)"
            >Tentar novamente</Button
          >
        </div>
        <template v-else
          ><p v-if="!historyRows.items.length" class="text-sm text-muted-foreground">
            Nenhuma movimentação registrada.
          </p>
          <div v-for="m in historyRows.items" :key="m.id" class="space-y-1 rounded-lg border p-3">
            <div class="flex flex-wrap justify-between gap-2 text-sm">
              <span class="font-medium">{{ m.tipo === 'DEPOSITO' ? 'Depósito' : 'Saque' }}</span
              ><span
                class="whitespace-nowrap font-semibold tabular-nums"
                :class="
                  m.tipo === 'DEPOSITO'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-destructive'
                "
                >{{ m.tipo === 'DEPOSITO' ? '+' : '−' }} {{ privateCurrency(m.valor) }}</span
              >
            </div>
            <p class="break-words text-xs text-muted-foreground">
              {{ formatFinancialDate(m.data) }} ·
              {{
                m.contaFinanceiraId
                  ? 'Transferência entre contas'
                  : m.tipo === 'DEPOSITO'
                    ? 'Entrada direta'
                    : 'Saída direta'
              }}{{ m.competencia ? ` · Agendamento ${formatFinancialMonth(m.competencia)}` : '' }}
            </p>
            <p v-if="m.observacao" class="break-words text-sm">{{ m.observacao }}</p>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <Button
              variant="outline"
              :disabled="historyRows.page <= 1"
              @click="selected && historico(selected, historyRows.page - 1)"
              >Anterior</Button
            ><span class="text-xs">{{ historyRows.page }} de {{ historyRows.totalPages }}</span
            ><Button
              variant="outline"
              :disabled="historyRows.page >= historyRows.totalPages"
              @click="selected && historico(selected, historyRows.page + 1)"
              >Próximo</Button
            >
          </div></template
        >
      </div></ModalView
    >
  </div>
</template>
