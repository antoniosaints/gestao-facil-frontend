<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { computed, ref, watch, type ComponentPublicInstance } from 'vue'
import { Copy, FileDown, Loader2, QrCode } from 'lucide-vue-next'
import { useToast } from 'vue-toastification'
import ModalView from '@/components/formulario/ModalView.vue'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import AppRequirementNotice from '@/components/apps/AppRequirementNotice.vue'
import { useMercadoPagoAccess } from '@/composables/useMercadoPagoAccess'
import { ClienteRepository } from '@/repositories/cliente-repository'
import { InadimplenciaRepository, type ContextoCobrancaRapida, type InadimplenciaItem, type PixInadimplencia } from '@/repositories/inadimplencia-repository'
import { financialDateKey, formatFinancialDate } from '@/utils/financialDate'

import { mensagemCobranca } from '@/utils/inadimplenciaMensagem'
import VariaveisMensagem from './VariaveisMensagem.vue'

const open = defineModel<boolean>('open', { default: false })
const props = defineProps<{ item: InadimplenciaItem | null; template: string }>()
const toast = useToast()
const { ready, loading: checking, failed, refresh } = useMercadoPagoAccess()
const contexto = ref<ContextoCobrancaRapida>()
const loading = ref(false)
const error = ref('')
const busy = ref('')
const scope = ref('lancamento')
const selected = ref<number[]>([])
const chave = ref('')
const pix = ref<(PixInadimplencia & { tipo: 'gateway' | 'manual' })>()
const pagamentoPdf = ref('nenhum')
const anexarPixMensagem = ref(true)
const template = ref('')
const textarea = ref<ComponentPublicInstance | null>(null)
const loadAttempt = ref(0)
let loadVersion = 0
const parcelas = computed(() => (contexto.value?.parcelas || []).filter(p => scope.value === 'cliente' || p.lancamento.id === props.item?.id))
const escolhidas = computed(() => parcelas.value.filter(p => selected.value.includes(p.id)))
const total = computed(() => escolhidas.value.reduce((sum, p) => sum + Math.round(p.valor * 100), 0) / 100)
const locked = computed(() => Boolean(busy.value || pix.value))
const payload = computed(() => {
  const dates = escolhidas.value.map(p => financialDateKey(p.vencimento)).sort()
  return { inicio: dates[0] || financialDateKey(), fim: dates.at(-1) || financialDateKey(), parcelaIds: [...selected.value].sort((a,b) => a-b) }
})
const mensagem = computed(() => {
  if (!contexto.value) return ''
  const rendered = mensagemCobranca(template.value, contexto.value.cliente, escolhidas.value, contexto.value.totais)
  return rendered && pix.value && anexarPixMensagem.value ? `${rendered}\n\nPIX copia e cola:\n${pix.value.payload}${pix.value.paymentLink ? `\nLink de pagamento: ${pix.value.paymentLink}` : ''}` : rendered
})

function selectIds(ids: number[]) {
  if (locked.value) return
  if (ids.length > 500) { toast.warning('Selecione até 500 parcelas por cobrança.'); return }
  selected.value = ids
  chave.value = crypto.randomUUID()
  error.value = ''
}
function selecionar(tipo: 'todas' | 'atrasadas') {
  selectIds(parcelas.value.filter(p => tipo === 'todas' || financialDateKey(p.vencimento) < financialDateKey()).map(p => p.id))
}
function toggle(id: number, value: boolean | 'indeterminate') {
  selectIds(value === true ? [...selected.value.filter(i => i !== id), id] : selected.value.filter(i => i !== id))
}
watch(scope, () => { if (!locked.value) selectIds([]) })
watch([open, () => props.item?.id, loadAttempt], async ([active]) => {
  const version = ++loadVersion
  if (!active || !props.item) return
  loading.value = true
  contexto.value = undefined
  pix.value = undefined
  busy.value = ''
  scope.value = 'lancamento'
  selected.value = []
  chave.value = crypto.randomUUID()
  error.value = ''
  pagamentoPdf.value = 'nenhum'
  anexarPixMensagem.value = true
  template.value = props.template
  try {
    const data = await InadimplenciaRepository.contextoCobranca(props.item.id)
    if (version !== loadVersion) return
    contexto.value = data
    selecionar('atrasadas')
    if (!selected.value.length) selecionar('todas')
    if (data.permitirCriacaoCobranca) void refresh()
  } catch (cause) { if (version === loadVersion) error.value = await message(cause) }
  finally { if (version === loadVersion) loading.value = false }
}, { immediate: true })

async function message(cause: any) {
  let data = cause?.response?.data
  if (data instanceof Blob) { try { data = JSON.parse(await data.text()) } catch { /* erro genérico */ } }
  return data?.message || 'Não foi possível concluir. Tente novamente.'
}
async function gerar(tipo: 'gateway' | 'manual') {
  if (!props.item || !selected.value.length || locked.value || !contexto.value) return
  if (tipo === 'gateway' && (!ready.value || !contexto.value.permitirCriacaoCobranca)) return
  if (tipo === 'manual' && !contexto.value.chavePix) return
  busy.value = tipo
  error.value = ''
  try {
    const data = tipo === 'gateway'
      ? await InadimplenciaRepository.gerarPix(props.item.id, { ...payload.value, chave: chave.value })
      : await InadimplenciaRepository.gerarPixManual(props.item.id, { ...payload.value, chavePixEsperada: contexto.value.chavePix })
    pix.value = { ...data, tipo }
    pagamentoPdf.value = tipo
    toast.success('PIX pronto para copiar ou incluir no PDF.')
  } catch (cause) { error.value = await message(cause) }
  finally { busy.value = '' }
}
async function copiar(text: string) {
  try { await navigator.clipboard.writeText(text); toast.success('Copiado.') }
  catch { toast.error('Não foi possível copiar. Selecione o texto e copie manualmente.') }
}
async function pdf() {
  if (!contexto.value || !selected.value.length || busy.value) return
  busy.value = 'pdf'
  error.value = ''
  try {
    const response = await ClienteRepository.exportarDividasPdf(contexto.value.cliente.id, {
      ...payload.value,
      cobrancaId: pagamentoPdf.value === 'gateway' ? pix.value?.id : undefined,
      incluirPixManual: pagamentoPdf.value === 'manual',
      chavePixEsperada: pagamentoPdf.value === 'manual' ? contexto.value.chavePix : undefined,
    })
    const url = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `cobranca-cliente-${contexto.value.cliente.id}.pdf`
    document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url)
    toast.success('PDF gerado com as parcelas selecionadas.')
  } catch (cause) { error.value = await message(cause) }
  finally { busy.value = '' }
}
function novaSelecao() { pix.value = undefined; pagamentoPdf.value = 'nenhum'; selectIds([]) }
function insertVariable(token: string) {
  const element = textarea.value?.$el as HTMLTextAreaElement | undefined
  const start = element?.selectionStart ?? template.value.length, end = element?.selectionEnd ?? start
  template.value = template.value.slice(0, start) + token + template.value.slice(end)
  requestAnimationFrame(() => { element?.focus(); element?.setSelectionRange(start + token.length, start + token.length) })
}
</script>

<template>
  <ModalView :open="open" @update:open="value => { if (!busy) open = value }" title="Cobrar cliente"
    :description="item?.cliente?.nome || 'PIX, PDF e mensagem de cobrança'" size="4xl" mobile-variant="dialog">
    <div class="space-y-4 px-4">
      <p v-if="loading" role="status" class="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 class="size-4 animate-spin" />Carregando parcelas…</p>
      <template v-if="contexto">
        <div class="flex flex-wrap items-end gap-2">
          <div class="w-full space-y-1 sm:w-auto sm:flex-1">
            <label for="cobranca-escopo" class="text-sm font-medium">Parcelas de</label>
            <Select v-model="scope" :disabled="locked"><SelectTrigger id="cobranca-escopo"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="lancamento">Este lançamento</SelectItem><SelectItem value="cliente">Todos os lançamentos do cliente</SelectItem></SelectContent>
            </Select>
          </div>
          <Button variant="outline" size="sm" :disabled="locked" @click="selecionar('atrasadas')">Todas atrasadas</Button>
          <Button variant="outline" size="sm" :disabled="locked" @click="selecionar('todas')">Todas em aberto</Button>
          <Button variant="ghost" size="sm" :disabled="locked" @click="selectIds([])">Limpar</Button>
        </div>
        <div class="max-h-60 divide-y overflow-y-auto rounded-lg border">
          <label v-for="p in parcelas" :key="p.id" class="flex cursor-pointer items-center gap-3 p-3 hover:bg-muted/30">
            <Checkbox :model-value="selected.includes(p.id)" :disabled="locked" :aria-label="`Selecionar parcela ${p.id}`" @update:model-value="value => toggle(p.id, value)" />
            <span class="min-w-0 flex-1 text-sm"><span class="block truncate font-medium">{{ p.lancamento.descricao }}</span>
              <span class="text-xs text-muted-foreground">Parcela {{ p.numero }} · {{ formatFinancialDate(p.vencimento) }}</span>
              <span v-if="financialDateKey(p.vencimento) < financialDateKey()" class="ml-2 text-xs text-red-600 dark:text-red-400">Atrasada</span>
            </span><span class="shrink-0 text-sm tabular-nums">{{ privateCurrency(p.valor) }}</span>
          </label>
          <p v-if="!parcelas.length" class="p-4 text-sm text-muted-foreground">Nenhuma parcela em aberto neste lançamento.</p>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/30 p-3 text-sm" aria-live="polite">
          <span>{{ selected.length }} parcela(s) selecionada(s)</span><strong class="text-lg tabular-nums">{{ privateCurrency(total) }}</strong>
        </div>
        <div v-if="!pix" class="space-y-3">
          <div class="flex flex-wrap gap-2">
            <Button :disabled="!selected.length || Boolean(busy) || !ready || checking || !contexto.permitirCriacaoCobranca" @click="gerar('gateway')"><QrCode class="size-4" />{{ busy === 'gateway' ? 'Gerando…' : 'Gerar PIX Mercado Pago' }}</Button>
            <Button variant="outline" :disabled="!selected.length || Boolean(busy) || !contexto.chavePix" @click="gerar('manual')"><QrCode class="size-4" />{{ busy === 'manual' ? 'Gerando…' : 'Gerar PIX manual' }}</Button>
          </div>
          <p v-if="!contexto.permitirCriacaoCobranca" class="text-xs text-muted-foreground">A criação de cobranças por gateway está desativada nas configurações.</p>
          <p v-else-if="checking" class="text-xs text-muted-foreground">Verificando Mercado Pago…</p>
          <div v-else-if="failed" class="text-xs text-muted-foreground">Não foi possível verificar o gateway. <Button size="sm" variant="link" @click="refresh">Tentar novamente</Button></div>
          <AppRequirementNotice v-else-if="!ready" app="mercado-pago" :configured="false" @navigate="open = false" />
          <p class="text-xs text-muted-foreground">PIX manual usa a chave salva nas configurações{{ contexto.chavePix ? `: ${contexto.chavePix}.` : '. Cadastre a chave para habilitar.' }} A baixa é feita após conferir o recebimento.</p>
        </div>
        <section v-else class="flex flex-col gap-4 rounded-lg border p-4 sm:flex-row">
          <img :src="pix.qrCode" alt="QR Code PIX das parcelas selecionadas" class="size-36 self-center rounded bg-white p-1" />
          <div class="min-w-0 flex-1 space-y-2">
            <p class="font-medium">PIX {{ pix.tipo === 'gateway' ? 'Mercado Pago' : 'manual' }} · {{ privateCurrency(pix.total) }}</p>
            <p class="text-xs text-muted-foreground">{{ pix.tipo === 'gateway' ? 'Confirmação automática pelo gateway.' : 'Confira o comprovante antes de efetivar o pagamento no sistema.' }}<span v-if="pix.vencimento"> Válido até {{ formatFinancialDate(pix.vencimento, true) }}.</span></p>
            <Textarea aria-label="PIX copia e cola" :model-value="pix.payload" readonly rows="2" class="text-xs" />
            <div class="flex flex-wrap gap-2"><Button size="sm" @click="copiar(pix.payload)"><Copy class="size-4" />Copiar PIX</Button><Button size="sm" variant="outline" :disabled="Boolean(busy)" @click="novaSelecao">Nova seleção</Button></div>
          </div>
        </section>
        <div class="flex flex-wrap items-end gap-2 rounded-lg border p-3">
          <div class="w-full space-y-1 sm:w-auto sm:flex-1"><label for="pagamento-pdf" class="text-sm font-medium">Pagamento no PDF</label>
            <Select v-model="pagamentoPdf" :disabled="Boolean(busy)"><SelectTrigger id="pagamento-pdf"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="nenhum">Sem dados de pagamento</SelectItem><SelectItem v-if="contexto.chavePix" value="manual">PIX manual das configurações</SelectItem><SelectItem v-if="pix?.tipo === 'gateway'" value="gateway">PIX do gateway gerado acima</SelectItem></SelectContent>
            </Select>
          </div><Button variant="outline" :disabled="!selected.length || Boolean(busy)" @click="pdf"><FileDown class="size-4" />{{ busy === 'pdf' ? 'Gerando…' : 'Gerar PDF' }}</Button>
        </div>
        <section class="space-y-2">
          <label for="modelo-cobranca" class="text-sm font-medium">Mensagem do template</label>
          <Textarea id="modelo-cobranca" ref="textarea" v-model="template" rows="3" />
          <VariaveisMensagem @insert="insertVariable" />
          <label v-if="pix" class="flex items-center gap-2 text-sm"><Checkbox v-model="anexarPixMensagem" />Incluir PIX na mensagem copiada</label>
          <Textarea aria-label="Mensagem pronta para copiar" :model-value="mensagem" readonly rows="4" />
          <Button variant="outline" :disabled="!mensagem" @click="copiar(mensagem)"><Copy class="size-4" />Copiar mensagem pronta</Button>
        </section>
      </template>
      <div v-if="error" role="alert" class="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">{{ error }}
        <Button v-if="!contexto && !loading" variant="outline" size="sm" class="ml-2" @click="loadAttempt++">Tentar novamente</Button>
      </div>
    </div>
    <template #footer><div class="flex justify-end"><Button variant="secondary" :disabled="Boolean(busy)" @click="open = false">Fechar</Button></div></template>
  </ModalView>
</template>
