<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import {
  financialDateInput,
  financialDateKey,
  financialDatePayload,
  formatFinancialDate,
} from '@/utils/financialDate'

import VinculoCartaoLancamento from '@/components/financeiro/VinculoCartaoLancamento.vue'
import EntityLink from '@/components/navigation/EntityLink.vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import {
  ArrowLeft,
  ArrowLeftRight,
  BadgeDollarSign,
  BadgeInfo,
  Bell,
  BellOff,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Copy,
  ExternalLink,
  EyeOff,
  FileDown,
  Landmark,
  MoreVertical,
  Pause,
  PenLine,
  Play,
  Plus,
  Repeat,
  RotateCw,
  Send,
  Tags,
  Trash2,
  Undo2,
  UserRound,
  Wallet,
} from 'lucide-vue-next'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import ModalView from '@/components/formulario/ModalView.vue'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { formatToNumberValue, formatParcelaLabel } from '@/utils/formatters'
import {
  LancamentosRepository,
  type ParcelaIgnoradaLote,
} from '@/repositories/lancamento-repository'
import { InadimplenciaRepository } from '@/repositories/inadimplencia-repository'
import { useConfirm } from '@/composables/useConfirm'
import { useParcelasSelecao } from '@/composables/useParcelasSelecao'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { useCobrancasFinanceirasStore } from '@/stores/lancamentos/useCobrancas'
import { useUiStore } from '@/stores/ui/uiStore'
import { goBack } from '@/hooks/links'
import router from '@/router'
import type {
  CategoriaFinanceiro,
  ClientesFornecedores,
  ContasFinanceiro,
  LancamentoFinanceiro,
  ParcelaFinanceiro,
} from '@/types/schemas'

import GerarCobranca from './modais/GerarCobranca.vue'
import FormularioRecorrencia from './modais/FormularioRecorrencia.vue'
import LancamentoModal from './formulario/LancamentoModal.vue'
import ClientesModal from '@/pages/clientes/modais/ClientesModal.vue'
import FormularioEfertivar from './modais/FormularioEfertivar.vue'
import EfetivarLoteModal from './modais/EfetivarLoteModal.vue'
import CobrancaLoteModal from './modais/CobrancaLoteModal.vue'
import ParcelasBulkBar from './components/ParcelasBulkBar.vue'
import ModalParcela from './modais/ModalParcela.vue'
import MobileBottomBar from '@/components/mobile/MobileBottomBar.vue'
import CobrancaRapidaModal from '../inadimplencia/CobrancaRapidaModal.vue'
import ExportarCobrancaPdf from './modais/ExportarCobrancaPdf.vue'
import ExportarComprovanteQuitacao from './modais/ExportarComprovanteQuitacao.vue'
import { moneyMaskOptions } from '@/lib/imaska'
import { vMaska } from '@/lib/maska'

type ParcelaDetalhe = ParcelaFinanceiro & {
  ContaFinanceira?: ContasFinanceiro | null
}

type LancamentoDetalhe = LancamentoFinanceiro & {
  categoria?: CategoriaFinanceiro | null
  cliente?: ClientesFornecedores | null
  venda?: { Uid: string } | null
  emprestimoId?: number | null
  ContasFinanceiro?: ContasFinanceiro | null
  parcelas: ParcelaDetalhe[]
  createdAt?: string | Date
}

const route = useRoute()
const toast = useToast()
const store = useLancamentosStore()
const storeCobranca = useCobrancasFinanceirasStore()
const uiStore = useUiStore()

const loading = ref(false)
const estornoParcelaProcessando = ref(false)
const salvandoParcela = ref(false)
const convertDialogOpen = ref(false)
const converting = ref(false)
const openAdicionarParcela = ref(false)
const cobrancaRapidaOpen = ref(false)
const cobrancaRapidaSending = ref(false)
const exportPdfOpen = ref(false)
const comprovanteOpen = ref(false)
const comprovanteParcelaId = ref<number | undefined>()
function abrirComprovante(parcelaId?: number) {
  comprovanteParcelaId.value = parcelaId
  comprovanteOpen.value = true
}
const cobrancaRapidaParcela = ref<ParcelaDetalhe | null>(null)
const mensagemCobrancaPadrao = ref('')
const lancamento = ref<LancamentoDetalhe | null>(null)
const novaParcela = ref({
  descricao: '',
  valor: '',
  vencimento: financialDateInput(),
})

function getRouteId() {
  const id = Number(route.query.id)
  if (!id || Number.isNaN(id)) {
    toast.error('ID de lançamento inválido')
    return null
  }
  return id
}

async function loadLancamento() {
  const id = getRouteId()
  if (!id) return

  try {
    loading.value = true
    const response = (await LancamentosRepository.get(id)) as { data: LancamentoDetalhe }
    lancamento.value = response.data
  } catch (error) {
    console.error(error)
    toast.error('Erro ao buscar o lançamento')
  } finally {
    loading.value = false
  }
}

async function abrirCobrancaRapida(parcela: ParcelaDetalhe) {
  cobrancaRapidaParcela.value = parcela
  if (!mensagemCobrancaPadrao.value) {
    try {
      mensagemCobrancaPadrao.value = (await InadimplenciaRepository.getConfig()).mensagemModelo
    } catch (error) {
      console.error(error)
      toast.warning('Não foi possível carregar o modelo padrão da cobrança.')
    }
  }
  cobrancaRapidaOpen.value = true
}

async function enviarCobrancaRapida(mensagem?: string) {
  if (!lancamento.value?.id || !cobrancaRapidaParcela.value?.id) return

  try {
    cobrancaRapidaSending.value = true
    await InadimplenciaRepository.enviarAgora(
      lancamento.value.id,
      mensagem,
      cobrancaRapidaParcela.value.id,
    )
    toast.success('Cobrança colocada na fila para envio imediato.')
    cobrancaRapidaOpen.value = false
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Falha ao enfileirar a cobrança.')
  } finally {
    cobrancaRapidaSending.value = false
  }
}

const parcelasOrdenadas = computed(() => {
  if (!lancamento.value?.parcelas) return []
  return [...lancamento.value.parcelas].sort((a, b) => {
    const numeroA = a.numero ?? 0
    const numeroB = b.numero ?? 0
    if (numeroA !== numeroB) return numeroA - numeroB
    return new Date(a.vencimento).getTime() - new Date(b.vencimento).getTime()
  })
})

const podeNotificarCliente = computed(
  () => lancamento.value?.tipo === 'RECEITA' && Boolean(lancamento.value?.clienteId),
)

const tipoAtual = computed(() => (lancamento.value?.tipo === 'RECEITA' ? 'receita' : 'despesa'))
const tipoDestino = computed(() => (lancamento.value?.tipo === 'RECEITA' ? 'despesa' : 'receita'))

const valorTotal = computed(() =>
  parcelasOrdenadas.value.reduce((acc, parcela) => acc + Number(parcela.valor || 0), 0),
)

const totalPago = computed(() =>
  parcelasOrdenadas.value
    .filter((parcela) => parcela.pago)
    .reduce((acc, parcela) => acc + Number(parcela.valorPago ?? parcela.valor ?? 0), 0),
)

const totalPendente = computed(() =>
  parcelasOrdenadas.value
    .filter((parcela) => !parcela.pago)
    .reduce((acc, parcela) => acc + Number(parcela.valor || 0), 0),
)

function parcelaVencida(parcela: ParcelaDetalhe) {
  const vencimento = financialDateKey(parcela.vencimento)
  return !parcela.pago && Boolean(vencimento) && vencimento < financialDateKey()
}

const parcelasVencidas = computed(() => parcelasOrdenadas.value.filter(parcelaVencida))
const totalVencido = computed(() =>
  parcelasVencidas.value.reduce((total, parcela) => total + Number(parcela.valor || 0), 0),
)
const cobrancasGeradas = computed(
  () => parcelasOrdenadas.value.filter((parcela) => parcela.CobrancasFinanceiras?.length).length,
)

const proximaParcela = computed(
  () =>
    [...parcelasOrdenadas.value]
      .filter((parcela) => !parcela.pago)
      .sort((a, b) =>
        financialDateKey(a.vencimento).localeCompare(financialDateKey(b.vencimento)),
      )[0] ?? null,
)

// ---- Recorrência (contas fixas: as ocorrências viram parcelas deste lançamento) ----
const recorrenciaOpen = ref(false)
const recorrenciaSalvando = ref(false)
const recorrencia = computed(() => lancamento.value?.recorrencia ?? null)
const parcelasEmAberto = computed(
  () => parcelasOrdenadas.value.filter((parcela) => !parcela.pago).length,
)

const descricaoFrequenciaRecorrencia = computed(() => {
  switch (recorrencia.value?.frequencia) {
    case 'DIARIO':
      return 'Diária'
    case 'SEMANAL':
      return 'Semanal'
    case 'QUINZENAL':
      return 'Quinzenal'
    case 'TRIMESTRAL':
      return 'Trimestral'
    case 'SEMESTRAL':
      return 'Semestral'
    case 'ANUAL':
      return 'Anual'
    case 'PERSONALIZADO':
      return `A cada ${recorrencia.value?.intervaloDias || 0} dia(s)`
    default:
      return 'Mensal'
  }
})

const situacaoRecorrencia = computed(() => {
  if (!recorrencia.value) return { label: 'Sem recorrência', classes: '' }
  if (!recorrencia.value.ativo && !recorrencia.value.proximoVencimento) {
    return {
      label: 'Encerrada',
      classes: 'bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-300',
    }
  }
  if (!recorrencia.value.ativo) {
    return {
      label: 'Pausada',
      classes: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
    }
  }
  return {
    label: 'Ativa',
    classes: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  }
})

async function gerarProximaOcorrencia() {
  if (!lancamento.value?.id) return

  try {
    recorrenciaSalvando.value = true
    const resposta = await LancamentosRepository.gerarProximaRecorrencia(lancamento.value.id)
    toast.success(resposta?.message || 'Próxima ocorrência gerada.')
    await loadLancamento()
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Não foi possível gerar a próxima ocorrência.')
  } finally {
    recorrenciaSalvando.value = false
  }
}

async function alternarPausaRecorrencia() {
  if (!lancamento.value?.id || !recorrencia.value) return

  try {
    recorrenciaSalvando.value = true
    const resposta = await LancamentosRepository.atualizarStatusRecorrencia(lancamento.value.id, {
      ativo: !recorrencia.value.ativo,
    })
    toast.success(resposta?.message || 'Recorrência atualizada.')
    await loadLancamento()
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Não foi possível atualizar a recorrência.')
  } finally {
    recorrenciaSalvando.value = false
  }
}

async function encerrarRecorrencia() {
  if (!lancamento.value?.id) return

  const confirmado = await useConfirm().confirm({
    title: 'Encerrar recorrência',
    message:
      'Nenhuma nova ocorrência será gerada. As parcelas já criadas continuam em aberto normalmente.',
    confirmText: 'Encerrar',
  })

  if (!confirmado) return

  try {
    recorrenciaSalvando.value = true
    const resposta = await LancamentosRepository.atualizarStatusRecorrencia(lancamento.value.id, {
      encerrar: true,
    })
    toast.success(resposta?.message || 'Recorrência encerrada.')
    await loadLancamento()
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Não foi possível encerrar a recorrência.')
  } finally {
    recorrenciaSalvando.value = false
  }
}

const resumoStatus = computed(() => {
  const status = lancamento.value?.status ?? 'PENDENTE'

  if (status === 'PAGO') {
    return {
      label: 'Quitado',
      classes:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-200 hover:text-emerald-900',
    }
  }

  if (status === 'ATRASADO') {
    return {
      label: 'Atrasado',
      classes:
        'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 hover:bg-rose-200 hover:text-rose-900',
    }
  }

  if (status === 'PARCIAL') {
    return {
      label: 'Parcial',
      classes:
        'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 hover:bg-amber-200 hover:text-amber-900',
    }
  }

  return {
    label: 'Pendente',
    classes:
      'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 hover:bg-amber-200 hover:text-amber-900',
  }
})

function getTipoClasses(tipo?: string) {
  return tipo === 'DESPESA'
    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 hover:bg-rose-200 hover:text-rose-900'
    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-200 hover:text-emerald-900'
}

function copiarUid() {
  navigator.clipboard.writeText(lancamento.value?.Uid ?? '')
  toast.success('UID copiado para a área de transferência')
}

async function editarLancamento() {
  if (!lancamento.value?.id) return
  try {
    await store.openUpdate(lancamento.value.id)
  } catch (error) {
    console.error(error)
    toast.error('Erro ao abrir a edição do lançamento')
  }
}

function editarParcela(parcela: ParcelaDetalhe) {
  store.idMutation = parcela.id!
  store.formParcela = {
    valor: parcela.valor,
    vencimento: financialDateInput(parcela.vencimento),
    vencimentoOriginal: financialDateInput(parcela.vencimento),
    numero: parcela.numero,
    pago: parcela.pago,
    ignorado: Boolean(parcela.ignorado),
    escopo: 'ATUAL',
  }
  store.openModalParcela = true
}

function abrirAdicionarParcela() {
  novaParcela.value = {
    descricao: '',
    valor: '',
    vencimento: proximaParcela.value?.vencimento
      ? financialDateInput(proximaParcela.value.vencimento)
      : financialDateInput(),
  }
  openAdicionarParcela.value = true
}

async function adicionarParcela() {
  if (!lancamento.value?.id) return

  const valor = formatToNumberValue(novaParcela.value.valor)
  if (!valor || valor <= 0) {
    toast.error('Informe um valor válido para a parcela')
    return
  }

  if (
    !novaParcela.value.vencimento ||
    Number.isNaN(new Date(novaParcela.value.vencimento).getTime())
  ) {
    toast.error('Informe uma data de vencimento válida')
    return
  }

  try {
    salvandoParcela.value = true
    const response = await LancamentosRepository.adicionarParcela(lancamento.value.id, {
      valor,
      vencimento: financialDatePayload(novaParcela.value.vencimento),
      descricao: novaParcela.value.descricao.trim() || null,
    })
    toast.success(response?.message || 'Parcela adicionada com sucesso')
    openAdicionarParcela.value = false
    store.updateTable()
    await loadLancamento()
  } catch (error: any) {
    console.error(error)
    toast.error(error?.response?.data?.message || 'Erro ao adicionar a parcela')
  } finally {
    salvandoParcela.value = false
  }
}

async function excluirParcela(parcela: ParcelaDetalhe) {
  if (!parcela.id) return

  const confirm = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Excluir parcela',
    message:
      'Deseja excluir esta parcela pendente? O total do lançamento será recalculado pelas parcelas restantes.',
    confirmText: 'Sim, excluir',
  })

  if (!confirm) return

  try {
    const response = await LancamentosRepository.deletarParcela(parcela.id)
    toast.success(response?.message || 'Parcela excluída com sucesso')
    store.updateTable()
    await loadLancamento()
  } catch (error: any) {
    console.error(error)
    toast.error(error?.response?.data?.message || 'Erro ao excluir a parcela')
  }
}

function efetivarParcela(id: number, valor?: number, contaFinanceira?: number | null) {
  store.idMutation = id
  store.cartaoParcelaEfetivar =
    lancamento.value?.parcelas?.find((p) => p.id === id)?.cartaoVinculo?.fatura ?? null
  store.valorParcelaEfetivar = Number(valor || 0)
  store.contaFinanceiraParcelaEfetivar =
    lancamento.value?.contasFinanceiroId ?? contaFinanceira ?? null
  store.openModalEfetivar = true
}

async function estornarParcela(id: number) {
  if (estornoParcelaProcessando.value || loteProcessando.value) return
  estornoParcelaProcessando.value = true
  try {
    const confirmado = await useConfirm().confirm({
      variant: 'alert-dialog',
      title: 'Estornar parcela',
      message: 'Deseja estornar o pagamento desta parcela? Ela voltará a ficar pendente e os saldos financeiros serão recalculados.',
      confirmText: 'Estornar parcela',
    })
    if (!confirmado) return
    await LancamentosRepository.estornarParcela(id)
    toast.success('Parcela estornada com sucesso')
    loadLancamento()
  } catch (error: any) {
    console.error(error)
    toast.error(error.response?.data?.message || 'Erro ao estornar a parcela')
  } finally {
    estornoParcelaProcessando.value = false
  }
}

function gerarCobrancaFatura() {
  const primeiraPendente = parcelasOrdenadas.value.find((parcela) => !parcela.pago)

  if (!primeiraPendente?.id) {
    toast.info('Não existe parcela pendente para cobrança neste lançamento')
    return
  }

  storeCobranca.openSave({
    id: primeiraPendente.id,
    tipo: 'parcela',
    valor: Number(primeiraPendente.valor || 0),
  })
}

function gerarCobrancaParcela(idParcela: number, valor?: number) {
  storeCobranca.openSave({
    id: idParcela,
    tipo: 'parcela',
    valor,
  })
}

function openLinkCobranca(link?: string | null) {
  if (!link) return
  window.open(link, '_blank')
}

async function deletar(id: number) {
  const confirm = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Excluir lançamento',
    message: 'Tem certeza que deseja excluir este lançamento?',
    confirmText: 'Sim, excluir',
  })

  if (!confirm) return

  try {
    await LancamentosRepository.remove(id)
    store.updateTable()
    toast.success('Lançamento deletado com sucesso')
    router.back()
  } catch (error) {
    console.error(error)
    toast.error('Erro ao deletar o lançamento')
  }
}

async function converterTipo() {
  if (!lancamento.value?.id) return
  const destino = tipoDestino.value
  try {
    converting.value = true
    await LancamentosRepository.converterTipo(lancamento.value.id)
    convertDialogOpen.value = false
    store.updateTable()
    await loadLancamento()
    toast.success(`Lançamento convertido para ${destino} com sucesso.`)
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Erro ao converter o lançamento.')
  } finally {
    converting.value = false
  }
}

async function toggleNotificacaoVencimento() {
  if (!lancamento.value?.id) return

  const ativo = !lancamento.value.notificarVencimento

  try {
    const response = await LancamentosRepository.atualizarNotificacaoVencimento(
      lancamento.value.id,
      ativo,
    )
    lancamento.value.notificarVencimento = Boolean(response?.data?.notificarVencimento ?? ativo)
    store.updateTable()
    toast.success(response?.message || (ativo ? 'Notificação ativada.' : 'Notificação desativada.'))
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Erro ao atualizar notificação.')
  }
}

async function toggleNotificacaoClienteVencimento() {
  if (!lancamento.value?.id || !podeNotificarCliente.value) return

  const ativo = !lancamento.value.notificarClienteVencimento

  try {
    const response = await LancamentosRepository.atualizarNotificacaoClienteVencimento(
      lancamento.value.id,
      ativo,
    )
    lancamento.value.notificarClienteVencimento = Boolean(
      response?.data?.notificarClienteVencimento ?? ativo,
    )
    store.updateTable()
    toast.success(
      response?.message ||
        (ativo ? 'Cobranca ao cliente ativada.' : 'Cobranca ao cliente desativada.'),
    )
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Erro ao atualizar cobranca ao cliente.')
  }
}

async function alternarIgnoradoParcela(parcela: ParcelaDetalhe) {
  if (!parcela.id) return
  try {
    await LancamentosRepository.atualizarIgnoradoParcela(parcela.id, !parcela.ignorado)
    toast.success(
      parcela.ignorado ? 'Parcela reativada nos cálculos.' : 'Parcela ignorada nos cálculos.',
    )
    store.updateTable()
    await loadLancamento()
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Não foi possível atualizar a parcela.')
  }
}

async function atualizarIgnoradoSelecionadas(ignorado: boolean) {
  const ids = selecao.selecionadas.value.map((parcela) => parcela.id as number)
  if (!ids.length) return

  const confirmado = await useConfirm().confirm({
    title: ignorado ? 'Ignorar parcelas' : 'Reativar parcelas',
    message: ignorado
      ? `As ${ids.length} parcela(s) selecionada(s) deixarão de compor os cálculos financeiros.`
      : `As ${ids.length} parcela(s) selecionada(s) voltarão a compor os cálculos financeiros.`,
    confirmText: ignorado ? 'Sim, ignorar' : 'Sim, reativar',
  })
  if (!confirmado) return

  try {
    loteProcessando.value = true
    const response = await LancamentosRepository.atualizarIgnoradoMultiplasParcelas(ids, ignorado)
    if (response.data?.atualizadas) toast.success(`${response.data.atualizadas} parcela(s) ${ignorado ? 'ignoradas' : 'reativadas'} nos cálculos.`)
    reportarIgnoradas(response.data?.ignoradas ?? [])
    await finalizarLote()
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Não foi possível atualizar as parcelas.')
  } finally {
    loteProcessando.value = false
  }
}

// ---- Seleção e ações em massa nas parcelas ----
const selecao = useParcelasSelecao(() => parcelasOrdenadas.value)
const loteProcessando = ref(false)
const efetivarLoteOpen = ref(false)
const cobrancaLoteOpen = ref(false)

const parcelasParaCobranca = computed(() =>
  selecao.selecionadasSemCobranca.value.map((parcela) => ({
    id: parcela.id as number,
    valor: Number(parcela.valor || 0),
  })),
)

function reportarIgnoradas(ignoradas: ParcelaIgnoradaLote[]) {
  if (!ignoradas.length) return

  const porMotivo = new Map<string, number>()
  for (const item of ignoradas) {
    porMotivo.set(item.motivo, (porMotivo.get(item.motivo) ?? 0) + 1)
  }

  const resumo = [...porMotivo.entries()]
    .map(([motivo, quantidade]) => `${quantidade}x ${motivo}`)
    .join(' ')

  toast.warning(`${ignoradas.length} parcela(s) ignorada(s): ${resumo}`, { timeout: 8000 })
}

async function finalizarLote() {
  selecao.limpar()
  store.updateTable()
  await loadLancamento()
}

function abrirEfetivarLote() {
  if (!selecao.pendentesSelecionadas.value.length) return
  efetivarLoteOpen.value = true
}

function abrirCobrancaLote() {
  if (!parcelasParaCobranca.value.length) return
  cobrancaLoteOpen.value = true
}

async function onEfetivarLoteSalvo(resultado: {
  efetivadas: number
  ignoradas: ParcelaIgnoradaLote[]
}) {
  toast.success(`${resultado.efetivadas} parcela(s) efetivada(s) com sucesso.`)
  reportarIgnoradas(resultado.ignoradas)
  await finalizarLote()
}

async function estornarSelecionadas() {
  if (loteProcessando.value || estornoParcelaProcessando.value) return
  const ids = selecao.pagasSelecionadas.value.map((parcela) => parcela.id as number)
  if (!ids.length) return

  loteProcessando.value = true
  try {
    const confirmado = await useConfirm().confirm({
      variant: 'alert-dialog',
      title: 'Estornar parcelas',
      message: `Deseja estornar ${ids.length} parcela(s) efetivada(s)? Elas voltam para o status pendente.`,
      confirmText: 'Sim, estornar',
    })

    if (!confirmado) return

    const response = await LancamentosRepository.estornarMultiplasParcelas(ids)
    toast.success(`${response.data?.estornadas ?? 0} parcela(s) estornada(s) com sucesso.`)
    reportarIgnoradas(response.data?.ignoradas ?? [])
    await finalizarLote()
  } catch (error: any) {
    console.error(error)
    toast.error(error?.response?.data?.message || 'Erro ao estornar as parcelas')
  } finally {
    loteProcessando.value = false
  }
}

async function excluirSelecionadas() {
  if (loteProcessando.value || estornoParcelaProcessando.value) return
  const ids = selecao.pendentesSelecionadas.value.map((parcela) => parcela.id as number)
  if (!ids.length) return

  loteProcessando.value = true
  try {
    const confirmado = await useConfirm().confirm({
      variant: 'alert-dialog',
      title: 'Excluir parcelas',
      message: `Deseja excluir ${ids.length} parcela(s) pendente(s)? O total do lançamento será recalculado e o lançamento manterá ao menos uma parcela.`,
      confirmText: 'Sim, excluir',
    })

    if (!confirmado) return

    const response = await LancamentosRepository.deletarMultiplasParcelas(ids)
    toast.success(`${response.data?.excluidas ?? 0} parcela(s) excluída(s) com sucesso.`)
    reportarIgnoradas(response.data?.ignoradas ?? [])
    await finalizarLote()
  } catch (error: any) {
    console.error(error)
    toast.error(error?.response?.data?.message || 'Erro ao excluir as parcelas')
  } finally {
    loteProcessando.value = false
  }
}

function getNumeroParcelaLabel(parcela: ParcelaDetalhe) {
  return formatParcelaLabel(parcela.numero, parcelasOrdenadas.value.length, 'numero')
}

onMounted(loadLancamento)
watch(() => storeCobranca.filters.update, loadLancamento)
watch(() => store.filters.update, loadLancamento)
</script>

<template>
  <div class="operations-workspace mx-auto space-y-4 md:pb-0">
    <div
      class="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm md:flex-row md:items-center md:justify-between"
    >
      <div class="space-y-2">
        <div class="flex flex-wrap items-center gap-2">
          <Badge class="border-0" :class="getTipoClasses(lancamento?.tipo)">
            {{ lancamento?.tipo === 'DESPESA' ? 'Despesa' : 'Receita' }}
          </Badge>
          <Badge class="border-0" :class="resumoStatus.classes">
            {{ resumoStatus.label }}
          </Badge>
          <EntityLink
            v-if="lancamento?.vendaId"
            kind="venda"
            :record-id="lancamento.vendaId"
            :label="lancamento.venda?.Uid || `Venda #${lancamento.vendaId}`"
            class="text-xs font-medium"
          />
          <EntityLink
            v-if="lancamento?.emprestimoId"
            kind="emprestimo"
            :record-id="lancamento.emprestimoId"
            :label="`Empréstimo #${lancamento.emprestimoId}`"
            class="text-xs font-medium"
          />
          <Badge v-if="recorrencia" variant="outline" class="gap-1">
            <Repeat class="h-3 w-3" /> Recorrente
          </Badge>
          <Badge v-if="lancamento?.ignorado" variant="destructive" class="gap-1">
            <EyeOff class="h-3 w-3" /> Ignorado nos cálculos
          </Badge>
        </div>
        <div>
          <h1 class="flex items-start gap-2 text-xl font-semibold text-foreground">
            <BadgeDollarSign class="mt-1 h-5 w-5 shrink-0 text-primary" />
            <span class="min-w-0 break-words">{{
              lancamento?.descricao || 'Detalhes do lançamento'
            }}</span>
          </h1>
          <p class="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>#{{ lancamento?.Uid || 'N/A' }}</span>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs hover:bg-muted/50"
              @click="copiarUid"
            >
              <Copy class="h-3.5 w-3.5" /> Copiar UID
            </button>
            <VinculoCartaoLancamento
              v-if="lancamento"
              :lancamento="lancamento"
              @updated="loadLancamento()"
            />
          </p>
        </div>
      </div>

      <div class="hidden flex-wrap items-center gap-2 md:flex">
        <Button variant="outline" @click="goBack"> <ArrowLeft class="h-4 w-4" /> Voltar </Button>
        <Button
          v-if="uiStore.canCreateCharge"
          :disabled="!parcelasOrdenadas.some((parcela) => !parcela.pago)"
          @click="gerarCobrancaFatura"
        >
          <CircleDollarSign class="h-4 w-4" /> Gerar cobrança
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="outline" class="gap-1">
              <MoreVertical class="h-4 w-4" /> Mais ações
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-60">
            <DropdownMenuItem :disabled="!lancamento?.id" @click="editarLancamento">
              <PenLine class="mr-2 h-4 w-4" /> Editar lançamento
            </DropdownMenuItem>
            <DropdownMenuItem v-if="lancamento?.parcelas?.some(parcela => parcela.pago)" @select="abrirComprovante()">
              <FileDown class="mr-2 h-4 w-4" /> Exportar comprovante de quitação
            </DropdownMenuItem>
            <DropdownMenuItem :disabled="!lancamento?.id" @click="exportPdfOpen = true">
              <FileDown class="mr-2 h-4 w-4" /> Exportar cobrança em PDF
            </DropdownMenuItem>

            <DropdownMenuItem @click="loadLancamento">
              <RotateCw class="mr-2 h-4 w-4" :class="{ 'animate-spin': loading }" /> Atualizar dados
            </DropdownMenuItem>
            <DropdownMenuItem :disabled="!lancamento?.id" @click="recorrenciaOpen = true">
              <Repeat class="mr-2 h-4 w-4" />
              {{ recorrencia ? 'Editar recorrência' : 'Tornar recorrente' }}
            </DropdownMenuItem>
            <DropdownMenuItem :disabled="!lancamento?.id" @click="convertDialogOpen = true">
              <ArrowLeftRight class="mr-2 h-4 w-4" /> Converter para {{ tipoDestino }}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem :disabled="!lancamento?.id" @click="toggleNotificacaoVencimento">
              <BellOff v-if="lancamento?.notificarVencimento" class="mr-2 h-4 w-4" />
              <Bell v-else class="mr-2 h-4 w-4" />
              {{
                lancamento?.notificarVencimento ? 'Não lembrar vencimento' : 'Lembrar vencimento'
              }}
            </DropdownMenuItem>
            <DropdownMenuItem
              v-if="podeNotificarCliente"
              :disabled="!lancamento?.id"
              @click="toggleNotificacaoClienteVencimento"
            >
              <BellOff v-if="lancamento?.notificarClienteVencimento" class="mr-2 h-4 w-4" />
              <Bell v-else class="mr-2 h-4 w-4" />
              {{
                lancamento?.notificarClienteVencimento
                  ? 'Desativar aviso ao cliente'
                  : 'Notificar cliente'
              }}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              class="text-red-600 focus:text-red-600"
              :disabled="!lancamento?.id"
              @click="deletar(lancamento?.id!)"
            >
              <Trash2 class="mr-2 h-4 w-4" /> Excluir lançamento
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>

    <Card class="shadow-sm" aria-label="Resumo financeiro">
      <CardContent class="grid grid-cols-2 p-0 xl:grid-cols-4">
        <div class="min-w-0 border-b border-r border-border/50 p-4 xl:border-b-0">
          <p class="text-xs font-normal text-muted-foreground">Total lançado</p>
          <p class="mt-1 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
            {{ privateCurrency(valorTotal) }}
          </p>
          <p class="mt-1 text-xs font-normal text-muted-foreground">
            {{ parcelasOrdenadas.length }} parcela(s) vinculada(s)
          </p>
        </div>
        <div class="min-w-0 border-b border-border/50 p-4 xl:border-b-0 xl:border-r">
          <p class="text-xs font-normal text-muted-foreground">
            {{ lancamento?.tipo === 'DESPESA' ? 'Total pago' : 'Total recebido' }}
          </p>
          <p
            class="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-emerald-600 dark:text-emerald-400 sm:text-3xl"
          >
            {{ privateCurrency(totalPago) }}
          </p>
          <p class="mt-1 text-xs font-normal text-muted-foreground">
            {{ parcelasOrdenadas.filter((parcela) => parcela.pago).length }} parcela(s) efetivada(s)
          </p>
        </div>
        <div class="min-w-0 border-r border-border/50 p-4">
          <p class="text-xs font-normal text-muted-foreground">
            {{ lancamento?.tipo === 'DESPESA' ? 'A pagar' : 'A receber' }}
          </p>
          <p
            class="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-amber-600 dark:text-amber-400 sm:text-3xl"
          >
            {{ privateCurrency(totalPendente) }}
          </p>
          <p class="mt-1 text-xs font-normal text-muted-foreground">
            {{ parcelasEmAberto }} parcela(s) em aberto
          </p>
        </div>
        <div class="min-w-0 p-4">
          <p class="text-xs font-normal text-muted-foreground">
            Vencido <span class="font-normal">· incluído no valor em aberto</span>
          </p>
          <p
            class="mt-1 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl"
            :class="
              parcelasVencidas.length ? 'text-rose-600 dark:text-rose-400' : 'text-muted-foreground'
            "
          >
            {{ privateCurrency(totalVencido) }}
          </p>
          <p class="mt-1 text-xs font-normal text-muted-foreground">
            {{
              parcelasVencidas.length
                ? `${parcelasVencidas.length} parcela(s) vencida(s)`
                : 'Sem parcelas vencidas'
            }}
          </p>
        </div>
      </CardContent>
    </Card>

    <Card class="shadow-sm">
      <CardHeader class="px-4 pb-3 pt-4">
        <CardTitle class="flex items-center gap-2 text-base">
          <BadgeInfo class="h-4 w-4 text-primary" /> Dados do lançamento
        </CardTitle>
      </CardHeader>
      <CardContent class="grid gap-4 px-4 pb-4 md:grid-cols-2 md:gap-6">
        <div class="min-w-0 space-y-2.5 text-sm md:border-r md:border-border/50 md:pr-6">
          <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Tags class="h-4 w-4 shrink-0 text-muted-foreground" /><span
              class="font-normal text-muted-foreground"
              >Categoria:</span
            >
            <EntityLink
              kind="categoria"
              :record-id="lancamento?.categoriaId"
              :label="lancamento?.categoria?.nome"
              class="font-medium"
              fallback="Não informada"
            />
          </p>
          <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Landmark class="h-4 w-4 shrink-0 text-muted-foreground" /><span
              class="font-normal text-muted-foreground"
              >Conta:</span
            >
            <EntityLink
              kind="conta"
              :record-id="lancamento?.contasFinanceiroId"
              :label="lancamento?.ContasFinanceiro?.nome || 'Não informada'"
              class="font-medium"
            />
          </p>
          <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <UserRound class="h-4 w-4 shrink-0 text-muted-foreground" /><span
              class="font-normal text-muted-foreground"
              >Cliente:</span
            >
            <EntityLink
              kind="cliente" client-tab="lancamentos"
              :record-id="lancamento?.clienteId"
              :label="lancamento?.cliente?.nome || 'Não informado'"
              class="font-medium"
            />
          </p>
          <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Wallet class="h-4 w-4 shrink-0 text-muted-foreground" /><span
              class="font-normal text-muted-foreground"
              >Pagamento padrão:</span
            >
            <span class="font-medium">{{ lancamento?.formaPagamento || 'Não informado' }}</span>
          </p>
          <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <BadgeDollarSign class="h-4 w-4 shrink-0 text-muted-foreground" /><span
              class="font-normal text-muted-foreground"
              >Desconto aplicado:</span
            >
            <span class="font-medium tabular-nums">{{
              privateCurrency(lancamento?.desconto || 0)
            }}</span>
          </p>
        </div>
        <div
          class="min-w-0 space-y-2.5 border-t border-border/50 pt-4 text-sm md:border-t-0 md:pt-0"
        >
          <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <CalendarDays class="h-4 w-4 shrink-0 text-muted-foreground" /><span
              class="font-normal text-muted-foreground"
              >Lançamento:</span
            >
            <span class="font-medium">{{
              lancamento?.dataLancamento
                ? formatFinancialDate(lancamento.dataLancamento)
                : 'Não informado'
            }}</span>
          </p>
          <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Clock3 class="h-4 w-4 shrink-0 text-muted-foreground" /><span
              class="font-normal text-muted-foreground"
              >Cadastro:</span
            >
            <span class="font-medium">{{
              lancamento?.createdAt
                ? formatFinancialDate(lancamento.createdAt, true)
                : 'Não informado'
            }}</span>
          </p>
          <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <CalendarDays class="h-4 w-4 shrink-0 text-muted-foreground" /><span
              class="font-normal text-muted-foreground"
              >Entrada:</span
            >
            <span class="font-medium">{{
              lancamento?.dataEntrada ? formatFinancialDate(lancamento.dataEntrada) : 'Sem entrada'
            }}</span>
          </p>
          <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Repeat class="h-4 w-4 shrink-0 text-muted-foreground" /><span
              class="font-normal text-muted-foreground"
              >Modelo:</span
            >
            <span class="font-medium">{{
              recorrencia
                ? `Recorrente (${descricaoFrequenciaRecorrencia.toLowerCase()})`
                : lancamento?.recorrente
                  ? 'Parcelado'
                  : 'Lançamento único'
            }}</span>
          </p>
        </div>
      </CardContent>
    </Card>

    <Card v-if="recorrencia" class="shadow-sm">
      <CardHeader
        class="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between"
      >
        <CardTitle class="flex flex-wrap items-center gap-2 text-base">
          <Repeat class="h-5 w-5 text-primary" /> Recorrência
          <Badge class="border-0" :class="situacaoRecorrencia.classes">
            {{ situacaoRecorrencia.label }}
          </Badge>
        </CardTitle>
        <div class="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            :disabled="recorrenciaSalvando || !recorrencia.ativo"
            @click="gerarProximaOcorrencia"
          >
            <Plus class="h-4 w-4" /> Gerar próxima
          </Button>
          <Button
            variant="outline"
            size="sm"
            :disabled="
              recorrenciaSalvando || (!recorrencia.ativo && !recorrencia.proximoVencimento)
            "
            @click="alternarPausaRecorrencia"
          >
            <Pause v-if="recorrencia.ativo" class="h-4 w-4" />
            <Play v-else class="h-4 w-4" />
            {{ recorrencia.ativo ? 'Pausar' : 'Retomar' }}
          </Button>
          <Button
            variant="outline"
            size="sm"
            :disabled="recorrenciaSalvando"
            @click="recorrenciaOpen = true"
          >
            <PenLine class="h-4 w-4" /> Editar
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button
                variant="outline"
                size="icon"
                class="h-8 w-8"
                aria-label="Mais ações da recorrência"
              >
                <MoreVertical class="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                class="text-destructive focus:text-destructive"
                :disabled="recorrenciaSalvando || !recorrencia.proximoVencimento"
                @click="encerrarRecorrencia"
              >
                <Undo2 class="mr-2 h-4 w-4" /> Encerrar recorrência
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent class="px-4 pb-4 font-normal">
        <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div class="min-w-0 sm:border-r sm:border-border/50 sm:pr-4">
            <p class="text-sm text-muted-foreground">Valor por ocorrência</p>
            <p class="text-xl font-semibold tabular-nums text-foreground">
              {{ privateCurrency(Number(recorrencia.valorParcela || 0)) }}
            </p>
            <p class="mt-1 text-xs text-muted-foreground">{{ descricaoFrequenciaRecorrencia }}</p>
          </div>

          <div
            class="min-w-0 border-t border-border/50 pt-3 sm:border-t-0 sm:pt-0 xl:border-r xl:pr-4"
          >
            <p class="text-sm text-muted-foreground">Próxima geração</p>
            <p class="text-base font-semibold text-foreground">
              {{
                recorrencia.proximoVencimento
                  ? formatFinancialDate(recorrencia.proximoVencimento as string)
                  : 'Encerrada'
              }}
            </p>
            <p class="mt-1 text-xs text-muted-foreground">
              {{
                recorrencia.geracaoAutomatica
                  ? `Automática ${recorrencia.diasAntecedencia} dia(s) antes`
                  : 'Gerada ao pagar a parcela vigente'
              }}
            </p>
          </div>

          <div
            class="min-w-0 border-t border-border/50 pt-3 sm:border-r sm:pr-4 xl:border-t-0 xl:pt-0"
          >
            <p class="text-sm text-muted-foreground">Parcelas em aberto</p>
            <p class="text-base font-semibold text-amber-600 dark:text-amber-400">
              {{ parcelasEmAberto }} de no máx. {{ recorrencia.maximoEmAberto }}
            </p>
            <p class="mt-1 text-xs text-muted-foreground">
              Mínimo mantido: {{ recorrencia.minimoGerado }}
            </p>
          </div>

          <div class="min-w-0 border-t border-border/50 pt-3 xl:border-t-0 xl:pt-0">
            <p class="text-sm text-muted-foreground">Período</p>
            <p class="text-base font-semibold text-foreground">
              {{ formatFinancialDate(recorrencia.dataInicio as string) }} →
              {{
                recorrencia.dataFim ? formatFinancialDate(recorrencia.dataFim as string) : 'sem fim'
              }}
            </p>
            <p class="mt-1 text-xs text-muted-foreground">
              {{ recorrencia.totalGerado }} ocorrência(s) gerada(s)
            </p>
          </div>
        </div>
      </CardContent>
    </Card>

    <Card class="shadow-sm" v-if="parcelasOrdenadas.length">
      <CardHeader
        class="flex flex-col gap-2 px-4 py-2 md:flex-row md:items-center md:justify-between"
      >
        <div class="min-w-0 space-y-1">
          <CardTitle class="flex flex-wrap items-center gap-2 text-base">
            <BadgeInfo class="h-4 w-4 text-primary" /> Parcelas e cobranças
            <span class="text-xs font-normal text-muted-foreground"
              >{{ cobrancasGeradas }} parcela(s) com cobrança gerada</span
            >
          </CardTitle>
          <p v-if="proximaParcela" class="text-xs font-normal text-muted-foreground">
            Próxima pendência ·
            {{ formatParcelaLabel(proximaParcela.numero, parcelasOrdenadas.length) }} ·
            <span
              :class="
                parcelaVencida(proximaParcela)
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-amber-600 dark:text-amber-400'
              "
            >
              {{ parcelaVencida(proximaParcela) ? 'Vencida desde' : 'Vence em' }}
              {{ formatFinancialDate(proximaParcela.vencimento) }}
            </span>
          </p>
          <p v-else class="text-xs font-normal text-emerald-600 dark:text-emerald-400">
            Todas as parcelas foram concluídas.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <label class="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <Checkbox
              :model-value="selecao.todosSelecionados.value"
              @update:model-value="selecao.toggleTodos()"
            />
            Selecionar todas
          </label>
          <button
            type="button"
            class="rounded-md border px-2 py-0.5 text-xs hover:bg-muted/50"
            @click="selecao.selecionarPendentes()"
          >
            Pendentes
          </button>
          <button
            type="button"
            class="rounded-md border px-2 py-0.5 text-xs hover:bg-muted/50"
            @click="selecao.selecionarPagas()"
          >
            Pagas
          </button>
          <button
            v-if="selecao.total.value"
            type="button"
            class="rounded-md border px-2 py-0.5 text-xs hover:bg-muted/50"
            @click="selecao.limpar()"
          >
            Limpar
          </button>
          <Button
            variant="outline"
            size="sm"
            :disabled="!lancamento?.id"
            @click="abrirAdicionarParcela"
          >
            <Plus class="h-4 w-4" /> Adicionar
          </Button>
        </div>
      </CardHeader>
      <CardContent class="px-4 pb-3">
        <ParcelasBulkBar
          :total="selecao.total.value"
          :valor="selecao.valorSelecionado.value"
          :pendentes="selecao.pendentesSelecionadas.value.length"
          :pagas="selecao.pagasSelecionadas.value.length"
          :sem-cobranca="parcelasParaCobranca.length"
          :processando="loteProcessando"
          @efetivar="abrirEfetivarLote"
          @cobrar="abrirCobrancaLote"
          @estornar="estornarSelecionadas"
          @excluir="excluirSelecionadas"
          @ignorar="atualizarIgnoradoSelecionadas(true)"
          @reativar="atualizarIgnoradoSelecionadas(false)"
          @limpar="selecao.limpar()"
        />

        <div class="divide-y divide-border/50">
          <div
            v-for="parcela in parcelasOrdenadas"
            :key="parcela.id"
            class="relative px-3 py-2"
            :class="selecao.estaSelecionada(parcela.id) ? 'ring-1 ring-primary/40' : ''"
          >
            <div
              class="absolute left-0 top-0 h-full w-1"
              :class="
                parcela.pago
                  ? 'bg-emerald-500'
                  : parcelaVencida(parcela)
                    ? 'bg-rose-500'
                    : 'bg-amber-500'
              "
            />

            <div class="flex items-center justify-between gap-3">
              <Checkbox
                class="ml-1.5 shrink-0"
                :model-value="selecao.estaSelecionada(parcela.id)"
                @update:model-value="selecao.toggle(parcela.id!)"
              />
              <div class="min-w-0 flex-1 space-y-1.5 pl-1">
                <div
                  class="flex items-start justify-between gap-3 cursor-pointer"
                  @click="selecao.toggle(parcela.id!)"
                >
                  <div class="min-w-0">
                    <p
                      class="flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-semibold tabular-nums"
                      :class="[
                        parcela.ignorado ? 'line-through opacity-70' : '',
                        parcela.pago
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : parcelaVencida(parcela)
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400',
                      ]"
                    >
                      {{ privateCurrency(parcela.valor || 0) }}
                      <span class="flex flex-wrap items-center gap-1.5">
                        <span class="text-xs font-normal text-muted-foreground">{{
                          getNumeroParcelaLabel(parcela)
                        }}</span>
                        <Badge
                          class="border-0 px-2 py-0 text-[10px]"
                          :class="
                            parcela.pago
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : parcelaVencida(parcela)
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                                : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                          "
                        >
                          {{
                            parcela.pago
                              ? 'Pago'
                              : parcelaVencida(parcela)
                                ? 'Atrasado'
                                : 'Pendente'
                          }}
                        </Badge>
                        <Badge
                          v-if="parcela.CobrancasFinanceiras?.length"
                          variant="outline"
                          class="px-2 py-0 text-[10px]"
                        >
                          Cobrança</Badge
                        >
                        <Badge
                          v-if="parcela.ignorado"
                          variant="outline"
                          class="px-2 py-0 text-[10px]"
                        >
                          Ignorada
                        </Badge>
                      </span>
                    </p>
                    <div
                      class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-normal text-muted-foreground"
                    >
                      <p class="min-w-0 break-words">
                        Conta:
                        <EntityLink
                          kind="conta"
                          :record-id="parcela.contaFinanceira ?? lancamento?.contasFinanceiroId"
                          :label="
                            parcela.ContaFinanceira?.nome ||
                            lancamento?.ContasFinanceiro?.nome ||
                            'Não informada'
                          "
                        />
                      </p>
                      <p
                        class="flex flex-wrap items-center gap-x-1"
                        :class="parcelaVencida(parcela) ? 'text-rose-600 dark:text-rose-400' : ''"
                      >
                        {{
                          parcela.pago
                            ? 'Vencimento'
                            : parcelaVencida(parcela)
                              ? 'Vencida desde'
                              : 'Vence em'
                        }}
                        {{ formatFinancialDate(parcela.vencimento) }}
                        <span
                          v-if="parcela.dataPagamento"
                          class="text-emerald-600 dark:text-emerald-400"
                        >
                          • Pgto {{ formatFinancialDate(parcela.dataPagamento, true) }}
                        </span>
                        <span v-if="parcela.formaPagamento"> • {{ parcela.formaPagamento }}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div class="flex items-center gap-1">
                <div class="hidden items-center gap-1 md:flex">
                  <Button
                    variant="outline"
                    size="icon"
                    class="h-8 w-8"
                    v-tooltip="parcela.ignorado ? 'Reativar nos cálculos' : 'Ignorar nos cálculos'"
                    @click="alternarIgnoradoParcela(parcela)"
                  >
                    <EyeOff class="h-4 w-4" />
                  </Button>
                  <Button
                    v-if="!parcela.pago"
                    variant="outline"
                    size="icon"
                    class="h-8 w-8"
                    v-tooltip="'Editar'"
                    @click="editarParcela(parcela)"
                  >
                    <PenLine class="h-4 w-4" />
                  </Button>
                  <Button
                    v-if="!parcela.pago"
                    variant="outline"
                    size="icon"
                    class="h-8 w-8 text-rose-600 hover:text-rose-700"
                    v-tooltip="'Excluir'"
                    @click="excluirParcela(parcela)"
                  >
                    <Trash2 class="h-4 w-4" />
                  </Button>
                  <Button
                    v-if="
                      uiStore.canCreateCharge &&
                      !parcela.pago &&
                      !parcela.CobrancasFinanceiras?.length
                    "
                    size="icon"
                    class="h-8 w-8"
                    v-tooltip="'Gerar cobrança'"
                    @click="gerarCobrancaParcela(parcela.id!, Number(parcela.valor || 0))"
                  >
                    <CircleDollarSign class="h-4 w-4" />
                  </Button>
                  <Button
                    v-if="parcela.CobrancasFinanceiras?.length"
                    variant="outline"
                    size="icon"
                    class="h-8 w-8"
                    v-tooltip="'Abrir cobrança'"
                    @click="openLinkCobranca(parcela.CobrancasFinanceiras[0].externalLink)"
                  >
                    <ExternalLink class="h-4 w-4" />
                  </Button>
                  <Button
                    v-if="lancamento?.tipo === 'RECEITA' && lancamento?.clienteId && !parcela.pago"
                    variant="outline"
                    size="icon"
                    class="h-8 w-8"
                    v-tooltip="'Enviar cobrança pelo WhatsApp'"
                    @click="abrirCobrancaRapida(parcela)"
                  >
                    <Send class="h-4 w-4" />
                  </Button>
                  <Button
                    v-if="!parcela.pago"
                    size="icon"
                    class="h-8 w-8 dark:text-white"
                    v-tooltip="lancamento?.tipo === 'DESPESA' ? 'Pagar' : 'Receber'"
                    @click="
                      efetivarParcela(
                        parcela.id!,
                        Number(parcela.valor || 0),
                        parcela.contaFinanceira,
                      )
                    "
                  >
                    <CheckCircle2 class="h-4 w-4" />
                  </Button>
                  <Button
                    v-else
                    size="icon"
                    variant="outline"
                    class="h-8 w-8"
                    v-tooltip="'Estornar'"
                    @click="estornarParcela(parcela.id!)"
                  >
                    <Undo2 class="h-4 w-4" />
                  </Button>
                  <Button v-if="parcela.pago && !uiStore.isMobile" size="icon" variant="outline" class="h-8 w-8"
                    aria-label="Exportar comprovante de quitação" v-tooltip="'Comprovante de quitação'"
                    @click="abrirComprovante(parcela.id!)">
                    <FileDown class="h-4 w-4" />
                  </Button>
                </div>
                <DropdownMenu v-if="uiStore.isMobile">
                  <DropdownMenuTrigger as-child>
                    <Button variant="outline" size="icon" class="h-8 w-8">
                      <MoreVertical class="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" class="w-44">
                    <DropdownMenuItem v-if="!parcela.pago" @click="editarParcela(parcela)">
                      <PenLine class="mr-2 h-4 w-4" /> Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="alternarIgnoradoParcela(parcela)">
                      <EyeOff class="mr-2 h-4 w-4" />
                      {{ parcela.ignorado ? 'Reativar nos cálculos' : 'Ignorar nos cálculos' }}
                    </DropdownMenuItem>
                    <DropdownMenuItem v-if="!parcela.pago" @click="excluirParcela(parcela)">
                      <Trash2 class="mr-2 h-4 w-4" /> Excluir
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      v-if="!parcela.pago"
                      @click="
                        efetivarParcela(
                          parcela.id!,
                          Number(parcela.valor || 0),
                          parcela.contaFinanceira,
                        )
                      "
                    >
                      <CheckCircle2 class="mr-2 h-4 w-4" />
                      {{ lancamento?.tipo === 'DESPESA' ? 'Pagar' : 'Receber' }}
                    </DropdownMenuItem>
                    <DropdownMenuItem v-else @click="estornarParcela(parcela.id!)">
                      <Undo2 class="mr-2 h-4 w-4" /> Estornar
                    </DropdownMenuItem>
                    <DropdownMenuItem v-if="parcela.pago" @select="abrirComprovante(parcela.id!)">
                      <FileDown class="mr-2 h-4 w-4" /> Comprovante de quitação
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      v-if="
                        uiStore.canCreateCharge &&
                        !parcela.pago &&
                        !parcela.CobrancasFinanceiras?.length
                      "
                      @click="gerarCobrancaParcela(parcela.id!, Number(parcela.valor || 0))"
                    >
                      <CircleDollarSign class="mr-2 h-4 w-4" /> Gerar cobrança
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      v-if="parcela.CobrancasFinanceiras?.length"
                      @click="openLinkCobranca(parcela.CobrancasFinanceiras[0].externalLink)"
                    >
                      <ExternalLink class="mr-2 h-4 w-4" /> Abrir cobrança
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      v-if="
                        lancamento?.tipo === 'RECEITA' && lancamento?.clienteId && !parcela.pago
                      "
                      @click="abrirCobrancaRapida(parcela)"
                    >
                      <Send class="mr-2 h-4 w-4" /> Enviar pelo WhatsApp
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    <MobileBottomBar v-if="uiStore.isMobile">
      <button
        type="button"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
        @click="goBack"
      >
        <ArrowLeft class="h-5 w-5" />
        <span class="text-xs">Voltar</span>
      </button>
      <button
        type="button"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
        @click="loadLancamento"
      >
        <RotateCw class="h-5 w-5" :class="{ 'animate-spin': loading }" />
        <span class="text-xs">Atualizar</span>
      </button>
      <button
        type="button"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary disabled:text-gray-300 dark:text-gray-300 dark:disabled:text-gray-600"
        :disabled="!lancamento?.id"
        @click="editarLancamento"
      >
        <PenLine class="h-5 w-5" />
        <span class="text-xs">Editar</span>
      </button>
      <button
        type="button"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary disabled:text-gray-300 dark:text-gray-300 dark:disabled:text-gray-600"
        :disabled="!lancamento?.id"
        @click="abrirAdicionarParcela"
      >
        <Plus class="h-5 w-5" />
        <span class="text-xs">Parcela</span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <button
            type="button"
            class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
            aria-label="Mais ações do lançamento"
          >
            <MoreVertical class="h-5 w-5" />
            <span class="text-xs">Mais</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end" class="w-64 max-w-[calc(100vw-1rem)]">
          <DropdownMenuItem :disabled="!lancamento?.id" @click="toggleNotificacaoVencimento">
            <BellOff v-if="lancamento?.notificarVencimento" class="mr-2 h-4 w-4" />
            <Bell v-else class="mr-2 h-4 w-4" />
            {{ lancamento?.notificarVencimento ? 'Não lembrar vencimento' : 'Lembrar vencimento' }}
          </DropdownMenuItem>
          <DropdownMenuItem
            v-if="podeNotificarCliente"
            :disabled="!lancamento?.id"
            @click="toggleNotificacaoClienteVencimento"
          >
            <BellOff v-if="lancamento?.notificarClienteVencimento" class="mr-2 h-4 w-4" />
            <Bell v-else class="mr-2 h-4 w-4" />
            {{
              lancamento?.notificarClienteVencimento
                ? 'Desativar aviso ao cliente'
                : 'Notificar cliente'
            }}
          </DropdownMenuItem>
          <DropdownMenuItem
            v-if="uiStore.canCreateCharge"
            :disabled="!parcelasOrdenadas.some((parcela) => !parcela.pago)"
            @click="gerarCobrancaFatura"
          >
            <CircleDollarSign class="mr-2 h-4 w-4" /> Gerar cobrança
          </DropdownMenuItem>
          <DropdownMenuItem v-if="lancamento?.parcelas?.some(parcela => parcela.pago)" @select="abrirComprovante()">
            <FileDown class="mr-2 h-4 w-4" /> Exportar comprovante de quitação
          </DropdownMenuItem>
          <DropdownMenuItem :disabled="!lancamento?.id" @click="exportPdfOpen = true">
            <FileDown class="mr-2 h-4 w-4" /> Exportar cobrança em PDF
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            class="text-red-600 focus:text-red-600"
            :disabled="!lancamento?.id"
            @click="deletar(lancamento?.id!)"
          >
            <Trash2 class="mr-2 h-4 w-4" /> Excluir lançamento
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </MobileBottomBar>

    <GerarCobranca />
    <ExportarComprovanteQuitacao v-if="lancamento && comprovanteOpen" v-model:open="comprovanteOpen"
      :lancamento-id="lancamento.id!" :parcela-id="comprovanteParcelaId" :descricao="lancamento.descricao" />
    <ExportarCobrancaPdf v-if="lancamento" v-model:open="exportPdfOpen" :lancamento="lancamento" />
    <LancamentoModal />
    <ClientesModal />
    <CobrancaRapidaModal
      v-model:open="cobrancaRapidaOpen"
      :cliente="lancamento?.cliente?.nome"
      :descricao="
        cobrancaRapidaParcela
          ? `${lancamento?.descricao} • ${getNumeroParcelaLabel(cobrancaRapidaParcela)}`
          : lancamento?.descricao
      "
      :valor="Number(cobrancaRapidaParcela?.valor || 0)"
      :mensagem-inicial="mensagemCobrancaPadrao"
      :sending="cobrancaRapidaSending"
      @enviar="enviarCobrancaRapida"
    />
    <ModalParcela />
    <ModalView
      v-model:open="openAdicionarParcela"
      size="md"
      title="Adicionar parcela"
      description="Inclua uma nova parcela pendente neste lançamento. O total será recalculado pelas parcelas."
    >
      <form class="grid grid-cols-1 gap-3 px-4" @submit.prevent="adicionarParcela">
        <div>
          <Label>Descrição</Label>
          <Input v-model="novaParcela.descricao" placeholder="Opcional" />
        </div>
        <div>
          <Label>Vencimento</Label>
          <Calendarpicker required :teleport="true" v-model="novaParcela.vencimento" />
        </div>
        <div>
          <Label>Valor</Label>
          <Input
            inputmode="decimal"
            v-model="novaParcela.valor"
            type="text"
            required
            placeholder="R$ 0,00"
            v-maska="moneyMaskOptions"
          />
        </div>
        <div class="mt-2 flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            :disabled="salvandoParcela"
            @click="openAdicionarParcela = false"
          >
            Cancelar
          </Button>
          <Button type="submit" class="text-white" :disabled="salvandoParcela">
            {{ salvandoParcela ? 'Salvando...' : 'Adicionar' }}
          </Button>
        </div>
      </form>
    </ModalView>
    <FormularioEfertivar @success="loadLancamento" />

    <EfetivarLoteModal
      v-model:open="efetivarLoteOpen"
      :parcelas-ids="selecao.pendentesSelecionadas.value.map((parcela) => parcela.id!)"
      :conta-financeira-padrao="lancamento?.contasFinanceiroId ?? null"
      @saved="onEfetivarLoteSalvo"
    />

    <CobrancaLoteModal
      v-model:open="cobrancaLoteOpen"
      :parcelas="parcelasParaCobranca"
      :cliente-id="lancamento?.clienteId"
      @finished="finalizarLote"
    />

    <AlertDialog :open="convertDialogOpen" @update:open="convertDialogOpen = $event">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Converter lançamento</AlertDialogTitle>
          <AlertDialogDescription>
            Este lançamento é uma {{ tipoAtual }} e será convertido em uma {{ tipoDestino }}. As
            parcelas existentes também passarão a ter essa nova natureza financeira.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel :disabled="converting">Cancelar</AlertDialogCancel>
          <AlertDialogAction :disabled="converting" @click="converterTipo">
            {{ converting ? 'Convertendo...' : `Converter para ${tipoDestino}` }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <FormularioRecorrencia
      v-if="lancamento?.id"
      v-model:open="recorrenciaOpen"
      :lancamento-id="lancamento.id"
      :recorrencia="recorrencia"
      :valor-sugerido="proximaParcela?.valor ?? parcelasOrdenadas[0]?.valor ?? null"
      @saved="loadLancamento"
    />
  </div>
</template>
