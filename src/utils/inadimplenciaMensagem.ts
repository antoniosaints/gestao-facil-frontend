import { financialDateKey, formatFinancialDate } from './financialDate'
import { formatCurrencyBR } from './formatters'
import type { DividaCliente } from '@/types/clienteCobranca'

export const variaveisInadimplencia = [
  { token: '{cliente}', label: 'Cliente', description: 'Nome do cliente cadastrado.' },
  { token: '{cpfCliente}', label: 'CPF/CNPJ do cliente', description: 'CPF ou CNPJ cadastrado; fica vazio quando não informado.' },
  { token: '{descricao}', label: 'Descrição', description: 'Descrição do lançamento; na seleção de vários, reúne as descrições selecionadas.' },
  { token: '{valor}', label: 'Total pendente', description: 'Total em aberto do lançamento. Nas ações rápidas, total das parcelas selecionadas.' },
  { token: '{totalAtrasado}', label: 'Total atrasado', description: 'Saldo vencido em aberto de todas as receitas do cliente, descontando pagamentos parciais e registros ignorados.' },
  { token: '{totalPago}', label: 'Total pago', description: 'Total já recebido nas receitas do cliente, incluindo pagamentos parciais e excluindo registros ignorados.' },
  { token: '{valorParcela}', label: 'Valor da parcela', description: 'Valor da parcela do lembrete; na seleção, saldo da primeira parcela por vencimento.' },
  { token: '{vencimento}', label: 'Vencimento', description: 'Vencimento da parcela do lembrete; na seleção, o primeiro vencimento.' },
  { token: '{parcela}', label: 'Nº da parcela', description: 'Número da parcela do lembrete ou da primeira parcela selecionada.' },
  { token: '{totalParcelas}', label: 'Total de parcelas', description: 'Quantidade de parcelas pendentes no lançamento; nas ações rápidas, quantidade selecionada.' },
  { token: '{situacao}', label: 'Situação', description: 'Indica se a parcela vence hoje, em quantos dias vence ou há quantos dias venceu.' },
]

export function mensagemCobranca(template: string, cliente: { nome: string; documento?: string | null },
  parcelas: DividaCliente[], totais: { totalAtrasado: number; totalPago: number }, hoje = financialDateKey()) {
  if (!parcelas.length) return ''
  const primeira = [...parcelas].sort((a, b) => a.vencimento.localeCompare(b.vencimento) || a.id - b.id)[0]
  const dias = Math.round((Date.parse(hoje) - Date.parse(financialDateKey(primeira.vencimento))) / 86400000)
  const situacao = dias === 0 ? 'vence hoje' : dias === 1 ? 'venceu ontem' : dias > 0 ? `venceu há ${dias} dias` : dias === -1 ? 'vence amanhã' : `faltam ${-dias} dias`
  const vars: Record<string, string> = {
    cliente: cliente.nome, cpfcliente: cliente.documento || '',
    descricao: [...new Set(parcelas.map(p => p.lancamento.descricao))].join('; '),
    valor: formatCurrencyBR(parcelas.reduce((sum, p) => sum + Math.round(p.valor * 100), 0) / 100),
    totalatrasado: formatCurrencyBR(totais.totalAtrasado), totalpago: formatCurrencyBR(totais.totalPago),
    valorparcela: formatCurrencyBR(primeira.valor), vencimento: formatFinancialDate(primeira.vencimento),
    parcela: String(primeira.numero), totalparcelas: String(parcelas.length), situacao,
  }
  return template.replace(/\{(\w+)\}/g, (match, key: string) => Object.prototype.hasOwnProperty.call(vars, key.toLowerCase()) ? vars[key.toLowerCase()] : match)
}
