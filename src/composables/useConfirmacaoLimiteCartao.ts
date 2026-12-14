import { onScopeDispose, shallowRef } from 'vue'

export interface AvisoLimiteCartao {
  cartaoId: number
  cartaoNome: string
  limite: number
  utilizado: number
  disponivel: number
  valorDespesa: number
  excedente: number
  totalFaturasPendentes: number
  faturasAtrasadas: number
  faturasPendentes: Array<{
    id: number
    referencia: string
    vencimento: string
    saldoDevedor: number
  }>
  confirmacao: string
}
export function useConfirmacaoLimiteCartao() {
  const aviso = shallowRef<AvisoLimiteCartao | null>(null)
  let sequencia = 0
  let resolver: ((continuar: boolean) => void) | null = null
  function responder(continuar: boolean) {
    const finalizar = resolver
    resolver = null
    aviso.value = null
    finalizar?.(continuar)
  }
  function cancelar() {
    sequencia++
    responder(false)
  }
  onScopeDispose(cancelar)
  async function executar<T>(
    operacao: (confirmacao?: string) => Promise<T>,
  ): Promise<{ cancelado: true } | { cancelado: false; resultado: T }> {
    const atual = ++sequencia
    let confirmacao: string | undefined
    for (;;) {
      try {
        const resultado = await operacao(confirmacao)
        return atual === sequencia ? { cancelado: false, resultado } : { cancelado: true }
      } catch (error: any) {
        if (atual !== sequencia) return { cancelado: true }
        const payload = error?.response?.data?.error
        if (
          payload?.code !== 'CARTAO_LIMITE_EXCEDIDO' ||
          typeof payload.details?.confirmacao !== 'string'
        )
          throw error
        const avisoAtual = payload.details as AvisoLimiteCartao
        const continuar = await new Promise<boolean>((resolve) => {
          resolver = resolve
          aviso.value = avisoAtual
        })
        if (!continuar) return { cancelado: true }
        confirmacao = avisoAtual.confirmacao
      }
    }
  }
  return { aviso, executar, responder, cancelar }
}
