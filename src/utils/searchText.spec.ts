import { describe, it, expect } from 'vitest'
import { normalizeSearchText, includesSearchText } from './searchText'
describe('Busca sem acentos', () => {
  it.each([
    ['Feijão carioca', 'feijao'],
    ['Feijao', 'FEIJÃO'],
    ['Açúcar cristal', 'acucar'],
    ['Acucar', 'AÇÚCAR'],
    ['João da Conceição', 'joao'],
    ['Joao da Conceicao', 'conceição'],
    ['Manutenção elétrica', 'manutencao'],
    ['Manutencao eletrica', 'manutenção'],
    ['FEIJA\u0303O', 'feijão'],
  ])('%s corresponde a %s', (label, search) => {
    expect(includesSearchText(label, search)).toBe(true)
  })
  it('preserva o nome e a pontuação, aceita busca vazia e rejeita outra palavra', () => {
    const label = 'Feijão ABC-123'
    expect(normalizeSearchText(label)).toBe('feijao abc-123')
    expect(label).toBe('Feijão ABC-123')
    expect(includesSearchText(label, 'ABC123')).toBe(false)
    expect(includesSearchText(label, 'arroz')).toBe(false)
    expect(includesSearchText(label, '')).toBe(true)
  })
})
