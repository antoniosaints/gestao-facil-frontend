import type { ProdutoBase } from '../../src/types/schemas'
const variant = (id: number, nome: string, codigo: string, estoque: number) => ({
  id,
  produtoBaseId: 41,
  produtoBaseNome: 'Ouro',
  nome: 'Ouro',
  nomeVariante: nome,
  codigo,
  status: 'ATIVO',
  estoque,
  minimo: 0.5,
  unidade: 'g',
  preco: 700,
  precoCompra: 400,
  imagem: '/imgs/logo.png',
  ehPadrao: id === 411,
  descricao:
    'Material para produção de peças. Manter identificado por teor e separado de outras ligas.\nConferir o peso antes de movimentar o estoque.',
  entradas: true,
  saidas: true,
  controlaEstoque: true,
  mostrarNoPdv: true,
  materiaPrima: true,
})
export const produtoPerfilQa: ProdutoBase = {
  id: 41,
  Uid: 'PB_DEMO41',
  nome: 'Ouro',
  status: 'ATIVO',
  categoria: 'Metal',
  categoriaId: 1,
  preco: 700,
  precoCompra: 400,
  estoque: 3.9,
  estoqueTotal: 3.9,
  minimo: 0.5,
  unidade: 'g',
  descricao: 'Produto base com estoque e preços separados por teor.',
  variantePadraoId: 411,
  totalVariantes: 3,
  variantes: [
    variant(411, '18K', 'OURO-18K-BHXN', 2.9),
    variant(412, '24K', 'OURO-24K-DEMO', 1),
    variant(413, '14K', 'OURO-14K-DEMO', 0),
  ],
}
const summary = (id: number) => {
  const empty = id === 413
  return {
    estoqueAtual: id === 411 ? 2.9 : id === 412 ? 1 : 0,
    valorEstoque: empty ? 0 : id === 411 ? 1006.44 : 400,
    totalEntradas: empty ? 0 : 19.9,
    totalSaidas: empty ? 0 : 27,
    totalReposicoes: empty ? 0 : 9,
    valorReposicoes: empty ? 0 : 6906.26,
    faturamentoTotal: empty ? 0 : 18300,
    lucroLiquidoTotal: empty ? 0 : 8929.7,
    markup: empty ? 0 : 95.3,
    vendas: empty ? 0 : 12,
    valorVendas: empty ? 0 : 14700,
  }
}
export function productFixture(url: string, params: Record<string, any> = {}) {
  const path = url.split('?')[0]
  if (path === '/produtos/41') return { data: produtoPerfilQa }
  if (/^\/produtos\/variantes\/41[123]$/.test(path))
    return {
      data: produtoPerfilQa.variantes!.find((row) => row.id === Number(path.split('/').at(-1))),
    }
  if (/^\/produtos\/variantes\/41[123]\/resumo$/.test(path))
    return { data: summary(Number(path.split('/').at(-2))) }
  if (path === '/produtos/41/analytics') {
    const ano = Number(params.ano || new Date().getFullYear())
    const result = summary(Number(params.varianteId || 411))
    return {
      ano,
      mes: params.mes ? Number(params.mes) : null,
      moduloOuriveAtivo: true,
      produto: {
        id: 41,
        nome: 'Ouro',
        variante: params.varianteId ? { id: Number(params.varianteId), nome: '18K' } : null,
      },
      anosDisponiveis: [ano, ano - 1],
      kpis: {
        ...result,
        faturamento: result.faturamentoTotal,
        lucroLiquido: result.lucroLiquidoTotal,
        ordensServico: 4,
        ordensOurive: 2,
        unidadesSaidas: result.totalSaidas,
        unidadesOutrasSaidas: 1,
        ticketMedio: 1525,
        custoMedioAplicado: 347,
        custoMedioReposicao: 350,
      },
      mensal: Array.from({ length: 12 }, (_, index) => ({
        mes: `${ano}-${String(index + 1).padStart(2, '0')}`,
        faturamento: index < 6 ? 0 : [1800, 2500, 3200, 4200, 3100, 3500][index - 6],
        lucroLiquido: index < 6 ? 0 : [800, 1100, 1500, 2200, 1629.7, 1700][index - 6],
        markup: index < 6 ? 0 : 95.3,
        vendas: index < 6 ? 0 : 2,
        ordensServico: 1,
        ordensOurive: 1,
        unidadesVendas: 2,
        unidadesOrdensServico: 0.4,
        unidadesOrdensOurive: 0.4,
        unidadesOutrasSaidas: 0.1,
        unidadesSaidas: 2.9,
      })),
    }
  }
  return null
}
