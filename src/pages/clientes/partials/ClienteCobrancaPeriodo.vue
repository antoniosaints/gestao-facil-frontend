<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { computed, h, nextTick, reactive, ref, watch } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { Copy, ExternalLink, FileDown, Link, Loader2, UserRound } from 'lucide-vue-next'
import ModalView from '@/components/formulario/ModalView.vue'
import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import DataTable from '@/components/tabela/DataTable.vue'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import AppRequirementNotice from '@/components/apps/AppRequirementNotice.vue'
import { useMercadoPagoAccess } from '@/composables/useMercadoPagoAccess'
import { ClienteRepository } from '@/repositories/cliente-repository'
import { ContaRepository } from '@/repositories/conta-repository'
import {
  financialDateInput,
  financialDateKey,
  financialDatePayload,
  formatFinancialDate,
} from '@/utils/financialDate'
import { formatCurrencyBR as money } from '@/utils/formatters'
import type {
  DividaCliente,
  LinkCobrancaCliente,
  SelecaoDividasCliente,
} from '@/types/clienteCobranca'
import { useToast } from 'vue-toastification'

const open = defineModel<boolean>('open', { default: false })
const props = defineProps<{ clienteId: number; clienteNome?: string; canGenerate: boolean }>()
const emit = defineEmits<{ generated: [] }>()
const toast = useToast()
const { ready, loading: checking, failed, refresh } = useMercadoPagoAccess()
const mode = ref('mes')
const month = ref(financialDateKey().slice(0, 7))
const start = ref<Date | string | null>(financialDateInput())
const end = ref<Date | string | null>(financialDateInput())
const filters = reactive({ inicio: '', fim: '', update: 0 })
const selected = ref<Record<number, DividaCliente>>({})
const requestKey = ref('')
const generated = ref<LinkCobrancaCliente>()
const generatedPanel = ref<HTMLElement | null>(null)
const incluirPixManual = ref(false)
const chavePix = ref('')
const loadingPix = ref(false)
const pixError = ref('')
async function carregarPix() {
  loadingPix.value = true
  pixError.value = ''
  try {
    const response = await ContaRepository.getParametros()
    chavePix.value = String(response?.data?.chavePix || '').trim()
  } catch {
    chavePix.value = ''
    pixError.value = 'Não foi possível carregar a chave PIX. Tente novamente.'
  } finally {
    loadingPix.value = false
  }
}
const error = ref('')
const busy = ref<'link' | 'pdf' | ''>('')
const rows = computed(() => Object.values(selected.value))
const total = computed(
  () => rows.value.reduce((sum, row) => sum + Math.round(Number(row.valor) * 100), 0) / 100,
)
const payload = computed<SelecaoDividasCliente>(() => ({
  inicio: filters.inicio,
  fim: filters.fim,
  parcelaIds: rows.value.map((row) => row.id).sort((a, b) => a - b),
}))
const locked = computed(() => Boolean(busy.value || generated.value))
function select(row: DividaCliente, checked: boolean | string) {
  if (locked.value) return
  const next = { ...selected.value }
  if (checked === true) next[row.id] = row
  else delete next[row.id]
  if (Object.keys(next).length > 500) {
    toast.warning('Selecione até 500 parcelas por vez.')
    return
  }
  selected.value = next
  requestKey.value = crypto.randomUUID()
  error.value = ''
}
function clearSelection() {
  selected.value = {}
  requestKey.value = crypto.randomUUID()
  error.value = ''
}
const columns: ColumnDef<DividaCliente>[] = [
  {
    id: 'select',
    enableHiding: false,
    enableSorting: false,
    header: ({ table }) =>
      h(Checkbox, {
        'aria-label': 'Selecionar parcelas desta página',
        disabled: locked.value || !table.getRowModel().rows.length,
        modelValue:
          table.getRowModel().rows.length > 0 &&
          table.getRowModel().rows.every((row) => Boolean(selected.value[row.original.id])),
        'onUpdate:modelValue': (value: boolean | string) =>
          table.getRowModel().rows.forEach((row) => select(row.original, value)),
      }),
    cell: ({ row }) =>
      h(Checkbox, {
        'aria-label': `Selecionar parcela ${row.original.id}`,
        disabled: locked.value,
        modelValue: Boolean(selected.value[row.original.id]),
        'onUpdate:modelValue': (value: boolean | string) => select(row.original, value),
      }),
  },
  {
    accessorKey: 'descricao',
    header: 'Descrição',
    enableSorting: false,
    cell: ({ row }) =>
      h('div', { class: 'min-w-32 max-w-72 whitespace-normal break-words' }, [
        h('p', { class: 'font-medium' }, row.original.lancamento.descricao),
        h(
          'p',
          { class: 'text-xs text-muted-foreground' },
          [row.original.lancamento.Uid, `Parcela ${row.original.numero}`, row.original.descricao]
            .filter(Boolean)
            .join(' · '),
        ),
      ]),
  },
  {
    accessorKey: 'vencimento',
    header: 'Vencimento',
    enableSorting: false,
    cell: ({ row }) => formatFinancialDate(row.original.vencimento),
  },
  {
    accessorKey: 'valor',
    header: 'A receber',
    enableSorting: false,
    cell: ({ row }) =>
      h('span', { class: 'font-semibold tabular-nums' }, money(row.original.valor)),
  },
]
function applyPeriod() {
  if (locked.value) return
  let inicio: string, fim: string
  if (mode.value === 'mes') {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month.value)) {
      error.value = 'Selecione um mês válido.'
      return
    }
    inicio = `${month.value}-01`
    const [year, m] = month.value.split('-').map(Number)
    fim = `${month.value}-${new Date(year, m, 0).getDate()}`
  } else {
    if (!start.value || !end.value) {
      error.value = 'Informe as duas datas do período.'
      return
    }
    inicio = financialDatePayload(start.value)
    fim = financialDatePayload(end.value)
  }
  if (!inicio || !fim || inicio > fim) {
    error.value = 'Informe um período válido, com início anterior ao fim.'
    return
  }
  clearSelection()
  filters.inicio = inicio
  filters.fim = fim
  filters.update++
}
watch(
  open,
  (active) => {
    if (!active) return
    void carregarPix()
    if (generated.value) return
    month.value = financialDateKey().slice(0, 7)
    mode.value = 'mes'
    applyPeriod()
    if (props.canGenerate) void refresh()
  },
  { immediate: true },
)
function updateOpen(value: boolean) {
  if (!busy.value) open.value = value
}
async function message(cause: any) {
  let body = cause?.response?.data
  if (body instanceof Blob) {
    try {
      body = JSON.parse(await body.text())
    } catch {
      /* Preserve generic error. */
    }
  }
  return body?.message || 'Não foi possível concluir. Tente novamente.'
}
async function generate() {
  if (!rows.value.length || !props.canGenerate || !ready.value || busy.value) return
  busy.value = 'link'
  error.value = ''
  try {
    generated.value = await ClienteRepository.gerarLinkPeriodo(props.clienteId, {
      ...payload.value,
      chave: requestKey.value,
    })
    await nextTick()
    generatedPanel.value?.scrollIntoView?.({ block: 'nearest' })
    emit('generated')
    toast.success('Link de pagamento gerado para as parcelas selecionadas.')
  } catch (cause) {
    error.value = await message(cause)
  } finally {
    busy.value = ''
  }
}
async function exportPdf() {
  if (!rows.value.length || busy.value) return
  if (incluirPixManual.value && !chavePix.value) {
    error.value = 'Cadastre e confira a chave PIX nas configurações antes de exportar.'
    return
  }
  busy.value = 'pdf'
  error.value = ''
  try {
    const response = await ClienteRepository.exportarDividasPdf(props.clienteId, {
      ...payload.value,
      cobrancaId: generated.value?.id,
      selecaoChave: incluirPixManual.value ? undefined : generated.value?.selecaoChave,
      incluirPixManual: incluirPixManual.value,
      chavePixEsperada: incluirPixManual.value ? chavePix.value : undefined,
    })
    const url = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `valores-cliente-${props.clienteId}-${filters.inicio}-${filters.fim}.pdf`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    toast.success('PDF dos valores selecionados exportado.')
  } catch (cause) {
    error.value = await message(cause)
  } finally {
    busy.value = ''
  }
}
async function copyLink() {
  try {
    await navigator.clipboard.writeText(generated.value!.paymentLink)
    toast.success('Link copiado.')
  } catch {
    toast.error('Não foi possível copiar. Selecione o link para copiar manualmente.')
  }
}
function newSelection() {
  if (busy.value) return
  generated.value = undefined
  clearSelection()
  filters.update++
}
</script>

<template>
  <ModalView
    :open="open"
    @update:open="updateOpen"
    title="Cobrar e exportar valores"
    size="4xl"
    content-class="gap-0"
    header-class="shrink-0 px-4 pt-5 text-left sm:px-6"
    body-class="overflow-y-auto overscroll-contain px-4 py-4 sm:px-6"
  >
    <template #description>
      <span class="mt-2 flex items-center gap-1.5 text-sm">
        <UserRound class="size-4 shrink-0" aria-hidden="true" />
        <span class="break-words">{{ clienteNome || 'Cliente' }}</span>
      </span>
    </template>
    <div class="min-w-0 space-y-4">
      <div
        class="grid items-end gap-3 rounded-xl bg-muted/50 p-3 sm:grid-cols-[8rem_minmax(0,1fr)_auto]"
      >
        <div class="space-y-1.5">
          <Label for="cobranca-period-mode">Filtrar por</Label
          ><Select v-model="mode" :disabled="locked"
            ><SelectTrigger id="cobranca-period-mode"><SelectValue /></SelectTrigger
            ><SelectContent
              ><SelectItem value="mes">Mês</SelectItem
              ><SelectItem value="periodo">Período</SelectItem></SelectContent
            ></Select
          >
        </div>
        <div v-if="mode === 'mes'" class="space-y-1.5">
          <Label for="cobranca-month">Mês de vencimento</Label
          ><Input
            id="cobranca-month"
            type="month"
            class="dark:[color-scheme:dark]"
            v-model="month"
            :disabled="locked"
          />
        </div>
        <fieldset v-else :disabled="locked" class="grid min-w-0 gap-3 md:grid-cols-2">
          <div class="space-y-1.5">
            <Label for="dp-input-cobranca-start">De</Label
            ><Calendarpicker
              id="cobranca-start"
              aria-label="Data inicial"
              v-model="start"
              :teleport="true"
              :disabled="locked"
            />
          </div>
          <div class="space-y-1.5">
            <Label for="dp-input-cobranca-end">Até</Label
            ><Calendarpicker
              id="cobranca-end"
              aria-label="Data final"
              v-model="end"
              :teleport="true"
              :disabled="locked"
            />
          </div>
        </fieldset>
        <Button variant="outline" :disabled="locked" @click="applyPeriod">Aplicar período</Button>
      </div>
      <section v-if="open && filters.inicio" aria-label="Parcelas em aberto">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 class="text-sm font-semibold">Parcelas em aberto</h3>
          <span class="text-xs tabular-nums text-muted-foreground">
            Vencimento de {{ formatFinancialDate(filters.inicio) }} a
            {{ formatFinancialDate(filters.fim) }}
          </span>
        </div>
        <DataTable
          compact
          :fixed-filter-keys="['inicio', 'fim']"
          class="customer-debts-table"
          record-label="parcelas"
          :key="`${clienteId}:${filters.inicio}:${filters.fim}:${filters.update}`"
          :api="`/clientes/${clienteId}/dividas-periodo`"
          :state-key="`cliente-dividas:${clienteId}:${filters.inicio}:${filters.fim}`"
          :columns="columns"
          :filters="filters"
          feedback="subtle"
          search-placeholder="Buscar descrição…"
          :column-labels="{ descricao: 'Descrição', vencimento: 'Vencimento', valor: 'A receber' }"
          empty-title="Nenhum valor em aberto neste período"
          empty-description="Escolha outro mês ou período para consultar os vencimentos."
        />
        <p class="mt-2 text-xs text-muted-foreground">
          Selecione até 500 parcelas. A seleção é mantida ao trocar de página.
        </p>
      </section>
      <section class="space-y-2 border-t pt-3">
        <label class="flex items-center gap-2 text-sm font-medium"
          ><Checkbox
            v-model="incluirPixManual"
            :disabled="Boolean(busy) || loadingPix || !chavePix"
            aria-label="Incluir PIX manual no PDF"
          />Incluir PIX manual no PDF</label
        >
        <p v-if="loadingPix" class="text-xs text-muted-foreground">
          Carregando chave PIX das configurações…
        </p>
        <div v-else-if="pixError" class="text-xs">
          <p>{{ pixError }}</p>
          <Button variant="outline" size="sm" @click="carregarPix">Recarregar chave PIX</Button>
        </div>
        <p v-else-if="!chavePix" class="text-xs text-muted-foreground">
          Cadastre uma chave PIX nas configurações da conta para usar esta opção.
        </p>
        <template v-if="incluirPixManual"
          ><Input aria-label="Chave PIX salva" :model-value="chavePix" readonly />
          <p class="text-xs text-muted-foreground">
            O PDF mostra esta chave e o QR Code com o total selecionado, em vez do checkout. Confira
            o comprovante antes de dar baixa no financeiro.
          </p></template
        >
      </section>
      <div
        v-if="generated"
        ref="generatedPanel"
        class="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4"
      >
        <p class="font-semibold">Link de pagamento pronto para enviar</p>
        <p class="text-xs text-muted-foreground">
          {{ privateCurrency(generated.total) }} · válido até
          {{ formatFinancialDate(generated.vencimento, true) }}. O pagamento confirmado dá baixa nas
          parcelas selecionadas.
        </p>
        <Input
          aria-label="Link de pagamento gerado"
          :model-value="generated.paymentLink"
          readonly
        />
        <div class="flex flex-wrap gap-2">
          <Button @click="copyLink"><Copy class="h-4 w-4" />Copiar link</Button
          ><Button as-child variant="outline"
            ><a :href="generated.paymentLink" target="_blank" rel="noopener noreferrer"
              ><ExternalLink class="h-4 w-4" />Abrir pagamento</a
            ></Button
          ><Button variant="ghost" :disabled="Boolean(busy)" @click="newSelection"
            >Nova seleção</Button
          >
        </div>
        <p class="text-xs text-muted-foreground">
          O cliente escolhe PIX, boleto ou outro meio no Mercado Pago. A cobrança aparece no sistema
          apenas quando o Mercado Pago informar a criação do pagamento. O PDF pode incluir o
          checkout ou PIX manual.
        </p>
      </div>
      <template v-else-if="canGenerate">
        <p v-if="checking" class="text-sm text-muted-foreground flex items-center gap-2">
          <Loader2 class="h-4 w-4 animate-spin" />Verificando Mercado Pago…
        </p>
        <div v-else-if="failed" class="text-sm">
          <p>Não foi possível verificar a integração de pagamento.</p>
          <Button variant="outline" size="sm" @click="refresh">Tentar novamente</Button>
        </div>
        <AppRequirementNotice
          v-else-if="!ready"
          app="mercado-pago"
          :configured="false"
          @navigate="open = false"
        />
        <p v-else class="text-xs text-muted-foreground">
          O cliente escolhe como pagar no Mercado Pago. Gerar o link não cria uma cobrança no
          sistema. Você pode exportar o PDF com ou sem PIX manual.
        </p>
      </template>
    </div>
    <template #footer>
      <p
        v-if="error"
        role="alert"
        class="mb-3 rounded-lg border border-destructive/30 bg-destructive/5 p-2 text-sm text-destructive"
      >
        {{ error }}
      </p>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex w-full flex-wrap items-center justify-between gap-x-3 md:w-auto">
          <div aria-live="polite" aria-atomic="true">
            <p class="text-xs text-muted-foreground">
              {{
                rows.length === 0
                  ? 'Nenhuma parcela selecionada'
                  : rows.length === 1
                    ? '1 parcela selecionada'
                    : `${rows.length} parcelas selecionadas`
              }}
            </p>
            <p class="text-xl font-semibold tracking-tight tabular-nums">{{ privateCurrency(total) }}</p>
          </div>
          <Button
            v-if="rows.length && !locked"
            type="button"
            variant="link"
            size="sm"
            class="px-1 text-xs"
            @click="clearSelection"
            >Limpar seleção</Button
          >
        </div>
        <div
          class="ml-auto grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-end"
        >
          <Button variant="secondary" :disabled="Boolean(busy)" @click="open = false">Fechar</Button
          ><Button variant="outline" :disabled="Boolean(busy) || !rows.length" @click="exportPdf"
            ><FileDown class="h-4 w-4" />{{
              busy === 'pdf' ? 'Exportando…' : 'Exportar PDF'
            }}</Button
          ><Button
            v-if="!generated && canGenerate"
            class="col-span-2"
            :disabled="Boolean(busy) || !rows.length || !ready || checking"
            @click="generate"
            ><Link class="h-4 w-4" />{{
              busy === 'link' ? 'Gerando…' : 'Gerar link de pagamento'
            }}</Button
          >
        </div>
      </div></template
    >
  </ModalView>
</template>

<style scoped>
.customer-debts-table :deep(table) {
  width: 100%;
}
.customer-debts-table :deep(thead th:first-child) {
  width: 2.5rem;
}
.customer-debts-table :deep(thead th:last-child),
.customer-debts-table :deep(tbody td:last-child:not([colspan])) {
  text-align: right;
  padding-right: 1rem;
}
</style>
