import { expect, it } from 'vitest'
import { getModalidadeLancamento } from './modalidade'

it('identifica à vista e parcelado pelo modo cadastrado, sem depender do recorte das parcelas', () => {
  expect(getModalidadeLancamento({ recorrente: false, recorrencia: null })).toBe('AVISTA')
  expect(getModalidadeLancamento({ recorrente: true, recorrencia: null })).toBe('PARCELADO')
})

it.each([true, false])('preserva a modalidade recorrente com geração ativa=%s', (ativo) => {
  expect(getModalidadeLancamento({ recorrente: true, recorrencia: { id: 10, ativo } as any })).toBe(
    'RECORRENTE',
  )
})
