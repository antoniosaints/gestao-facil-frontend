export function pagePermission(path: string, meta: { isPublic?: boolean; permissao?: unknown; restauranteCapability?: unknown; ouriveCapability?: unknown } = {}): string | null {
  if (meta.isPublic) return null
  if (path.startsWith('/admin') || Number(meta.permissao) >= 100) return 'plataforma:administrar'
  if (typeof meta.restauranteCapability === 'string') return `restaurante:${meta.restauranteCapability.toLowerCase()}`
  if (typeof meta.ouriveCapability === 'string') return `ourive:${meta.ouriveCapability.toLowerCase()}`
  let p = path.split('?')[0].replace(/\/$/, '') || '/'
  if (p.startsWith('/modofacil')) p = p.replace('/modofacil', '') || '/'
  if (p === '/dashboard') return 'dashboard:visualizar'
  if (p === '/') return 'dashboard:visualizar'
  if (/^\/(usuario\/perfil|plano|assinatura(?:\/|$)|loja(?:\/|$)|apps\/acesso|changelog|navegacao|modulos|cobertura|recursos)/.test(p)) return 'sessao:propria'
  const panel = /\/dashboard|\/painel|\/relatorios/.test(p)
  if (p.startsWith('/vendas/caixas') || p.startsWith('/caixas')) return 'caixas:visualizar'
  if (/^\/vendas\/pdv/.test(p)) return 'vendas:pdv'
  if (p.startsWith('/reservas/configuracoes')) return 'reservas:configurar'
  if (p.startsWith('/notas-fiscais/configuracoes')) return 'notas_fiscais:configurar'
  if (p.startsWith('/arena/quadras')) return 'arena:gerenciar_quadras'
  if (p.startsWith('/financeiro/caixinhas')) return 'caixinhas:visualizar'
  if (p.startsWith('/financeiro/cartoes')) return 'cartoes:visualizar'
  if (p.startsWith('/financeiro/emprestimos')) return 'emprestimos:visualizar'
  if (p.startsWith('/administracao/usuarios') || p.startsWith('/usuarios')) return 'usuarios:visualizar'
  if (p.startsWith('/produtos/combos')) return 'combos:visualizar'
  if (p.startsWith('/produtos/reposicao') || p.startsWith('/estoque/reposicao')) return 'produtos:repor_estoque'
  if (p.startsWith('/produtos/descarte')) return 'produtos:descartar_estoque'
  if (p.startsWith('/chat/ia') || p.startsWith('/core-ia')) return 'core_ia:conversar'
  if (p.startsWith('/integracoes/api')) return 'integracoes:gerenciar_tokens'
  if (p === '/comandas' || p.startsWith('/comandas/')) return 'restaurante:comandas_operar'
  if (p.startsWith('/restaurante/entregador')) return null
  if (p.startsWith('/restaurante/')) {
    const section = p.split('/')[2]
    const capability = ({ salao: 'salao_visualizar', kds: 'kds_visualizar', cardapio: 'cardapio_visualizar', configuracoes: 'configuracoes_gerenciar', papeis: 'papeis_gerenciar', impressao: 'impressao_visualizar', pedidos: 'pedidos_visualizar', entregas: 'pedidos_visualizar', caixas: 'pedidos_operar', painel: 'pedidos_visualizar' } as Record<string, string>)[section]
    if (capability) return `restaurante:${capability}`
  }
  const module = Object.entries({ vendas: 'vendas', produtos: 'produtos', estoque: 'produtos', clientes: 'clientes', pessoas: 'clientes', servicos: 'servicos', ordens: 'servicos', financeiro: 'financeiro', relatorios: 'relatorios', configuracoes: 'configuracoes', metas: 'metas', assinaturas: 'assinaturas', atendimento: 'atendimento', 'loja-virtual': 'loja_virtual', whatsapp: 'whatsapp', reservas: 'reservas', arena: 'arena', ourive: 'ourive', restaurante: 'restaurante', 'notas-fiscais': 'notas_fiscais', cobrancas: 'financeiro' }).find(([prefix]) => p === `/${prefix}` || p.startsWith(`/${prefix}/`))?.[1]
  if (!module) return null
  if (/\/(novo|nova|cadastro)$/.test(p)) return `${module}:${module === 'financeiro' ? 'lancar_financeiro' : 'criar'}`
  if (/\/(editar|edicao)(\/|$)/.test(p)) return `${module}:${module === 'financeiro' ? 'editar_financeiro' : 'editar'}`
  return `${module}:${panel ? 'painel' : 'visualizar'}`
}
