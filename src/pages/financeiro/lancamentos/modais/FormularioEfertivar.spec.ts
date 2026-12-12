import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import FormularioEfetivar from './FormularioEfertivar.vue'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { LancamentosRepository } from '@/repositories/lancamento-repository'

const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }))
vi.mock('vue-toastification', () => ({ useToast: () => toast }))
vi.mock('@/repositories/lancamento-repository', () => ({ LancamentosRepository: { pagarParcela: vi.fn() } }))
const wrappers: ReturnType<typeof mount>[] = []
beforeEach(() => { setActivePinia(createPinia()); vi.clearAllMocks() })
afterEach(() => wrappers.splice(0).forEach(w => w.unmount()))
async function render(cartao = true) {
  const store = useLancamentosStore()
  store.idMutation = 20
  store.valorParcelaEfetivar = 200
  store.contaFinanceiraParcelaEfetivar = 12
  store.cartaoParcelaEfetivar = cartao ? { referencia: '2026-12', paga: false } : null
  const slot = { template: '<div><slot /></div>' }
  const w = mount(FormularioEfetivar, { global: { stubs: {
    ModalView: { props: ['open', 'description'], template: '<section v-if="open"><p>{{description}}</p><slot /></section>' },
    Calendarpicker: { props: ['modelValue'], template: '<input data-date />' },
    Select2Ajax: true, Select: slot, SelectTrigger: slot, SelectContent: slot, SelectValue: true, SelectItem: slot,
  } } })
  wrappers.push(w)
  store.openModalEfetivar = true
  await flushPromises()
  return { w, store }
}
it('pagamento parcial do cartão mantém restante na fatura sem pedir outro vencimento', async () => {
  vi.mocked(LancamentosRepository.pagarParcela).mockResolvedValue({} as any)
  const { w, store } = await render()
  await w.get('input[inputmode="decimal"]').setValue('60,00')
  expect(w.text()).toContain('O restante continuará vinculado à mesma fatura')
  expect(w.text()).not.toContain('Lançar restante')
  expect(w.findAll('[data-date]')).toHaveLength(1)
  await w.get('form').trigger('submit')
  await flushPromises()
  expect(LancamentosRepository.pagarParcela).toHaveBeenCalledWith(20, expect.objectContaining({ valorRecebido: 60, contaPagamento: 12, criarSaldoPendente: true, novoVencimento: undefined }))
  expect(store.openModalEfetivar).toBe(false)
  expect(store.cartaoParcelaEfetivar).toBeNull()
})
it('falha de rede conserva formulário e bloqueia pedidos simultâneos', async () => {
  let reject!: (e: Error) => void
  vi.mocked(LancamentosRepository.pagarParcela).mockImplementationOnce(() => new Promise((_r, no) => { reject = no }))
  const { w, store } = await render()
  await w.get('form').trigger('submit')
  await w.get('form').trigger('submit')
  expect(LancamentosRepository.pagarParcela).toHaveBeenCalledOnce()
  expect(w.get('fieldset').attributes()).toHaveProperty('disabled')
  reject(new Error('sem rede'))
  await flushPromises()
  expect(toast.error).toHaveBeenCalledWith('Erro ao efetivar a parcela')
  expect(store.openModalEfetivar).toBe(true)
  expect(w.get('fieldset').attributes()).not.toHaveProperty('disabled')
})
it('parcela comum mantém opção de reagendar saldo pendente', async () => {
  const { w } = await render(false)
  await w.get('input[inputmode="decimal"]').setValue('60,00')
  const restante = w.findAll('button').find(b => b.text() === 'Lançar restante')!
  await restante.trigger('click')
  expect(w.text()).toContain('Vencimento do saldo pendente')
  expect(w.findAll('[data-date]')).toHaveLength(2)
})
