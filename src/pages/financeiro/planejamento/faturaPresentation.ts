import type { CartaoCredito, FaturaCartao, FaturaDetalhe } from '@/repositories/planejamento-financeiro-repository'
import { financialDateKey, formatFinancialDate } from '@/utils/financialDate'
import { formatParcelaLabel } from '@/utils/formatters'
export const saldoDaFatura = (f: FaturaCartao) => f.saldoDevedor ?? (f.paga ? 0 : f.valor)
/** A fatura vigente no resumo é a primeira pendente por vencimento. */
export function faturaVigenteDoCartao(cartao: Pick<CartaoCredito, 'faturas'>) {
  return [...(cartao.faturas ?? [])]
    .filter(fatura => !fatura.paga && saldoDaFatura(fatura) > 0)
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento) || a.id - b.id)[0] ?? null
}
export function estadoDaFatura(f: FaturaCartao, diaFechamento?: number, hoje = financialDateKey()) {
  if (f.paga) return 'Paga'
  if ((f.valorPago ?? 0) > 0) return 'Parcialmente paga'
  if (f.vencimento < hoje) return 'Vencida'
  if (f.fechamento <= hoje) return 'Fechada'
  if (diaFechamento) {
    const [ano, mes, dia] = hoje.split('-').map(Number)
    const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate()
    const offset = dia >= Math.min(diaFechamento, ultimoDia) ? 1 : 0
    const mesAtual = new Date(Date.UTC(ano, mes - 1 + offset, 1)).toISOString().slice(0, 7)
    if (f.fechamento.slice(0, 7) > mesAtual) return 'Futura'
  }
  return 'Aberta'
}
export function csvDaFatura(parcelas: FaturaDetalhe['parcelas']) {
  const linhas = [
    ['Data do lançamento', 'Descrição', 'Categoria', 'Parcela', 'Valor', 'Situação'],
    ...parcelas.map((p) => [
      p.dataLancamento ? formatFinancialDate(p.dataLancamento) : '',
      p.descricao,
      p.categoria ?? '',
      formatParcelaLabel(p.numero, p.totalParcelas, 'curto'),
      p.valor.toFixed(2).replace('.', ','),
      p.pagoIndividualmente ? 'Paga individualmente' : p.pago ? 'Efetivada' : 'Pendente',
    ]),
  ]
  return (
    '\ufeff' +
    linhas
      .map((linha) =>
        linha
          .map((value) => {
            const text = /^[=+@\-\t\r]/.test(value) ? `'${value}` : value
            return `"${text.replace(/"/g, '""')}"`
          })
          .join(';'),
      )
      .join('\r\n')
  )
}
