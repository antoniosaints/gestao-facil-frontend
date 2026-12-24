import { describe, expect, it } from 'vitest'
import { buildListingOverviewCards } from './listingOverview'
import { countActiveFilters } from '@/utils/filterFeedback'
const data = {
  total: 1200,
  groups: [
    { key: 'PENDENTE', count: 240, value: '400' },
    { key: 'ORCAMENTO', count: 40 },
    { key: 'ATRASADO', count: 10 },
    { key: 'RECEITA', count: 800, value: '10000' },
    { key: 'DESPESA', count: 400, value: '5000' },
  ],
  values: { faturamento: '1234.56', ticketMedio: '100', medio: '25', minimo: '0', maximo: '100' },
}
describe('Cards das listagens', () => {
  it('mantém minigráficos com todas as vendas faturadas e com a base vazia', () => {
    const cards = buildListingOverviewCards('vendas', {
      total: 4,
      groups: [{ key: 'FATURADO', count: 4 }],
    })
    const withCharts = cards.filter((card) => card.chart)
    expect(withCharts).toHaveLength(4)
    expect(withCharts.every((card) => card.chart?.values.length === 6)).toBe(true)
    expect(cards[0].chart?.values).toEqual([0, 4, 0, 0, 0, 0])
    expect(cards.find((card) => card.label === 'Pendentes')?.chart?.highlight).toBe(4)
    const empty = buildListingOverviewCards('vendas', { total: 0, groups: [] })
    expect(empty[0].chart?.values).toEqual([0, 0, 0, 0, 0, 0])
    for (const domain of ['ordens', 'servicos', 'clientes', 'lancamentos'] as const) {
      const emptyCards = buildListingOverviewCards(domain, { total: 0, groups: [] })
      expect(emptyCards[0].chart?.values.length).toBeGreaterThan(1)
    }
  })
  it('separa clientes de fornecedores e permite combinar tipo e situação', () => {
    const cards = buildListingOverviewCards('clientes', {
      total: 20,
      groups: [
        { key: 'CLIENTE', count: 15 },
        { key: 'FORNECEDOR', count: 5 },
        { key: 'ATIVO', count: 17 },
        { key: 'INATIVO', count: 2 },
        { key: 'BLOQUEADO', count: 1 },
      ],
    })
    expect(cards).toHaveLength(6)
    expect(cards.map((card) => card.value)).toEqual(['20', '15', '5', '17', '2', '1'])
    expect(cards[2].filter).toEqual({ key: 'tipo', value: 'FORNECEDOR', neutral: '' })
    expect(cards[5].filter).toEqual({ key: 'status', value: 'BLOQUEADO', neutral: '' })
    expect(cards[2].chart?.values).toEqual([15, 5])
    expect(cards[5].chart?.values).toEqual([17, 2, 1])
    expect(buildListingOverviewCards('clientes', null).every((card) => card.value === '—')).toBe(
      true,
    )
  })
  it('exibe os totais globais e cria filtros de status específicos por módulo', () => {
    const sales = buildListingOverviewCards('vendas', data)
    expect(sales[0].value).toBe('1.200')
    expect(sales.find((card) => card.label === 'Pendentes')?.value).toBe('240')
    expect(sales.find((card) => card.label === 'Orçamentos')?.filter).toEqual({
      key: 'status',
      value: 'ORCAMENTO',
      neutral: '',
    })
    const orders = buildListingOverviewCards('ordens', data)
    expect(orders.find((card) => card.label === 'Abertas')?.filter?.value).toBe('ABERTA')
    expect(orders.find((card) => card.label === 'Abertas')?.value).toBe('0')
  })
  it('usa o tipo dos lançamentos e mantém os filtros financeiros neutros como TODOS', () => {
    const cards = buildListingOverviewCards('lancamentos', data)
    expect(cards[0].filter).toEqual({ key: 'tipo', value: 'RECEITA', neutral: 'TODOS' })
    expect(cards.find((card) => card.label === 'Atrasados')?.filter).toEqual({
      key: 'status',
      value: 'ATRASADO',
      neutral: 'TODOS',
    })
    expect(cards.find((card) => card.label === 'Pendentes')?.chart?.description).toContain(
      'sobrepor',
    )
  })
  it('não transforma dados indisponíveis em zero nem gera séries artificiais', () => {
    const cards = buildListingOverviewCards('servicos', null)
    expect(cards.every((card) => card.value === '—')).toBe(true)
    expect(cards.every((card) => !card.chart)).toBe(true)
    const zeroPrice = buildListingOverviewCards('servicos', data).find(
      (card) => card.label === 'Menor preço',
    )
    expect(zeroPrice?.value.replace(/\s/g, '')).toBe('R$0,00')
  })
  it('remove indicadores financeiros das vendas sem retirar os contadores e conta inativos como filtro ativo', () => {
    const cards = buildListingOverviewCards('vendas', data, false)
    expect(cards.some((card) => card.label === 'Faturamento')).toBe(false)
    expect(cards.some((card) => card.label === 'Pendentes')).toBe(true)
    const inactive = buildListingOverviewCards('servicos', data).find(
      (card) => card.label === 'Inativos',
    )!
    expect(countActiveFilters({ status: inactive.filter?.value })).toBe(1)
  })
})
