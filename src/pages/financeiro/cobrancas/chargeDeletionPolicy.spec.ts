import { expect, it } from 'vitest'
import type { CobrancaFinanceira } from '@/types/schemas'
import { canDeleteCharge, isCheckoutLinkCharge } from './chargeDeletionPolicy'

const link: CobrancaFinanceira = {
  id: 7,
  idCobranca: 'CCP_example',
  gateway: 'mercadopago',
  externalLink: 'https://example.invalid/checkout',
  valor: 200,
  status: 'PENDENTE',
}

it('libera links pendentes nos formatos legados e preserva cobranças pagas', () => {
  for (const idCobranca of [
    'CCP_example',
    'CCL_example',
    '123-8798a01b-ef19-4132-af4a-ef7e9ddf1de7',
  ]) {
    expect(canDeleteCharge({ ...link, idCobranca }, false)).toBe(true)
    expect(canDeleteCharge({ ...link, idCobranca, status: 'EFETIVADO' }, true)).toBe(false)
  }
})
it('não identifica PIX, boleto ou outro gateway somente pelo URL', () => {
  expect(canDeleteCharge({ ...link, idCobranca: '13556261357' }, false)).toBe(false)
  expect(isCheckoutLinkCharge({ ...link, pixCopiaCola: 'pix' })).toBe(false)
  expect(isCheckoutLinkCharge({ ...link, gateway: 'abacatepay' })).toBe(false)
  expect(isCheckoutLinkCharge({ ...link, externalLink: null })).toBe(true)
  expect(
    isCheckoutLinkCharge({
      ...link,
      externalLink: null,
      idCobranca: '123-8798a01b-ef19-4132-af4a-ef7e9ddf1de7',
    }),
  ).toBe(false)
})
it('libera registros CCP/CCL sem URL e continua protegendo os efetivados', () => {
  for (const idCobranca of ['CCP_example', 'CCL_example']) {
    expect(canDeleteCharge({ ...link, idCobranca, externalLink: null }, false)).toBe(true)
    expect(
      canDeleteCharge({ ...link, idCobranca, externalLink: null, status: 'EFETIVADO' }, true),
    ).toBe(false)
  }
})

it('mantém a regra anterior para canceladas, estornadas e root', () => {
  expect(canDeleteCharge({ ...link, status: 'CANCELADO' }, false)).toBe(true)
  expect(canDeleteCharge({ ...link, status: 'ESTORNADO' }, false)).toBe(true)
  expect(canDeleteCharge({ ...link, idCobranca: '12345' }, true)).toBe(true)
})
