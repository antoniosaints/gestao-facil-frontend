import type { FormTarget } from './formDialogs'
export function formPermission(target: FormTarget): string {
  const f = target.form
  if (f === 'estoque' || f === 'estoque-lote') return target.params?.operacao === 'descarte' ? 'produtos:descartar_estoque' : 'produtos:repor_estoque'
  if (f === 'financeiro-transferir') return 'financeiro:transferir_contas'
  if (f === 'financeiro-cobranca-nova') return 'financeiro:gerenciar_cobrancas'
  if (f === 'financeiro-parcela') return 'financeiro:editar_financeiro'
  if (f === 'financeiro-recorrencia') return 'financeiro:gerenciar_recorrencias'
  if (f === 'lancamento-novo') return 'financeiro:lancar_financeiro'
  if (f === 'lancamento-editar') return 'financeiro:editar_financeiro'
  const module = f.startsWith('pessoa') ? 'clientes' : f.startsWith('venda') ? 'vendas' : f.startsWith('servico') || f.startsWith('ordem') ? 'servicos' : 'produtos'
  return `${module}:${/novo|nova/.test(f) ? 'criar' : 'editar'}`
}
