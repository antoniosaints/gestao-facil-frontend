import type { ProdutoBase, ProdutoCategoria, ProdutoVariante } from '@/types/schemas'
import http from '@/utils/axios'

type ReposicaoEstoque = {
  produtoId: number
  quantidade: number
  custo?: number
  data?: string
  notaFiscal?: string
  status?: string
  tipo?: 'ENTRADA' | 'SAIDA'
  fornecedor?: number | null
  desconto?: number
  frete?: number
  vendaId?: number
}

type DescarteEstoque = {
  produtoId: number
  quantidade: number
  motivo?: string
}

type ReposicaoLoteItem = {
  produtoId: number
  quantidade: number
  custo: number
}

type ReposicaoLote = {
  data?: string
  notaFiscal?: string
  fornecedor?: number | null
  frete?: number
  desconto?: number
  itens: ReposicaoLoteItem[]
}

type ProductReportType = 'catalogo' | 'movimentacoes' | 'vendas' | 'lucro'
type ProductReportScope = 'produto-base' | 'variante'

type ProductReportParams = {
  reportType: ProductReportType
  scope?: ProductReportScope
  targetId?: number
  inicio?: string
  fim?: string
  orderBy?: 'asc' | 'desc'
  catalogOrderBy?: 'codigo' | 'nome'
  catalogModel?: 'detalhado' | 'simples'
}

function downloadBlob(data: BlobPart, filename: string) {
  const blob = data instanceof Blob ? data : new Blob([data])
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.URL.revokeObjectURL(url)
}

function getTodayFileSuffix() {
  return new Date()
    .toLocaleDateString('pt-BR', { year: 'numeric', month: '2-digit', day: '2-digit' })
    .replace(/\//g, '-')
}

export interface CatalogoVariante {
  id: number
  nomeVariante: string
  preco: number | string
  imagem: string | null
  unidade: string | null
  estoque: number
  controlaEstoque: boolean | null
  ehPadrao: boolean
}

export interface CatalogoProduto {
  id: number
  nome: string
  descricao: string | null
  categoria: string | null
  imagem: string | null
  precoMin: number
  precoMax: number
  totalVariantes: number
  variantes: CatalogoVariante[]
}

export interface CatalogoLojaConfig {
  corPrimaria: string
  corSecundaria: string
  headerEstilo: 'padrao' | 'centralizado' | 'banner'
  bannerUrl: string | null
  bannerTitulo: string | null
  bannerSubtitulo: string | null
  mensagemBoasVindas: string | null
  mostrarPrecos: boolean
  pedidoWhatsapp: boolean
}

export interface CatalogoPublico {
  conta: {
    id: number
    nome: string
    nomeFantasia: string | null
    profile: string | null
    telefone: string | null
  }
  produtos: CatalogoProduto[]
  combos?: Array<{
    id: number
    nome: string
    descricao: string | null
    categoria: 'Combos'
    imagem: string | null
    preco: number
    quantidadeDisponivel: number | null
    componentes: Array<{
      tipo: 'PRODUTO' | 'SERVICO'
      id: number
      nome: string
      quantidade: number
    }>
  }>
  categorias: string[]
  // Presente quando o módulo Loja Virtual está ativo: a vitrine vira loja personalizada.
  loja?: { ativa: boolean; config: CatalogoLojaConfig | null }
}

export interface ProdutoAnalytics {
  ano: number
  mes: number | null
  moduloOuriveAtivo: boolean
  produto: {
    id: number
    nome: string
    variante: { id: number; nome: string } | null
  }
  anosDisponiveis: number[]
  kpis: {
    faturamento: number
    lucroLiquido: number
    markup: number
    vendas: number
    ordensServico: number
    ordensOurive?: number
    unidadesSaidas: number
    unidadesOutrasSaidas: number
    ticketMedio: number
    custoMedioAplicado: number
    custoMedioReposicao: number
    totalReposicoes: number
    valorReposicoes: number
    valorVendas: number
    totalEntradas: number
    estoqueAtual: number
    valorEstoque: number
  }
  mensal: Array<{
    mes: string
    vendas: number
    ordensServico: number
    ordensOurive?: number
    unidadesVendas: number
    unidadesOrdensServico: number
    unidadesOrdensOurive?: number
    unidadesOutrasSaidas: number
    unidadesSaidas: number
    faturamento: number
    lucroLiquido: number
    markup: number
  }>
}

export class ProdutoRepository {
  static async get(id: number, signal?: AbortSignal) {
    const res = await http.get(`/produtos/${id}`, { signal })
    return res.data
  }

  // Catálogo público (loja virtual) de uma conta. Endpoint sem autenticação.
  static async getCatalogoPublico(contaId: number) {
    const { data } = await http.get(`/produtos/publico/catalogo`, { params: { contaId } })
    return data?.data as CatalogoPublico
  }

  static async gerarSku(params: {
    nome?: string
    nomeVariante?: string
    produtoBaseId?: number | null
  }) {
    const { data } = await http.get(`/produtos/gerar-sku`, {
      params: {
        nome: params.nome?.trim() || undefined,
        nomeVariante: params.nomeVariante?.trim() || undefined,
        produtoBaseId: params.produtoBaseId ?? undefined,
      },
    })
    return (data?.data?.sku ?? '') as string
  }

  static async remove(id: number) {
    await http.delete(`/produtos/${id}`)
  }

  // Ação em massa: mostra/oculta produtos no catálogo online. No modo 'base' os ids são de
  // produtos base (aplica a todas as variantes); no modo 'variante', ids das variantes.
  static async setCatalogoVisibilidade(
    ids: number[],
    mostrarNoCatalogo: boolean,
    scope: 'base' | 'variante',
  ) {
    const { data } = await http.patch(`/produtos/catalogo/visibilidade`, {
      ids,
      mostrarNoCatalogo,
      scope,
    })
    return data?.data as { atualizados: number }
  }

  static async update(produto: Partial<ProdutoBase>, id: number) {
    produto.id = id
    const { data } = await http.post(`/produtos`, produto)
    return data?.data as ProdutoBase
  }

  static async save(produto: Omit<ProdutoBase, 'id'>) {
    const { data } = await http.post(`/produtos`, produto)
    return data?.data as ProdutoBase
  }

  static async resumo(id: number) {
    const { data } = await http.get(`/produtos/${id}/resumo`)
    return data
  }

  static async getAnalytics(id: number, ano: number, varianteId?: number, mes?: number) {
    const { data } = await http.get(`/produtos/${id}/analytics`, {
      params: { ano, varianteId, mes },
    })
    return data as ProdutoAnalytics
  }

  static async exportAnalyticsPdf(id: number, ano: number, varianteId?: number, mes?: number) {
    const response = await http.get(`/produtos/${id}/analytics/pdf`, {
      params: { ano, varianteId, mes },
      responseType: 'blob',
    })
    const variantSuffix = varianteId ? `_variante-${varianteId}` : ''
    const monthSuffix = mes ? `_mes-${String(mes).padStart(2, '0')}` : ''
    downloadBlob(response.data, `analytics_produto_${ano}${monthSuffix}${variantSuffix}.pdf`)
  }

  static async csvDownload() {
    const data = await http.get(`/produtos/download/csv`, {
      responseType: 'blob',
      headers: { 'Content-Type': 'text/csv' },
    })

    downloadBlob(data.data, 'produtos_base.csv')
  }

  static async sendCsvUpload(file: File) {
    const data = new FormData()
    data.append('arquivo', file)
    await http.post('/produtos/importar/csv', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  }

  static async gerarRelatorioGeral(
    inicio?: string,
    fim?: string,
    orderBy: 'codigo' | 'nome' = 'nome',
    model: 'detalhado' | 'simples' = 'detalhado',
  ) {
    const data = await http.get(`/produtos/relatorio`, {
      params: {
        inicio,
        fim,
        orderBy,
        model,
      },
      responseType: 'blob',
      headers: {
        'Content-Type': 'application/pdf',
      },
    })

    downloadBlob(data.data, `relatorio-catalogo-produtos-${model}-${getTodayFileSuffix()}.pdf`)
  }

  static async gerarRelatorioVendas(
    scope: ProductReportScope,
    targetId: number,
    inicio?: string,
    fim?: string,
  ) {
    const data = await http.get(`/produtos/relatorio/vendas`, {
      params: {
        targetType: scope === 'produto-base' ? 'BASE' : 'VARIANTE',
        targetId,
        inicio,
        fim,
      },
      responseType: 'blob',
      headers: {
        'Content-Type': 'application/pdf',
      },
    })

    downloadBlob(data.data, `relatorio-vendas-produto-${getTodayFileSuffix()}.pdf`)
  }

  static async gerarRelatorioLucro(
    scope: ProductReportScope,
    targetId: number,
    inicio?: string,
    fim?: string,
  ) {
    const data = await http.get(`/produtos/relatorio/lucro`, {
      params: {
        targetType: scope === 'produto-base' ? 'BASE' : 'VARIANTE',
        targetId,
        inicio,
        fim,
      },
      responseType: 'blob',
      headers: {
        'Content-Type': 'application/pdf',
      },
    })

    downloadBlob(data.data, `relatorio-lucro-produto-${getTodayFileSuffix()}.pdf`)
  }

  static async gerarRelatorio(params: ProductReportParams) {
    if (params.reportType === 'catalogo') {
      return this.gerarRelatorioGeral(params.inicio, params.fim, params.catalogOrderBy, params.catalogModel)
    }

    if (params.reportType === 'vendas') {
      if (!params.scope || !params.targetId) {
        throw new Error('Selecione um produto base ou variante para gerar o relatório de vendas.')
      }
      return this.gerarRelatorioVendas(params.scope, params.targetId, params.inicio, params.fim)
    }

    if (params.reportType === 'lucro') {
      if (!params.scope || !params.targetId) {
        throw new Error('Selecione um produto base ou variante para gerar o relatório de lucro.')
      }
      return this.gerarRelatorioLucro(params.scope, params.targetId, params.inicio, params.fim)
    }

    if (!params.targetId) {
      throw new Error('Selecione uma variante para gerar o relatório de movimentações.')
    }

    return ProdutoVarianteRepository.gerarRelatorio(params.targetId, params.orderBy || 'desc')
  }

  static async getResumoGeral(inicio?: string, fim?: string) {
    const { data } = await http.get(`/produtos/graficos/resumo-geral`, {
      params: {
        inicio,
        fim,
      },
    })
    return data
  }

  static async getPainel(inicio?: string, fim?: string, signal?: AbortSignal) {
    const { data } = await http.get(`/produtos/graficos/painel`, {
      signal,
      params: {
        ...(inicio ? { inicio } : {}),
        ...(fim ? { fim } : {}),
      },
    })
    return data
  }

  static async getMovimentacoesResumo(params: Record<string, any>) {
    const { data } = await http.get(`/produtos/movimentacoes/resumo`, { params })
    return data
  }

  static async reporLote(reposicao: ReposicaoLote) {
    const { data } = await http.post(`/produtos/reposicao/lote`, reposicao)
    return data
  }

  static async getReposicoesMensais(inicio?: string, fim?: string) {
    const { data } = await http.get(`/produtos/graficos/reposicao-mensal`, {
      params: {
        inicio,
        fim,
      },
    })
    return data
  }

  static async getTicketMedioMensal(inicio?: string, fim?: string) {
    const { data } = await http.get(`/produtos/graficos/ticket-medio`, {
      params: {
        inicio,
        fim,
      },
    })
    return data
  }

  static async getProdutosMenosSaidas(inicio?: string, fim?: string) {
    const { data } = await http.get(`/produtos/graficos/menos-saida`, {
      params: {
        inicio,
        fim,
      },
    })
    return data
  }

  static async getProdutosMaisSaidas(inicio?: string, fim?: string) {
    const { data } = await http.get(`/produtos/graficos/mais-repostos`, {
      params: {
        inicio,
        fim,
      },
    })
    return data
  }

  static async getFluxoEstoqueMensal(inicio?: string, fim?: string) {
    const { data } = await http.get(`/produtos/graficos/fluxo-estoque`, {
      params: {
        inicio,
        fim,
      },
    })
    return data
  }

  static async getDistribuicaoCategorias() {
    const { data } = await http.get(`/produtos/graficos/categorias`)
    return data
  }

  static async getSaudeEstoque() {
    const { data } = await http.get(`/produtos/graficos/saude-estoque`)
    return data
  }

  static async getLucroMedioProdutos(inicio?: string, fim?: string) {
    const { data } = await http.get(`/produtos/graficos/lucro-medio`, {
      params: {
        inicio,
        fim,
      },
    })
    return data
  }

  static async getGiroEstoqueProdutos(inicio?: string, fim?: string) {
    const { data } = await http.get(`/produtos/graficos/giro-estoque`, {
      params: {
        inicio,
        fim,
      },
    })
    return data
  }

  static async getMargemContribuicao(inicio?: string, fim?: string) {
    const { data } = await http.get(`/produtos/graficos/margem-media`, {
      params: {
        inicio,
        fim,
      },
    })
    return data
  }
}

export class ProdutoVarianteRepository {
  static async get(id: number) {
    const res = await http.get(`/produtos/variantes/${id}`)
    return res.data
  }

  static async list(produtoBaseId: number) {
    const res = await http.get(`/produtos/${produtoBaseId}/variantes`)
    return res.data
  }

  static async save(produto: Partial<ProdutoVariante> & { produtoBaseId: number }) {
    const { data } = await http.post(`/produtos/variantes`, produto)
    return data?.data as ProdutoVariante
  }

  static async remove(id: number) {
    await http.delete(`/produtos/variantes/${id}`)
  }

  // Envia a imagem da variante (multipart). O backend faz o scale down e sobe no storage (R2),
  // substituindo a imagem anterior. Retorna a referência salva.
  static async uploadImagem(id: number, file: File) {
    const form = new FormData()
    form.append('file', file)
    const { data } = await http.post(`/produtos/variantes/${id}/imagem`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data?.data as { id: number; imagem: string; imagemUrl: string }
  }

  static async removeImagem(id: number) {
    await http.delete(`/produtos/variantes/${id}/imagem`)
  }

  // Persiste a mudança de imagem de uma variante já existente: envia a nova ou remove a atual.
  static async persistImagem(id: number, change: { file?: File | null; remove?: boolean }) {
    if (change.file) {
      return this.uploadImagem(id, change.file)
    }
    if (change.remove) {
      await this.removeImagem(id)
    }
    return null
  }

  static async resumo(id: number, signal?: AbortSignal) {
    const { data } = await http.get(`/produtos/variantes/${id}/resumo`, { signal })
    return data.data
  }

  static async repor(reposicao: ReposicaoEstoque) {
    await http.post(`/produtos/reposicao`, reposicao)
  }

  static async descartar(descarte: DescarteEstoque) {
    await http.post(`/produtos/descarte`, descarte)
  }

  static async gerarEtiquetas(
    id: number,
    quantidade?: number,
    opcoes?: { nome?: boolean; preco?: boolean },
  ) {
    const params = new URLSearchParams()
    if (quantidade) params.set('quantidade', String(quantidade))
    if (opcoes?.nome) params.set('nome', 'true')
    if (opcoes?.preco) params.set('preco', 'true')
    const query = params.toString()

    const data = await http.get(`/produtos/${id}/etiquetas${query ? `?${query}` : ''}`, {
      responseType: 'blob',
      headers: { 'Content-Type': 'application/pdf' },
    })

    downloadBlob(data.data, `etiquetas-produto-${id}-${getTodayFileSuffix()}.pdf`)
  }

  static async gerarFolhaEtiquetas(payload: {
    modeloId: string
    posicaoInicial?: number
    itens: { produtoId: number; quantidade: number }[]
  }) {
    const data = await http.post(`/produtos/etiquetas/folha`, payload, {
      responseType: 'blob',
      headers: { 'Content-Type': 'application/json' },
    })

    downloadBlob(data.data, `etiquetas-${getTodayFileSuffix()}.pdf`)
  }

  static async gerarRelatorio(id: number, orderBy: 'asc' | 'desc') {
    const data = await http.get(`/produtos/relatorio/reposicao/${id}?orderBy=${orderBy}`, {
      responseType: 'blob',
      headers: {
        'Content-Type': 'application/pdf',
      },
    })

    downloadBlob(data.data, `relatorio-movimentacoes-variante-${getTodayFileSuffix()}.pdf`)
  }
}

export class ProdutoCategoriaRepository {
  static async list(categoria?: number) {
    const { data } = await http.get(`/produtos/categorias`, {
      params: {
        page: 1,
        pageSize: 200,
        categoria,
      },
    })
    return data
  }

  static async save(categoria: Partial<ProdutoCategoria>) {
    const { data } = await http.post(`/produtos/categorias`, categoria)
    return data.data as ProdutoCategoria
  }

  static async remove(id: number) {
    await http.delete(`/produtos/categorias/${id}`)
  }
}
