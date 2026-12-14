import { financialDateInput } from '@/utils/financialDate'
import { ref } from 'vue'
import { defineStore } from 'pinia'
import {
  type FormularioLancamento,
  type LancamentoFinanceiro,
  type RecorrenciaConfig,
} from '@/types/schemas'
import { LancamentosRepository } from '@/repositories/lancamento-repository'

interface filtro {
  periodo?: { inicio: string | null; fim: string | null }
  tipo?: 'TODOS' | 'RECEITA' | 'DESPESA'
  status?: 'TODOS' | 'PAGO' | 'PENDENTE' | 'ATRASADO' | 'PARCIAL'
  origem?: 'TODOS' | 'ASSINATURA_PAGAR'
  ignorado?: 'TODOS' | 'COM_PARCELA_IGNORADA' | 'SEM_PARCELA_IGNORADA'
  modalidade?: 'TODOS' | 'PARCELADOS' | 'RECORRENTES'
  contaFinanceiraId?: number | null
  categoriaId?: number | null
  clienteId?: number | null
  inicio?: string | null
  fim?: string | null
  valorMinimo?: string | null
  valorMaximo?: string | null
  update: boolean
}

type EscopoAlteracaoParcela =
  | 'ATUAL'
  | 'TODAS'
  | 'PENDENTES'
  | 'PAGAS'
  | 'ATUAL_EM_DIANTE'
  | 'ATUAL_PARA_TRAS'

function createDefaultForm(
  overrides?: Partial<
    Pick<
      FormularioLancamento,
      | 'clienteId'
      | 'categoriaId'
      | 'contasFinanceiroId'
      | 'formaPagamento'
      | 'tipo'
      | 'dataLancamento'
      | 'periodoParcelamento'
      | 'intervaloDiasPersonalizado'
      | 'modoValorParcelamento'
      | 'notificarVencimento'
      | 'notificarClienteVencimento'
      | 'ignorado'
      | 'recorrencia'
    >
  >,
): FormularioLancamento {
  return {
    id: null,
    clienteId: overrides?.clienteId ?? null,
    categoriaId: overrides?.categoriaId ?? null,
    contasFinanceiroId: overrides?.contasFinanceiroId ?? null,
    dataLancamento: overrides?.dataLancamento ?? financialDateInput(),
    dataEntrada: null,
    desconto: '',
    descricao: '',
    formaPagamento: overrides?.formaPagamento ?? 'DINHEIRO',
    parcelas: 1,
    tipo: overrides?.tipo ?? 'RECEITA',
    valorEntrada: '',
    valorTotal: '',
    periodoParcelamento: overrides?.periodoParcelamento ?? 'MENSAL',
    intervaloDiasPersonalizado: overrides?.intervaloDiasPersonalizado ?? null,
    modoValorParcelamento: overrides?.modoValorParcelamento ?? 'TOTAL',
    notificarVencimento: overrides?.notificarVencimento ?? false,
    notificarClienteVencimento: overrides?.notificarClienteVencimento ?? false,
    ignorado: overrides?.ignorado ?? false,
    recorrencia: { ...createDefaultRecorrencia(), ...(overrides?.recorrencia ?? {}) },
  }
}

function createDefaultRecorrencia(): RecorrenciaConfig {
  return {
    frequencia: 'MENSAL',
    intervaloDias: null,
    dataInicio: null,
    dataFim: null,
    minimoGerado: 1,
    maximoEmAberto: 6,
    geracaoAutomatica: false,
    diasAntecedencia: 30,
  }
}

export const useLancamentosStore = defineStore('lancamentosStore', () => {
  const openModal = ref(false)
  const openModalParcela = ref(false)
  const openModalDelete = ref(false)
  const openModalEfetivar = ref(false)
  const openModalPropor = ref(false)
  const openModalFaturar = ref(false)
  const openModalCobranca = ref(false)
  const openModalDre = ref(false)
  const openModalLote = ref(false)
  const idMutation = ref<number | null>(null)
  const cartaoParcelaEfetivar = ref<{ referencia: string; paga: boolean } | null>(null)
  const valorParcelaEfetivar = ref<number | null>(null)
  const contaFinanceiraParcelaEfetivar = ref<number | null>(null)
  const currentMonth = ref(financialDateInput())
  const selectedIds = ref<number[]>([])
  const exibirValorParcelasAtuais = ref(false)
  const clearSearchToken = ref(0)
  const tableSearch = ref('')

  function resetSelectedIds() {
    selectedIds.value = []
  }

  function addSelectedId(id: number) {
    if (!selectedIds.value.includes(id)) {
      selectedIds.value.push(id)
    }
  }

  function removeSelectedId(id: number) {
    const index = selectedIds.value.indexOf(id)
    if (index !== -1) {
      selectedIds.value.splice(index, 1)
    }
  }

  function toggleExibicaoValorParcelas() {
    exibirValorParcelasAtuais.value = !exibirValorParcelasAtuais.value
  }

  function clearTableSearch() {
    tableSearch.value = ''
    clearSearchToken.value += 1
  }

  function setTableSearch(value: string) {
    tableSearch.value = value
  }

  const formParcela = ref<{
    vencimento: Date
    valor: number | string | null
    vencimentoOriginal: Date
    numero: number
    pago: boolean
    ignorado: boolean
    escopo: EscopoAlteracaoParcela
  }>({
    vencimento: financialDateInput(),
    valor: null,
    vencimentoOriginal: financialDateInput(),
    numero: 1,
    pago: false,
    ignorado: false,
    escopo: 'ATUAL',
  })

  const form = ref<FormularioLancamento>(createDefaultForm())

  const reset = (options?: { preserveBatchFields?: boolean; preserveDate?: boolean }) => {
    const preserved = options?.preserveBatchFields
      ? {
          clienteId: form.value.clienteId,
          categoriaId: form.value.categoriaId,
          contasFinanceiroId: form.value.contasFinanceiroId,
          formaPagamento: form.value.formaPagamento,
          tipo: form.value.tipo,
          periodoParcelamento: form.value.periodoParcelamento,
          intervaloDiasPersonalizado: form.value.intervaloDiasPersonalizado,
          modoValorParcelamento: form.value.modoValorParcelamento,
          recorrencia: form.value.recorrencia,
          dataLancamento: options?.preserveDate ? form.value.dataLancamento : undefined,
        }
      : undefined

    form.value = createDefaultForm(preserved)
  }

  const resetFormParcela = () => {
    formParcela.value = {
      vencimento: financialDateInput(),
      valor: null,
      vencimentoOriginal: financialDateInput(),
      numero: 1,
      pago: false,
      ignorado: false,
      escopo: 'ATUAL',
    }
  }

  const openSave = (options?: { presetDate?: Date | null }) => {
    if (form.value.id) reset({ preserveBatchFields: true })
    if (options?.presetDate) {
      form.value.dataLancamento = options.presetDate
    }
    openModal.value = true
  }

  const filters = ref<Partial<filtro>>({
    update: false,
    tipo: 'TODOS',
    status: 'TODOS',
    modalidade: 'TODOS',
    origem: 'TODOS',
    ignorado: 'TODOS',
    contaFinanceiraId: null,
    categoriaId: null,
    clienteId: null,
    inicio: null,
    fim: null,
    valorMinimo: null,
    valorMaximo: null,
  })

  const updateTable = () => {
    filters.value.update = !filters.value.update
    resetSelectedIds()
  }

  const openUpdate = async (id: number) => {
    const { data } = (await LancamentosRepository.get(id)) as {
      data: LancamentoFinanceiro
    }
    form.value = createDefaultForm({
      tipo: data.tipo,
      formaPagamento: data.formaPagamento as
        | 'DINHEIRO'
        | 'DEBITO'
        | 'CREDITO'
        | 'BOLETO'
        | 'DEPOSITO'
        | 'TRANSFERENCIA'
        | 'CHEQUE'
        | 'PIX',
      dataLancamento: financialDateInput(data.dataLancamento),
    })
    form.value = {
      ...form.value,
      id,
      categoriaId: data.categoriaId,
      contasFinanceiroId: data.contasFinanceiroId!,
      clienteId: data.clienteId ? data.clienteId : null,
      dataEntrada: data.dataEntrada ? financialDateInput(data.dataEntrada) : null,
      dataLancamento: financialDateInput(data.dataLancamento),
      desconto: data.desconto,
      descricao: data.descricao,
      parcelas: 1,
      formaPagamento: data.formaPagamento as
        | 'DINHEIRO'
        | 'DEBITO'
        | 'CREDITO'
        | 'BOLETO'
        | 'DEPOSITO'
        | 'TRANSFERENCIA'
        | 'CHEQUE'
        | 'PIX',
      tipo: data.tipo,
      valorEntrada: data.valorEntrada,
      valorTotal: data.valorTotal,
      notificarVencimento: Boolean(data.notificarVencimento),
      notificarClienteVencimento: Boolean(data.notificarClienteVencimento),
      ignorado: Boolean(data.ignorado),
    }
    openModal.value = true
  }

  return {
    openModal,
    idMutation,
    cartaoParcelaEfetivar,
    valorParcelaEfetivar,
    contaFinanceiraParcelaEfetivar,
    openModalPropor,
    openModalFaturar,
    openModalDelete,
    openModalEfetivar,
    openModalCobranca,
    openModalParcela,
    openModalLote,
    currentMonth,
    exibirValorParcelasAtuais,
    toggleExibicaoValorParcelas,
    clearSearchToken,
    tableSearch,
    clearTableSearch,
    setTableSearch,
    selectedIds,
    addSelectedId,
    resetSelectedIds,
    removeSelectedId,
    openModalDre,
    openSave,
    openUpdate,
    updateTable,
    filters,
    reset,
    resetFormParcela,
    form,
    formParcela,
  }
})
