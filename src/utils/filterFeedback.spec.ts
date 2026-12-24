import { describe, expect, it } from 'vitest'
import { clearFilterValues, countActiveFilters } from './filterFeedback'

describe('Indicador de filtros', () => {
  it('conta critérios, agrupa os intervalos e ignora opções neutras e preferências da tabela', () => {
    expect(
      countActiveFilters({
        update: 8,
        page: 3,
        pageSize: 20,
        sortBy: 'nome',
        order: 'desc',
        listingMode: 'cards',
        status: 'TODOS',
        tipo: 'TODAS',
        semFiltro: 'null',
        vazio: [],
        inicio: '2026-12-01',
        fim: '2026-12-31',
        inicioVencimento: '2026-12-10',
        fimVencimento: null,
        categorias: [2, 3],
        clienteId: 12,
        valorMin: 25,
      }),
    ).toBe(5)
  })

  it('limpa os critérios preservando o vínculo obrigatório, o contador de atualização e opções neutras', () => {
    const filters = {
      clienteId: 12,
      update: 4,
      inicio: '2026-12-01',
      fim: '2026-12-31',
      status: 'PAGO',
      origem: 'TODOS',
      categorias: [2, 3],
      valor: 25,
      somenteAtrasados: true,
    }
    expect(countActiveFilters(filters, ['clienteId'])).toBe(5)
    clearFilterValues(filters, ['clienteId'])
    expect(filters).toEqual({
      clienteId: 12,
      update: 4,
      inicio: '',
      fim: '',
      status: '',
      origem: 'TODOS',
      categorias: [],
      valor: null,
      somenteAtrasados: false,
    })
    expect(countActiveFilters(filters, ['clienteId'])).toBe(0)
  })

  it('preserva escopos definidos como getters e conta valores dentro de objetos opcionais', () => {
    const filters = {
      get assinaturaId() {
        return 7
      },
      vencimento: { inicio: '2026-12-01', fim: '' },
      status: 'PENDENTE',
    }
    expect(countActiveFilters(filters)).toBe(2)
    clearFilterValues(filters)
    expect(filters.assinaturaId).toBe(7)
    expect(filters.vencimento.inicio).toBe('')
    expect(countActiveFilters(filters)).toBe(0)
  })
})
