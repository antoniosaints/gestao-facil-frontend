<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import ConfirmarLimiteCartaoDialog from '@/components/financeiro/ConfirmarLimiteCartaoDialog.vue'
import { useConfirmacaoLimiteCartao } from '@/composables/useConfirmacaoLimiteCartao'

import { financialDatePayload, formatFinancialDate } from '@/utils/financialDate'

import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import ModalView from '@/components/formulario/ModalView.vue'
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { isFinancialPlanningActive } from '@/layouts/moduleAccess'
import VinculoCartaoLancamento from '@/components/financeiro/VinculoCartaoLancamento.vue'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { computed, ref, watch } from 'vue'
import { vMaska } from '@/lib/maska'
import { moneyMaskOptions } from '@/lib/imaska'
import type { ClientesFornecedores, FormularioLancamento } from '@/types/schemas'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { POSITION, useToast } from 'vue-toastification'
import { formatToNumberValue } from '@/utils/formatters'
import { useClientesStore } from '@/stores/clientes/useClientes'
import { useUiStore } from '@/stores/ui/uiStore'
import { IaRepository, isIaQuotaError } from '@/repositories/ia-repository'
import { ArrowLeftRight, LoaderCircle, Repeat, Sparkles } from 'lucide-vue-next'
import FormularioContas from '../modais/FormularioContas.vue'
import FormularioCategorias from '../modais/FormularioCategorias.vue'

const limiteCartao = useConfirmacaoLimiteCartao()
const store = useLancamentosStore()
const storeUi = useUiStore()
const cartoesVisiveis = computed(() => isFinancialPlanningActive('cartoes', storeUi))

// ---- Fase 3: sugestão de categoria por IA (só com o app core-ia ativo) ----
const iaFinanceiroAtivo = computed(() => storeUi.hasActiveModule('core-ia'))
const categoriaIa = ref<{ loading: boolean; sugestao: { id: number; nome: string } | null }>({
  loading: false,
  sugestao: null,
})

async function sugerirCategoriaIa() {
  const descricao = (store.form.descricao || '').trim()
  if (!descricao) {
    toast.warning('Preencha a descrição para sugerir a categoria.')
    return
  }
  try {
    categoriaIa.value.loading = true
    categoriaIa.value.sugestao = null
    const valor = formatToNumberValue(store.form.valorTotal)
    const r = await IaRepository.categorizarLancamento({
      descricao,
      valor: Number.isFinite(valor) ? valor : null,
      tipo: (store.form.tipo as 'RECEITA' | 'DESPESA') || null,
    })
    if (r.categoria) {
      categoriaIa.value.sugestao = r.categoria
    } else {
      toast.info('A IA não encontrou uma categoria adequada entre as cadastradas.')
    }
  } catch (error: any) {
    if (isIaQuotaError(error)) {
      toast.error('Limite mensal de IA do plano atingido. Fale com o administrador.')
    } else {
      toast.error(error?.response?.data?.message || 'Não foi possível sugerir a categoria.')
    }
  } finally {
    categoriaIa.value.loading = false
  }
}

function aplicarCategoriaIa() {
  if (categoriaIa.value.sugestao) {
    store.form.categoriaId = categoriaIa.value.sugestao.id
    categoriaIa.value.sugestao = null
  }
}
const storeCliente = useClientesStore()
const toast = useToast()

// Auto-seleciona no formulário o registro recém-criado pelos modais rápidos.
function abrirCadastroClienteLancamento() {
  storeCliente.openSave((novo: ClientesFornecedores) => {
    if (novo?.id != null) store.form.clienteId = Number(novo.id)
  })
}

function aplicarCategoriaCriada(id: number) {
  store.form.categoriaId = id
}

function aplicarContaCriada(id: number) {
  store.form.contasFinanceiroId = id
}
const erros = ref<{ [key: string]: string }>({})

const params = ref<{
  metodo: 'AVISTA' | 'PARCELADO' | 'RECORRENTE'
  lancamentoEfetivado: boolean
  hasEntrada: boolean
}>({
  metodo: 'AVISTA',
  lancamentoEfetivado: false,
  hasEntrada: false,
})

const isEditMode = computed(() => Boolean(store.form.id))
const criarContrapartida = ref(false)
const cartaoCreditoId = ref<string | number | null>(null)
watch(cartoesVisiveis, visible => { if (!visible) cartaoCreditoId.value = null })
watch([() => store.form.formaPagamento, () => store.form.tipo, () => params.value.metodo], () => { if (store.form.formaPagamento !== 'CREDITO' || store.form.tipo !== 'DESPESA' || params.value.metodo === 'RECORRENTE') cartaoCreditoId.value = null })
watch(cartaoCreditoId, id => { if (id) { store.form.formaPagamento = 'CREDITO'; params.value.lancamentoEfetivado = false; params.value.hasEntrada = false; store.form.valorEntrada = ''; store.form.periodoParcelamento = 'MENSAL'; criarContrapartida.value = false; store.form.ignorado = false } })
const salvando = ref(false)
let tentativaPar: { assinatura: string; chave: string } | null = null
const modalOpen = computed({
  get: () => store.openModal,
  set: (open: boolean) => { if (!salvando.value) store.openModal = open },
})
watch(isEditMode, (editing) => { if (editing) { criarContrapartida.value = false; tentativaPar = null } })
const isRecorrente = computed(() => params.value.metodo === 'RECORRENTE')
const recorrencia = computed(() => store.form.recorrencia!)
const podeNotificarCliente = computed(
  () => (store.form.tipo === 'RECEITA' || criarContrapartida.value) && Boolean(store.form.clienteId),
)

const title = computed(() => {
  if (isEditMode.value) return 'Editar lançamento'
  if (criarContrapartida.value) return 'Lançar receita e despesa'
  const tipo = store.form.tipo === 'RECEITA' ? 'receita' : 'despesa'
  if (params.value.metodo === 'PARCELADO') return `Lançamento parcelado (${tipo})`
  if (params.value.metodo === 'RECORRENTE') return `Lançamento recorrente (${tipo})`
  return `Lançamento de ${tipo}`
})

const description = computed(() =>
  isEditMode.value
    ? 'Edite as informações do lançamento'
    : criarContrapartida.value
      ? 'Crie os dois lançamentos com os mesmos dados. Alterações e baixas posteriores são individuais.'
      : 'Preencha os campos abaixo',
)

const valorInputLabel = computed(() => {
  if (isRecorrente.value) return 'Valor de cada ocorrência *'
  if (params.value.metodo === 'PARCELADO' && store.form.modoValorParcelamento === 'FIXO_PARCELA') {
    return 'Valor de cada parcela *'
  }
  return 'Valor Total *'
})

const descontoDesabilitado = computed(
  () =>
    isRecorrente.value ||
    (params.value.metodo === 'PARCELADO' && store.form.modoValorParcelamento === 'FIXO_PARCELA'),
)

const intervaloPersonalizadoAtivo = computed(
  () => params.value.metodo === 'PARCELADO' && store.form.periodoParcelamento === 'PERSONALIZADO',
)

const intervaloRecorrenciaAtivo = computed(
  () => isRecorrente.value && recorrencia.value.frequencia === 'PERSONALIZADO',
)

// Grade da recorrência: cada linha fecha exatamente 12 colunas em toda combinação
// (com/sem intervalo personalizado, com/sem geração automática).
// Linha 1: frequência [+ a cada dias] + data de fim.
// Linha 2: mínimo + máximo [+ dias de antecedência] + switch da automação.
const colFrequencia = computed(() =>
  intervaloRecorrenciaAtivo.value ? 'col-span-12 md:col-span-5' : 'col-span-12 md:col-span-6',
)
const colIntervaloRecorrencia = 'col-span-4 md:col-span-2'
const colDataFimRecorrencia = computed(() =>
  intervaloRecorrenciaAtivo.value ? 'col-span-8 md:col-span-5' : 'col-span-12 md:col-span-6',
)
const colLimiteRecorrencia = computed(() =>
  recorrencia.value.geracaoAutomatica ? 'col-span-4 md:col-span-2' : 'col-span-12 sm:col-span-6 md:col-span-3',
)
const colAutomacaoRecorrencia = 'col-span-12 md:col-span-6'

const labelDataPrincipal = computed(() => {
  if (cartaoCreditoId.value) return 'Data da compra'
  if (isRecorrente.value) return 'Data de início'
  return params.value.metodo === 'AVISTA' ? 'Data vencimento' : 'Data primeira parcela'
})

const descricaoFrequencia = computed(() => {
  switch (recorrencia.value.frequencia) {
    case 'DIARIO':
      return 'diária'
    case 'SEMANAL':
      return 'semanal'
    case 'QUINZENAL':
      return 'quinzenal'
    case 'TRIMESTRAL':
      return 'trimestral'
    case 'SEMESTRAL':
      return 'semestral'
    case 'ANUAL':
      return 'anual'
    case 'PERSONALIZADO':
      return `a cada ${recorrencia.value.intervaloDias || 0} dia(s)`
    case 'MENSAL':
    default:
      return 'mensal'
  }
})

watch(podeNotificarCliente, (enabled) => {
  if (!enabled) store.form.notificarClienteVencimento = false
})

const valorInformado = computed(() => formatToNumberValue(store.form.valorTotal))
const valorEntrada = computed(() => formatToNumberValue(store.form.valorEntrada))
const desconto = computed(() => formatToNumberValue(store.form.desconto))
const parcelasQuantidade = computed(() => Number(store.form.parcelas || 1))

const ocorrenciasIniciais = computed(() => Math.max(1, Number(recorrencia.value.minimoGerado || 1)))

const valorParcelaResumo = computed(() => {
  if (isRecorrente.value) return valorInformado.value
  if (params.value.metodo === 'AVISTA') return valorInformado.value - desconto.value
  if (store.form.modoValorParcelamento === 'FIXO_PARCELA') return valorInformado.value

  const total = valorInformado.value - desconto.value - valorEntrada.value
  return parcelasQuantidade.value > 0 ? total / parcelasQuantidade.value : 0
})

const totalResumo = computed(() => {
  if (isRecorrente.value) return valorInformado.value * ocorrenciasIniciais.value
  if (params.value.metodo === 'AVISTA') return valorInformado.value - desconto.value
  if (store.form.modoValorParcelamento === 'FIXO_PARCELA') {
    return valorEntrada.value + valorInformado.value * parcelasQuantidade.value
  }
  return valorInformado.value - desconto.value
})

const descricaoPeriodo = computed(() => {
  switch (store.form.periodoParcelamento) {
    case 'DIARIO':
      return 'diário'
    case 'SEMANAL':
      return 'semanal'
    case 'QUINZENAL':
      return 'quinzenal'
    case 'PERSONALIZADO':
      return `a cada ${store.form.intervaloDiasPersonalizado || 0} dia(s)`
    case 'MENSAL':
    default:
      return 'mensal'
  }
})

async function submitFormulario() {
  if (isEditMode.value) {
    await LancamentosRepository.atualizarLancamento(store.form.id!, {
      categoriaId: store.form.categoriaId,
      clienteId: store.form.clienteId,
      descricao: store.form.descricao,
      dataLancamento: store.form.dataLancamento,
      contasFinanceiroId: store.form.contasFinanceiroId,
      formaPagamento: store.form.formaPagamento,
    })
    store.openModal = false
    store.updateTable()
    store.reset()
    params.value = { metodo: 'AVISTA', lancamentoEfetivado: false, hasEntrada: false }
    toast.success('Lançamento atualizado com sucesso')
    return
  }

  if (params.value.hasEntrada && valorEntrada.value >= totalResumo.value) {
    toast.error('O valor de entrada deve ser menor que o valor total', {
      timeout: 3000,
      position: POSITION.BOTTOM_RIGHT,
    })
    return
  }

  if (!descontoDesabilitado.value && desconto.value >= valorInformado.value) {
    toast.error('O desconto não pode ser maior que o valor total', {
      timeout: 3000,
      position: POSITION.BOTTOM_RIGHT,
    })
    return
  }

  const data = {
    categoriaId: store.form.categoriaId,
    clienteId: store.form.clienteId,
    descricao: store.form.descricao,
    contasFinanceiroId: store.form.contasFinanceiroId,
    dataEntrada: params.value.hasEntrada ? store.form.dataEntrada : null,
    dataLancamento: store.form.dataLancamento,
    desconto: descontoDesabilitado.value ? 0 : formatToNumberValue(store.form.desconto),
    lancamentoEfetivado: params.value.lancamentoEfetivado,
    tipoLancamentoModo: params.value.metodo,
    formaPagamento: store.form.formaPagamento,
    parcelas: params.value.metodo === 'PARCELADO' ? store.form.parcelas : 1,
    valorEntrada: params.value.hasEntrada ? formatToNumberValue(store.form.valorEntrada) : 0,
    tipo: store.form.tipo,
    valorTotal: formatToNumberValue(store.form.valorTotal),
    periodoParcelamento:
      params.value.metodo === 'PARCELADO' ? store.form.periodoParcelamento : 'MENSAL',
    intervaloDiasPersonalizado:
      params.value.metodo === 'PARCELADO' && store.form.periodoParcelamento === 'PERSONALIZADO'
        ? Number(store.form.intervaloDiasPersonalizado || 0)
        : null,
    modoValorParcelamento:
      params.value.metodo === 'PARCELADO' ? store.form.modoValorParcelamento : 'TOTAL',
    notificarVencimento: Boolean(store.form.notificarVencimento),
    notificarClienteVencimento:
      podeNotificarCliente.value && Boolean(store.form.notificarClienteVencimento),
    ignorado: Boolean(store.form.ignorado),
    recorrencia: isRecorrente.value
      ? {
          frequencia: recorrencia.value.frequencia,
          intervaloDias: intervaloRecorrenciaAtivo.value
            ? Number(recorrencia.value.intervaloDias || 0)
            : null,
          dataInicio: store.form.dataLancamento,
          dataFim: recorrencia.value.dataFim || null,
          minimoGerado: Number(recorrencia.value.minimoGerado || 1),
          maximoEmAberto: Number(recorrencia.value.maximoEmAberto || 6),
          geracaoAutomatica: Boolean(recorrencia.value.geracaoAutomatica),
          diasAntecedencia: Number(recorrencia.value.diasAntecedencia || 0),
        }
      : undefined,
  } as FormularioLancamento & {
    lancamentoEfetivado: boolean
    tipoLancamentoModo: 'AVISTA' | 'PARCELADO' | 'RECORRENTE'
  }

  if (cartaoCreditoId.value) {
    Object.assign(data, { cartaoCreditoId: Number(cartaoCreditoId.value), lancamentoEfetivado: false, valorEntrada: 0, ignorado: false, periodoParcelamento: 'MENSAL' })
  }
  const lancouPar = criarContrapartida.value
  if (lancouPar) {
    const assinatura = JSON.stringify(data)
    if (tentativaPar?.assinatura !== assinatura) tentativaPar = { assinatura, chave: crypto.randomUUID() }
    await LancamentosRepository.saveComContrapartida({ ...data, chaveOperacao: tentativaPar.chave })
  } else {
    const result = await limiteCartao.executar(confirmacao => LancamentosRepository.save({ ...data, ...(confirmacao ? { confirmacaoLimiteCartao: confirmacao } : {}) }))
    if (result.cancelado) return
  }
  store.openModal = false
  store.updateTable()
  store.reset({ preserveBatchFields: true, preserveDate: true })
  params.value = { metodo: 'AVISTA', lancamentoEfetivado: false, hasEntrada: false }
  toast.success(lancouPar ? 'Receita e despesa cadastradas com sucesso' : 'Lançamento cadastrado com sucesso')
}

const validar = () => {
  erros.value = {}

  if (!store.form.descricao?.trim()) erros.value.descricao = 'A descrição é obrigatória.'
  if (!store.form.categoriaId) erros.value.categoriaId = 'A categoria é obrigatória.'
  if (!store.form.contasFinanceiroId)
    erros.value.contasFinanceiroId = 'A conta financeira é obrigatória.'
  if (
    !store.form.dataLancamento ||
    Number.isNaN(new Date(store.form.dataLancamento).getTime())
  ) {
    erros.value.dataLancamento = 'A data é obrigatória.'
  }

  if (isEditMode.value) return

  if (params.value.metodo === 'PARCELADO' && parcelasQuantidade.value < 1) {
    erros.value.parcelas = 'Informe ao menos 1 parcela.'
  }

  if (intervaloPersonalizadoAtivo.value && Number(store.form.intervaloDiasPersonalizado || 0) < 1) {
    erros.value.intervaloDiasPersonalizado = 'Informe a quantidade de dias personalizada.'
  }

  if (isRecorrente.value) {
    if (intervaloRecorrenciaAtivo.value && Number(recorrencia.value.intervaloDias || 0) < 1) {
      erros.value.intervaloDiasRecorrencia = 'Informe a quantidade de dias da recorrência.'
    }

    if (Number(recorrencia.value.minimoGerado || 0) < 1) {
      erros.value.minimoGerado = 'O mínimo em aberto deve ser de ao menos 1.'
    }

    if (Number(recorrencia.value.maximoEmAberto || 0) < Number(recorrencia.value.minimoGerado || 1)) {
      erros.value.maximoEmAberto = 'O máximo em aberto não pode ser menor que o mínimo.'
    }

    if (
      recorrencia.value.dataFim &&
      store.form.dataLancamento &&
      new Date(recorrencia.value.dataFim) < new Date(store.form.dataLancamento)
    ) {
      erros.value.dataFimRecorrencia = 'A data de fim deve ser posterior ao início.'
    }
  }
}

const formularioValido = computed(() => Object.keys(erros.value).length === 0)

const submit = async () => {
  if (salvando.value) return
  validar()
  if (!formularioValido.value) return

  try {
    salvando.value = true
    await submitFormulario()
  } catch (error: any) {
    console.log(error)
    toast.error(error?.response?.data?.message || 'Erro ao salvar o lançamento!')
  } finally {
    salvando.value = false
  }
}

watch(
  () => params.value.hasEntrada,
  () => {
    if (!params.value.hasEntrada) {
      store.form.valorEntrada = ''
      store.form.dataEntrada = ''
    }
  },
)

watch(
  () => params.value.metodo,
  (value) => {
    if (value !== 'PARCELADO') {
      store.form.parcelas = 1
      store.form.periodoParcelamento = 'MENSAL'
      store.form.intervaloDiasPersonalizado = null
      store.form.modoValorParcelamento = 'TOTAL'
      params.value.hasEntrada = false
    }

    // Recorrente usa valor fixo por ocorrência: desconto e entrada não se aplicam.
    if (value === 'RECORRENTE') {
      store.form.desconto = ''
    }
  },
)

watch(
  () => store.form.modoValorParcelamento,
  (value) => {
    if (value === 'FIXO_PARCELA') {
      store.form.desconto = ''
    }
  },
)

watch(
  () => store.openModal,
  (open) => {
    if (!open) {
      limiteCartao.cancelar()
      criarContrapartida.value = false
      cartaoCreditoId.value = null
      tentativaPar = null
      erros.value = {}
      params.value = { metodo: 'AVISTA', lancamentoEfetivado: false, hasEntrada: false }
    }
  },
)
</script>

<template>
  <ConfirmarLimiteCartaoDialog :aviso="limiteCartao.aviso.value" @decisao="limiteCartao.responder" />
  <ModalView v-model:open="modalOpen" :title="title" :description="description" :size="isEditMode ? '2xl' : '4xl'"
    content-class="max-h-[92dvh]" body-class="grid min-h-0 gap-4 overflow-y-auto px-2 py-4">
    <template v-if="!isEditMode" #header-actions>
      <label
        for="ignorarLancamentoCalculos"
        class="flex shrink-0 cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium dark:bg-card-dark"
      >
        <Switch id="ignorarLancamentoCalculos" v-model="store.form.ignorado" :disabled="salvando || Boolean(cartaoCreditoId) || (storeUi.can?.('financeiro:ignorar_financeiro') === false)" aria-label="Ignorar nos cálculos" />
        <span class="whitespace-nowrap sm:hidden">Ignorar</span>
        <span class="hidden whitespace-nowrap sm:inline">Ignorar nos cálculos</span>
      </label>
    </template>
    <form class="space-y-4 px-4" @submit.prevent="submit">
      <fieldset :disabled="salvando" class="min-w-0 space-y-4">
      <template v-if="isEditMode">
        <VinculoCartaoLancamento :lancamento="{ id: store.form.id, tipo: store.form.tipo }" @updated="store.updateTable()" />
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div
            class="md:col-span-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
          >
            Para manter a consistência contábil, valores, parcelamento e status ficam congelados
            após o lançamento. A data do lançamento pode ser corrigida aqui; vencimentos e
            quitação continuam sendo definidos pelas parcelas.
          </div>

          <div>
            <label for="descricao-edicao" class="mb-1 block text-sm font-medium">Descrição *</label>
            <Input
              id="descricao-edicao"
              v-model="store.form.descricao"
              type="text"
              placeholder="Ex: Mensalidade do cliente XPTO"
            />
            <p v-if="erros.descricao" class="text-sm text-red-600">{{ erros.descricao }}</p>
          </div>

          <div>
            <label for="dataLancamentoEdicao" class="mb-1 block text-sm font-medium">
              Data do lançamento *
            </label>
            <Calendarpicker
              id="dataLancamentoEdicao"
              :teleport="true"
              :required="true"
              name="dataLancamento"
              v-model="store.form.dataLancamento"
            />
            <p v-if="erros.dataLancamento" class="text-sm text-red-600">
              {{ erros.dataLancamento }}
            </p>
          </div>

          <div>
            <label for="formaPagamentoEdicao" class="mb-1 block text-sm font-medium"
              >Forma de pagamento padrão *</label
            >
            <Select v-model="store.form.formaPagamento">
              <SelectTrigger>
                <SelectValue placeholder="Forma de pagamento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PIX">PIX</SelectItem>
                <SelectItem value="DINHEIRO">Dinheiro</SelectItem>
                <SelectItem value="CREDITO">Cartão de Crédito</SelectItem>
                <SelectItem value="DEBITO">Cartão de Débito</SelectItem>
                <SelectItem value="BOLETO">Boleto</SelectItem>
                <SelectItem value="TRANSFERENCIA">Transferência</SelectItem>
                <SelectItem value="DEPOSITO">Depósito</SelectItem>
                <SelectItem value="CHEQUE">Cheque</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label for="clienteIdLancamentoEdicao" class="mb-1 block text-sm font-medium">
              {{ store.form.tipo === 'RECEITA' ? 'Cliente' : 'Fornecedor' }}
              <button type="button" @click="abrirCadastroClienteLancamento" class="cursor-pointer px-2 text-blue-500"
                >+ Novo</button
              >
            </label>
            <Select2Ajax
              id="clienteIdLancamentoEdicao"
              v-model="store.form.clienteId"
              url="/clientes/select2" linked-kind="cliente" linked-client-tab="lancamentos"
              allowClear
            />
          </div>

          <div>
            <label for="categoriaIdLancamentoEdicao" class="mb-1 block text-sm font-medium">
              Categoria *
              <FormularioCategorias class="cursor-pointer px-2 text-blue-500" @created="aplicarCategoriaCriada"
                >+ Nova</FormularioCategorias
              >
              <button v-if="iaFinanceiroAtivo" type="button"
                class="ml-1 inline-flex items-center gap-1 align-middle text-xs font-medium text-violet-600 hover:underline disabled:opacity-50 dark:text-violet-400"
                :disabled="categoriaIa.loading" @click="sugerirCategoriaIa">
                <LoaderCircle v-if="categoriaIa.loading" class="h-3 w-3 animate-spin" />
                <Sparkles v-else class="h-3 w-3" /> Sugerir (IA)
              </button>
            </label>
            <Select2Ajax
              id="categoriaIdLancamentoEdicao"
              v-model="store.form.categoriaId"
              url="lancamentos/categorias/select2" linked-kind="categoria"
            />
            <p v-if="erros.categoriaId" class="text-sm text-red-600">{{ erros.categoriaId }}</p>
            <button v-if="categoriaIa.sugestao" type="button"
              class="mt-1.5 inline-flex items-center gap-1 rounded-full border border-violet-300 bg-violet-50 px-2 py-0.5 text-xs text-violet-700 hover:bg-violet-100 dark:border-violet-700 dark:bg-violet-900/30 dark:text-violet-300"
              @click="aplicarCategoriaIa">
              <Sparkles class="h-3 w-3" /> Sugerido: {{ categoriaIa.sugestao.nome }} — aplicar
            </button>
          </div>

          <div>
            <label for="contasFinanceiroIdEdicao" class="mb-1 block text-sm font-medium">
              Conta *
              <FormularioContas class="cursor-pointer px-2 text-blue-500" @created="aplicarContaCriada"
                >+ Nova</FormularioContas
              >
            </label>
            <Select2Ajax
              id="contasFinanceiroIdEdicao"
              v-model="store.form.contasFinanceiroId"
              url="lancamentos/contas/select2" linked-kind="conta"
            />
            <p v-if="erros.contasFinanceiroId" class="text-sm text-red-600">
              {{ erros.contasFinanceiroId }}
            </p>
          </div>
        </div>
      </template>

      <template v-else>
        <details v-if="cartoesVisiveis && store.form.tipo === 'DESPESA' && !isRecorrente" class="rounded-lg border border-border/70 bg-muted/10 px-3 py-2.5" :open="Boolean(cartaoCreditoId)">
          <summary class="cursor-pointer text-sm font-medium text-muted-foreground marker:text-primary">Vincular a uma fatura <span class="font-normal">(opcional)</span></summary>
          <div class="mt-3 space-y-2">
            <label for="cartaoCreditoLancamento" class="block text-sm font-medium">Cartão de crédito</label>
            <Select2Ajax id="cartaoCreditoLancamento" v-model="cartaoCreditoId" url="/lancamentos/cartoes/select2" placeholder="Escolha o cartão" allow-clear />
            <p class="text-xs leading-relaxed text-muted-foreground">A conta financeira permanece a mesma. O cartão é opcional e vincula a despesa à fatura, cujo fechamento define os vencimentos. O pagamento será registrado pela fatura.</p>
          </div>
        </details>
        <label v-if="!cartaoCreditoId" for="criarReceitaDespesa" class="flex cursor-pointer items-start gap-3 rounded-lg border bg-card p-4">
          <ArrowLeftRight class="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-medium">Criar receita e despesa juntas</span>
            <span class="mt-1 block text-xs leading-relaxed text-muted-foreground">
              Use para empréstimos ou repasses: os dois registros terão o mesmo valor, datas, cliente, conta e categoria.
            </span>
          </span>
          <Switch id="criarReceitaDespesa" v-model="criarContrapartida" class="shrink-0" aria-label="Criar receita e despesa juntas" />
        </label>
        <div class="grid grid-cols-1 gap-3">
          <div class="grid grid-cols-12 gap-3">
            <div class="col-span-12 md:col-span-8">
              <label for="descricao" class="mb-1 block text-sm font-medium">Descrição *</label>
              <Input
                id="descricao"
                v-model="store.form.descricao"
                type="text"
                name="descricao"
                required
                placeholder="Ex: Venda de 1 notebook"
              />
              <p v-if="erros.descricao" class="text-sm text-red-600">{{ erros.descricao }}</p>
            </div>
            <div class="col-span-12 sm:col-span-6 md:col-span-4">
              <label for="dataFinanceiroLancamento" class="mb-1 block text-sm font-medium">
                {{ labelDataPrincipal }} *
              </label>
              <Calendarpicker
                id="dataFinanceiroLancamento"
                :teleport="true"
                :required="false"
                name="dataLancamento"
                v-model="store.form.dataLancamento"
              />
              <p v-if="erros.dataLancamento" class="text-sm text-red-600">
                {{ erros.dataLancamento }}
              </p>
            </div>

            <div class="col-span-12 sm:col-span-6 md:col-span-4">
              <label for="tipoLancamentoFinanceiro" class="mb-1 block text-sm font-medium"
                >Tipo/Natureza *</label
              >
              <div v-if="criarContrapartida" class="flex min-h-9 items-center gap-2 rounded-md border bg-muted/20 px-3 py-1.5 text-xs md:text-sm">
                <ArrowLeftRight class="size-4 shrink-0" aria-hidden="true" /> Receita + despesa
              </div>
              <Select v-else disabled v-model="store.form.tipo" required>
                <SelectTrigger>
                  <SelectValue placeholder="Natureza" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="RECEITA">Receita</SelectItem>
                  <SelectItem value="DESPESA">Despesa</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div class="col-span-12 sm:col-span-6 md:col-span-4">
              <label for="valorTotalLancamento" class="mb-1 block text-sm font-medium">{{
                valorInputLabel
              }}</label>
              <Input inputmode="decimal"
                id="valorTotalLancamento"
                v-model="store.form.valorTotal"
                v-maska="moneyMaskOptions"
                icon-label="R$"
                icon-label-position="left"
                icon-label-title="Reais"
                type="text"
                name="valorTotal"
                required
                placeholder="0,00"
              />
            </div>

            <div class="col-span-12 sm:col-span-6 md:col-span-4">
              <label for="descontoFormularioLancamento" class="mb-1 block text-sm font-medium">
                Desconto
                <span v-if="descontoDesabilitado" class="text-xs text-muted-foreground">
                  {{ isRecorrente ? '(indisponível em recorrentes)' : '(indisponível com valor fixo)' }}
                </span>
              </label>
              <Input inputmode="decimal"
                id="descontoFormularioLancamento"
                v-model="store.form.desconto"
                :disabled="descontoDesabilitado"
                type="text"
                v-maska="moneyMaskOptions"
                icon-label="R$"
                icon-label-position="left"
                icon-label-title="Reais"
                name="desconto"
                placeholder="0,00"
              />
            </div>

            <div
              :class="[
                params.metodo === 'PARCELADO'
                  ? 'col-span-12 sm:col-span-6 md:col-span-3'
                  : 'col-span-12 sm:col-span-6 md:col-span-6',
              ]"
            >
              <label for="metodoLancamentoModoLancamento" class="mb-1 block text-sm font-medium"
                >Método *</label
              >
              <Select v-model="params.metodo" required id="metodoLancamentoModoLancamento">
                <SelectTrigger>
                  <SelectValue placeholder="Forma de pagamento" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AVISTA">À vista</SelectItem>
                  <SelectItem value="PARCELADO">Parcelado</SelectItem>
                  <SelectItem value="RECORRENTE">Recorrente</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div v-if="params.metodo === 'PARCELADO'" class="col-span-12 sm:col-span-6 md:col-span-3">
              <label for="parcelas" class="mb-1 block text-sm font-medium">Parcelas *</label>
              <Input
                :icon-label-title="'Parcelas'"
                :icon-label="'Qtd'"
                id="parcelas"
                v-model="store.form.parcelas"
                type="number"
                min="1"
                required
                placeholder="1"
              />
              <p v-if="erros.parcelas" class="text-sm text-red-600">{{ erros.parcelas }}</p>
            </div>

            <div
              :class="[
                'mb-1 block text-sm font-medium',
                params.metodo === 'PARCELADO' ? 'col-span-12 sm:col-span-6 md:col-span-3' : 'col-span-12 sm:col-span-6',
              ]"
            >
              <span class="mb-0 block text-sm font-medium">Efetivado</span>
              <div class="mt-1 items-center gap-2">
                <label
                  for="lancamentoEfetivadoTotal"
                  class="flex h-[40px] cursor-pointer rounded-md border border-border bg-card px-3 dark:bg-card-dark"
                >
                  <div class="flex items-center">
                    <label class="relative inline-flex cursor-pointer items-center">
                      <Switch id="lancamentoEfetivadoTotal" v-model="params.lancamentoEfetivado" :disabled="Boolean(cartaoCreditoId) || (storeUi.can?.('financeiro:efetivar_financeiro') === false)" />
                      <span class="ml-2 text-sm font-medium text-gray-900 dark:text-gray-300"
                        >{{ criarContrapartida ? 'Efetivar ambos' : 'Efetivado' }}</span
                      >
                    </label>
                  </div>
                </label>
              </div>
            </div>

            <div v-if="params.metodo === 'PARCELADO'" class="col-span-12 sm:col-span-6 md:col-span-3">
              <span class="mb-0 block text-sm font-medium">Entrada</span>
              <div class="mt-1 items-center gap-2">
                <label
                  for="temEntradaLancamento"
                  class="flex h-[36px] cursor-pointer rounded-lg border border-border bg-card px-3 dark:bg-card-dark"
                >
                  <div class="flex items-center">
                    <label class="relative inline-flex cursor-pointer items-center">
                      <Switch id="temEntradaLancamento" v-model="params.hasEntrada" :disabled="Boolean(cartaoCreditoId) || (storeUi.can?.('financeiro:efetivar_financeiro') === false)" />
                      <span class="ml-2 text-sm font-medium text-gray-900 dark:text-gray-300">
                        {{ params.hasEntrada ? 'Sim' : 'Não' }}
                      </span>
                    </label>
                  </div>
                </label>
              </div>
            </div>

            <template v-if="params.metodo === 'PARCELADO'">
              <div class="col-span-12 md:col-span-6">
                <label class="mb-1 block text-sm font-medium">Como aplicar o valor</label>
                <Select v-model="store.form.modoValorParcelamento">
                  <SelectTrigger>
                    <SelectValue placeholder="Como aplicar o valor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TOTAL">Divide valor nas parcelas</SelectItem>
                    <SelectItem value="FIXO_PARCELA"
                      >Valor fixo nas parcelas
                      </SelectItem
                    >
                  </SelectContent>
                </Select>
              </div>

              <div class="col-span-12 md:col-span-6">
                <label class="mb-1 block text-sm font-medium">Período de parcelamento</label>
                <Select v-model="store.form.periodoParcelamento" :disabled="Boolean(cartaoCreditoId)">
                  <SelectTrigger>
                    <SelectValue placeholder="Período" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MENSAL">Mensal</SelectItem>
                    <SelectItem value="SEMANAL">Semanal</SelectItem>
                    <SelectItem value="DIARIO">Diário</SelectItem>
                    <SelectItem value="QUINZENAL">Quinzenal</SelectItem>
                    <SelectItem value="PERSONALIZADO">Personalizado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div v-if="intervaloPersonalizadoAtivo" class="col-span-12 md:col-span-4">
                <label class="mb-1 block text-sm font-medium">Quantidade de dias *</label>
                <Input
                  :model-value="store.form.intervaloDiasPersonalizado ?? ''"
                  @update:model-value="
                    (value) => (store.form.intervaloDiasPersonalizado = value as string | number)
                  "
                  type="number"
                  min="1"
                  placeholder="Ex: 10"
                />
                <p v-if="erros.intervaloDiasPersonalizado" class="text-sm text-red-600">
                  {{ erros.intervaloDiasPersonalizado }}
                </p>
              </div>
            </template>

            <template v-if="isRecorrente">
              <div class="col-span-12 rounded-lg border border-dashed bg-muted/30 p-3">
                <div class="mb-3 flex items-center gap-2">
                  <Repeat class="h-4 w-4 text-primary" />
                  <span class="text-sm font-medium">Recorrência</span>
                  <span class="text-xs text-muted-foreground">
                    O valor é o mesmo em todas as ocorrências. Ao pagar uma, a próxima é gerada.
                  </span>
                </div>

                <div class="grid grid-cols-12 gap-3">
                  <div :class="colFrequencia">
                    <label class="mb-1 block text-sm font-medium">Frequência *</label>
                    <Select v-model="recorrencia.frequencia">
                      <SelectTrigger>
                        <SelectValue placeholder="Frequência" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MENSAL">Mensal</SelectItem>
                        <SelectItem value="SEMANAL">Semanal</SelectItem>
                        <SelectItem value="DIARIO">Diário</SelectItem>
                        <SelectItem value="QUINZENAL">Quinzenal</SelectItem>
                        <SelectItem value="TRIMESTRAL">Trimestral</SelectItem>
                        <SelectItem value="SEMESTRAL">Semestral</SelectItem>
                        <SelectItem value="ANUAL">Anual</SelectItem>
                        <SelectItem value="PERSONALIZADO">Personalizado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div v-if="intervaloRecorrenciaAtivo" :class="colIntervaloRecorrencia">
                    <label class="mb-1 block text-sm font-medium">A cada (dias) *</label>
                    <Input
                      :model-value="recorrencia.intervaloDias ?? ''"
                      @update:model-value="
                        (value) => (recorrencia.intervaloDias = value as string | number)
                      "
                      type="number"
                      min="1"
                      placeholder="Ex: 45"
                    />
                    <p v-if="erros.intervaloDiasRecorrencia" class="text-sm text-red-600">
                      {{ erros.intervaloDiasRecorrencia }}
                    </p>
                  </div>

                  <div :class="colDataFimRecorrencia">
                    <label for="dataFimRecorrencia" class="mb-1 block text-sm font-medium">
                      Data de fim
                      <span class="text-xs text-muted-foreground">(opcional)</span>
                    </label>
                    <Calendarpicker
                      id="dataFimRecorrencia"
                      :teleport="true"
                      :required="false"
                      name="dataFimRecorrencia"
                      :model-value="recorrencia.dataFim ?? null"
                      @update:model-value="(value) => (recorrencia.dataFim = value as Date | null)"
                    />
                    <p v-if="erros.dataFimRecorrencia" class="text-sm text-red-600">
                      {{ erros.dataFimRecorrencia }}
                    </p>
                  </div>

                  <div :class="colLimiteRecorrencia">
                    <label class="mb-1 block text-sm font-medium">Mínimo *</label>
                    <Input v-model="recorrencia.minimoGerado" type="number" min="1" placeholder="1" />
                    <p v-if="erros.minimoGerado" class="text-sm text-red-600">
                      {{ erros.minimoGerado }}
                    </p>
                  </div>

                  <div :class="colLimiteRecorrencia">
                    <label class="mb-1 block text-sm font-medium">Máximo *</label>
                    <Input v-model="recorrencia.maximoEmAberto" type="number" min="1" placeholder="6" />
                    <p v-if="erros.maximoEmAberto" class="text-sm text-red-600">
                      {{ erros.maximoEmAberto }}
                    </p>
                  </div>

                  <div v-if="recorrencia.geracaoAutomatica" :class="colLimiteRecorrencia">
                    <label class="mb-1 block text-sm font-medium">Antecedência *</label>
                    <Input
                      v-model="recorrencia.diasAntecedencia"
                      type="number"
                      min="0"
                      placeholder="30"
                    />
                  </div>

                  <div :class="colAutomacaoRecorrencia">
                    <span class="mb-1 block text-sm font-medium">Geração automática</span>
                    <label
                      for="geracaoAutomaticaRecorrencia"
                      class="flex h-[38px] cursor-pointer items-center justify-between gap-3 rounded-md border border-border bg-card px-3 dark:bg-card-dark"
                    >
                      <span class="truncate text-sm font-medium text-gray-900 dark:text-gray-300">
                        Gerar antes do vencimento
                      </span>
                      <Switch
                        id="geracaoAutomaticaRecorrencia"
                        v-model="recorrencia.geracaoAutomatica"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </template>

            <div
              v-if="params.metodo === 'PARCELADO' && params.hasEntrada"
              class="col-span-12 grid grid-cols-2 gap-3"
            >
              <div>
                <label for="valorEntradaLancamento" class="mb-1 block text-sm font-medium"
                  >Valor Entrada</label
                >
                <Input inputmode="decimal"
                  id="valorEntradaLancamento"
                  v-model="store.form.valorEntrada"
                  :required="params.hasEntrada"
                  type="text"
                  v-maska="moneyMaskOptions"
                  icon-label="R$"
                  icon-label-position="left"
                  icon-label-title="Reais"
                  name="valorEntrada"
                  placeholder="0,00"
                />
              </div>

              <div>
                <label for="dataEntradaLancamento" class="mb-1 block text-sm font-medium"
                  >Data Entrada</label
                >
                <Calendarpicker
                  id="dataEntradaLancamento"
                  :teleport="true"
                  :required="store.form.valorEntrada != '' && params.hasEntrada"
                  name="dataEntrada"
                  v-model="store.form.dataEntrada"
                />
              </div>
            </div>

            <div class="col-span-12 sm:col-span-6">
              <label for="formaPagamentoLancamento" class="mb-1 block text-sm font-medium"
                >Forma de Pagamento *</label
              >
              <Select v-model="store.form.formaPagamento" required>
                <SelectTrigger>
                  <SelectValue placeholder="Forma de pagamento" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PIX">PIX</SelectItem>
                  <SelectItem value="DINHEIRO">Dinheiro</SelectItem>
                  <SelectItem value="CREDITO">Cartão de Crédito</SelectItem>
                  <SelectItem value="DEBITO">Cartão de Débito</SelectItem>
                  <SelectItem value="BOLETO">Boleto</SelectItem>
                  <SelectItem value="TRANSFERENCIA">Transferência</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div class="col-span-12 sm:col-span-6">
              <label for="clienteIdLancamento" class="mb-1 block text-sm font-medium">
                {{ criarContrapartida ? 'Cliente / fornecedor' : store.form.tipo === 'RECEITA' ? 'Cliente' : 'Fornecedor' }}
                <button type="button" @click="abrirCadastroClienteLancamento" class="cursor-pointer px-2 text-blue-500"
                  >+ Novo</button
                >
              </label>
              <Select2Ajax
                id="clienteIdLancamento"
                v-model="store.form.clienteId"
                url="/clientes/select2" linked-kind="cliente" linked-client-tab="lancamentos"
                allowClear
              />
            </div>

            <div class="col-span-12 sm:col-span-6">
              <label for="categoriaIdLancamento" class="mb-1 block text-sm font-medium">
                Categoria *
                <FormularioCategorias class="cursor-pointer px-2 text-blue-500" @created="aplicarCategoriaCriada"
                  >+ Nova</FormularioCategorias
                >
                <button v-if="iaFinanceiroAtivo" type="button"
                  class="ml-1 inline-flex items-center gap-1 align-middle text-xs font-medium text-violet-600 hover:underline disabled:opacity-50 dark:text-violet-400"
                  :disabled="categoriaIa.loading" @click="sugerirCategoriaIa">
                  <LoaderCircle v-if="categoriaIa.loading" class="h-3 w-3 animate-spin" />
                  <Sparkles v-else class="h-3 w-3" /> Sugerir (IA)
                </button>
              </label>
              <Select2Ajax
                id="categoriaIdLancamento"
                v-model="store.form.categoriaId"
                url="lancamentos/categorias/select2" linked-kind="categoria"
              />
              <p v-if="erros.categoriaId" class="text-sm text-red-600">{{ erros.categoriaId }}</p>
              <button v-if="categoriaIa.sugestao" type="button"
                class="mt-1.5 inline-flex items-center gap-1 rounded-full border border-violet-300 bg-violet-50 px-2 py-0.5 text-xs text-violet-700 hover:bg-violet-100 dark:border-violet-700 dark:bg-violet-900/30 dark:text-violet-300"
                @click="aplicarCategoriaIa">
                <Sparkles class="h-3 w-3" /> Sugerido: {{ categoriaIa.sugestao.nome }} — aplicar
              </button>
            </div>

            <div class="col-span-12 sm:col-span-6">
              <label for="contasFinanceiroId" class="mb-1 block text-sm font-medium">
                Conta *
                <FormularioContas class="cursor-pointer px-2 text-blue-500" @created="aplicarContaCriada"
                  >+ Nova</FormularioContas
                >
              </label>
              <Select2Ajax
                id="contasFinanceiroId"
                v-model="store.form.contasFinanceiroId"
                url="lancamentos/contas/select2" linked-kind="conta"
              />
              <p v-if="erros.contasFinanceiroId" class="text-sm text-red-600">
                {{ erros.contasFinanceiroId }}
              </p>
            </div>
          </div>

          <div class="flex flex-col rounded-md border bg-gray-50 px-4 py-2 dark:bg-gray-900">
            <span class="text-muted-foreground">{{ criarContrapartida ? 'Resumo dos dois lançamentos' : 'Resumo do lançamento' }}</span>
            <div v-if="criarContrapartida" class="my-2 grid gap-1 text-sm">
              <span class="font-medium text-emerald-700 dark:text-emerald-400">Receita: +{{ privateCurrency(totalResumo) }}</span>
              <span class="font-medium text-rose-700 dark:text-rose-400">Despesa: −{{ privateCurrency(totalResumo) }}</span>
              <span class="text-xs text-muted-foreground">Variação de saldo: R$ 0,00 quando os dois forem efetivados na mesma conta.</span>
              <span v-if="isRecorrente" class="text-xs text-muted-foreground">Cada registro terá sua própria recorrência; as baixas e gerações futuras serão independentes.</span>
            </div>
            <span class="text-sm">
              {{ criarContrapartida ? (isRecorrente ? 'Total gerado por lançamento' : 'Valor de cada lançamento') : isRecorrente ? 'Total gerado agora' : 'Total previsto' }}:
              {{ privateCurrency(totalResumo) }}
            </span>

            <template v-if="isRecorrente">
              <span class="text-sm">
                Ocorrência {{ descricaoFrequencia }} de {{ privateCurrency(valorParcelaResumo) }}
              </span>
              <span class="text-sm">
                Mantendo {{ ocorrenciasIniciais }} parcela(s) em aberto (máx.
                {{ recorrencia.maximoEmAberto }}); ao pagar uma, a próxima é gerada.
              </span>
              <span class="text-sm">
                {{
                  recorrencia.dataFim
                    ? `Até ${formatFinancialDate(financialDatePayload(recorrencia.dataFim!))}`
                    : 'Sem data de fim'
                }}
                <template v-if="recorrencia.geracaoAutomatica">
                  · geração automática {{ recorrencia.diasAntecedencia }} dia(s) antes
                </template>
              </span>
            </template>
            <span v-if="desconto && !descontoDesabilitado" class="text-sm"
              >Desconto aplicado: {{ privateCurrency(desconto) }}</span
            >
            <span v-if="params.metodo === 'PARCELADO' && params.hasEntrada" class="text-sm">
              Entrada de: {{ privateCurrency(store.form.valorEntrada) }}
            </span>
            <span v-if="params.metodo === 'PARCELADO'" class="text-sm">
              {{ params.hasEntrada ? 'Mais' : 'Em' }} {{ store.form.parcelas }} parcela(s)
              {{ store.form.modoValorParcelamento === 'FIXO_PARCELA' ? 'fixas' : '' }} de:
              {{ privateCurrency(valorParcelaResumo) }}
            </span>
            <span v-if="params.metodo === 'PARCELADO'" class="text-sm capitalize">
              Periodicidade: {{ descricaoPeriodo }}
            </span>
            <span class="text-sm">
              {{ params.metodo === 'PARCELADO' ? 'Primeira parcela' : 'Vencimento' }}:
              {{ formatFinancialDate(financialDatePayload(store.form.dataLancamento!)) }}
            </span>
          </div>
        </div>
      </template>

      <div class="mt-4 grid gap-3 border-t pt-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div v-if="!isEditMode" class="grid min-w-0 gap-2 sm:grid-cols-2">
          <label
            for="notificarVencimentoLancamento"
            class="flex min-w-0 cursor-pointer items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2 text-sm"
          >
            <span class="min-w-0">
              <span class="block truncate font-medium">Notificar</span>
              <span class="block text-xs text-muted-foreground"
                >Avisar sobre o vencimento desse lançamento.</span
              >
            </span>
            <Switch
              id="notificarVencimentoLancamento"
              v-model="store.form.notificarVencimento"
              class="shrink-0"
            />
          </label>
          <label
            v-if="podeNotificarCliente"
            for="notificarClienteVencimentoLancamento"
            class="flex min-w-0 cursor-pointer items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2 text-sm"
          >
            <span class="min-w-0">
              <span class="block truncate font-medium">Cliente</span>
              <span class="block text-xs text-muted-foreground"
                >Enviar lembretes de cobrança por WhatsApp.</span
              >
            </span>
            <Switch
              id="notificarClienteVencimentoLancamento"
              v-model="store.form.notificarClienteVencimento"
              class="shrink-0"
            />
          </label>
        </div>
        <div class="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" :disabled="salvando" @click="store.openModal = false">Fechar</Button>
          <Button class="gap-2 text-white" type="submit" :disabled="salvando">
            <LoaderCircle v-if="salvando" class="size-4 animate-spin" aria-hidden="true" />
            {{ salvando ? 'Registrando…' : isEditMode ? 'Salvar alterações' : criarContrapartida ? 'Registrar receita e despesa' : 'Registrar' }}
          </Button>
        </div>
      </div>
      </fieldset>
    </form>
  </ModalView>
</template>
