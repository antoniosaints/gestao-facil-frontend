import type { CobrancaFinanceira } from '@/types/schemas'

/** Espelha a política operacional do backend; URL sozinha não identifica checkout. */
export function isCheckoutLinkCharge(charge: CobrancaFinanceira) {
  return Boolean(
    charge.gateway === 'mercadopago' &&
      !charge.pixCopiaCola &&
      (/^CC[PL]_.+$/i.test(charge.idCobranca || '') ||
        (charge.externalLink &&
          /^\d+-[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(
            charge.idCobranca || '',
          ))),
  )
}

export function canDeleteCharge(charge: CobrancaFinanceira, isRoot: boolean) {
  if (['ESTORNADO', 'CANCELADO'].includes(charge.status)) return true
  if (charge.status === 'EFETIVADO') return false
  return isRoot || (charge.status === 'PENDENTE' && isCheckoutLinkCharge(charge))
}

export function chargeDeleteConfirmation(charge: CobrancaFinanceira) {
  return isCheckoutLinkCharge(charge)
    ? 'Excluir este link do sistema? Os valores das parcelas continuam em aberto. Esta exclusão não cancela o checkout já compartilhado no Mercado Pago.'
    : 'Tem certeza que deseja excluir esta cobrança?'
}
