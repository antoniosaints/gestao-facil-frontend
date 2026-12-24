import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useCobrancasFinanceirasStore } from './useCobrancas'
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ info: vi.fn() }) }))
beforeEach(() => setActivePinia(createPinia()))

describe('Cliente da cobrança criada pelo perfil', () => {
  it('preenche o cliente e o mantém ao gerar outra cobrança, sem vazar para o cadastro avulso', () => {
    const store = useCobrancasFinanceirasStore()
    store.openSave(undefined, 28)
    expect(store.form.clienteId).toBe(28)
    expect(store.clienteContextoId).toBe(28)
    store.form.linkExists = true
    store.form.valor = '125,00'
    store.reset()
    expect(store.form).toMatchObject({ clienteId: 28, valor: '', linkExists: false })
    store.openSave(undefined, 29)
    expect(store.form.clienteId).toBe(29)
    store.openSave()
    expect(store.form.clienteId).toBeNull()
    expect(store.clienteContextoId).toBeNull()
  })
})
