import { computed, inject, provide, ref, shallowRef, type InjectionKey } from 'vue'
import { isAxiosError } from 'axios'
import { useToast } from 'vue-toastification'
import { useConfirm } from '@/composables/useConfirm'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import {
  LancamentosRepository,
  type ParcelaIgnoradaLote,
} from '@/repositories/lancamento-repository'
import type { ParcelaListing } from './columns'

type Acao = 'efetivar' | 'estornar' | 'excluir' | 'ignorar' | 'reativar'
const verbos: Record<Acao, string> = {
  efetivar: 'efetivadas',
  estornar: 'estornadas',
  excluir: 'excluídas',
  ignorar: 'ignoradas nos cálculos',
  reativar: 'reativadas nos cálculos',
}
const key: InjectionKey<ReturnType<typeof criarLote>> = Symbol('parcelas-listagem-lote')

function criarLote() {
  const store = useLancamentosStore()
  const toast = useToast()
  const selecionados = shallowRef(new Map<number, ParcelaListing>())
  const selecionadas = computed(() => [...selecionados.value.values()])
  const total = computed(() => selecionados.value.size)
  const valor = computed(
    () =>
      selecionadas.value.reduce((sum, row) => sum + Math.round(Number(row.valor) * 100), 0) / 100,
  )
  const pendentes = computed(() => selecionadas.value.filter((row) => !row.pago).length)
  const pagas = computed(() => total.value - pendentes.value)
  const ocupado = ref(false)
  const efetivarOpen = ref(false)
  const idsEfetivar = ref<number[]>([])
  const snapshotEfetivar = shallowRef<ParcelaListing[]>([])
  const processando = computed(() => ocupado.value || efetivarOpen.value)
  const resultado = ref<{
    acao: string
    atualizadas: number
    ignoradas: (ParcelaIgnoradaLote & { descricao: string })[]
  } | null>(null)
  const contaPadrao = computed(() => {
    const ids = [
      ...new Set(
        snapshotEfetivar.value
          .map((row) => row.contasFinanceiroId ?? row.contaFinanceira)
          .filter((id): id is number => typeof id === 'number'),
      ),
    ]
    return ids.length === 1 ? ids[0] : null
  })

  function limpar() {
    selecionados.value = new Map()
  }
  function estaSelecionada(id: number) {
    return selecionados.value.has(id)
  }
  function marcar(row: ParcelaListing, selected: boolean) {
    if (processando.value) return
    const next = new Map(selecionados.value)
    if (selected) next.set(row.id, row)
    else next.delete(row.id)
    selecionados.value = next
  }
  function marcarPagina(rows: ParcelaListing[], selected: boolean) {
    if (processando.value) return
    const next = new Map(selecionados.value)
    for (const row of rows) {
      if (selected) next.set(row.id, row)
      else next.delete(row.id)
    }
    selecionados.value = next
  }
  function atualizarVisiveis(rows: ParcelaListing[]) {
    const next = new Map(selecionados.value)
    let changed = false
    for (const row of rows)
      if (next.has(row.id) && next.get(row.id) !== row) {
        next.set(row.id, row)
        changed = true
      }
    if (changed) selecionados.value = next
  }

  function finalizar(
    acao: Acao,
    atualizadas: number,
    ignoradas: ParcelaIgnoradaLote[],
    snapshot: ParcelaListing[],
  ) {
    const labels = new Map(
      snapshot.map((row) => [
        row.id,
        `${row.descricao} · ${row.numero === 0 ? 'Entrada' : `Parcela ${row.numero}`}`,
      ]),
    )
    resultado.value = {
      acao: verbos[acao],
      atualizadas,
      ignoradas: ignoradas.map((item) => ({
        ...item,
        descricao: labels.get(item.id) || `Parcela #${item.id}`,
      })),
    }
    const message = `${atualizadas} parcela(s) ${verbos[acao]}.${ignoradas.length ? ` ${ignoradas.length} não puderam receber a operação.` : ''}`
    if (ignoradas.length || !atualizadas) toast.warning(message)
    else toast.success(message)
    limpar()
    store.updateTable()
  }

  function falha(error: unknown, acao: Acao, snapshot: ParcelaListing[]) {
    const data = isAxiosError(error) ? error.response?.data : undefined
    if (Array.isArray(data?.data?.ignoradas)) finalizar(acao, 0, data.data.ignoradas, snapshot)
    else toast.error(data?.message || 'Não foi possível concluir o lote. A seleção foi mantida.')
  }

  function abrirEfetivar() {
    if (processando.value || !pendentes.value) return
    snapshotEfetivar.value = [...selecionadas.value]
    idsEfetivar.value = snapshotEfetivar.value.map((row) => row.id)
    efetivarOpen.value = true
  }
  function efetivadas(data: { efetivadas: number; ignoradas: ParcelaIgnoradaLote[] }) {
    finalizar('efetivar', data.efetivadas, data.ignoradas, snapshotEfetivar.value)
  }

  async function executar(acao: Exclude<Acao, 'efetivar'>) {
    if (processando.value || !total.value) return
    const snapshot = [...selecionadas.value]
    const ids = snapshot.map((row) => row.id)
    ocupado.value = true
    const titles = {
      estornar: 'Estornar parcelas',
      excluir: 'Excluir parcelas',
      ignorar: 'Ignorar parcelas',
      reativar: 'Reativar parcelas',
    }
    try {
      const confirm = await useConfirm().confirm({
        variant: acao === 'estornar' || acao === 'excluir' ? 'alert-dialog' : 'dialog',
        title: titles[acao],
        message:
          acao === 'estornar'
            ? `Estornar os pagamentos entre as ${ids.length} parcelas selecionadas? As parcelas estornadas voltarão a ficar pendentes. Parcelas não pagas ou protegidas serão puladas e informadas no resultado.`
            : acao === 'excluir'
            ? `Excluir as parcelas permitidas entre ${ids.length} selecionada(s)? Parcelas pagas, com cobrança, protegidas ou a última de um lançamento serão puladas. Cada lançamento manterá ao menos uma parcela.`
            : `Aplicar a operação às ${ids.length} parcelas selecionadas? As que não puderem recebê-la serão puladas e informadas no resultado.`,
        confirmText: titles[acao],
      })
      if (!confirm) return
      if (acao === 'excluir') {
        const response = await LancamentosRepository.deletarMultiplasParcelas(ids)
        finalizar(acao, response.data?.excluidas ?? 0, response.data?.ignoradas ?? [], snapshot)
      } else if (acao === 'estornar') {
        const response = await LancamentosRepository.estornarMultiplasParcelas(ids)
        finalizar(acao, response.data?.estornadas ?? 0, response.data?.ignoradas ?? [], snapshot)
      } else {
        const response = await LancamentosRepository.atualizarIgnoradoMultiplasParcelas(
          ids,
          acao === 'ignorar',
        )
        finalizar(acao, response.data?.atualizadas ?? 0, response.data?.ignoradas ?? [], snapshot)
      }
    } catch (error) {
      falha(error, acao, snapshot)
    } finally {
      ocupado.value = false
    }
  }

  return {
    selecionadas,
    total,
    valor,
    pendentes,
    pagas,
    processando,
    resultado,
    efetivarOpen,
    idsEfetivar,
    contaPadrao,
    limpar,
    marcar,
    marcarPagina,
    estaSelecionada,
    atualizarVisiveis,
    abrirEfetivar,
    efetivadas,
    executar,
  }
}

export function provideParcelasLote() {
  const lote = criarLote()
  provide(key, lote)
  return lote
}
export function useParcelasLote() {
  return inject(key, null) ?? provideParcelasLote()
}
