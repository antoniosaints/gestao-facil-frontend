import { mount, flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { useConfirmacaoLimiteCartao } from './useConfirmacaoLimiteCartao'
const error = (confirmacao: string) => ({
  response: { data: { error: { code: 'CARTAO_LIMITE_EXCEDIDO', details: { confirmacao } } } },
})
function setup() {
  let api!: ReturnType<typeof useConfirmacaoLimiteCartao>
  const wrapper = mount({
    setup() {
      api = useConfirmacaoLimiteCartao()
      return () => null
    },
  })
  return { api, wrapper }
}
describe('Confirmação do limite do cartão', () => {
  it('pede nova decisão se o backend informa mudança nos valores', async () => {
    const { api, wrapper } = setup()
    const op = vi
      .fn()
      .mockRejectedValueOnce(error('primeira'))
      .mockRejectedValueOnce(error('atualizada'))
      .mockResolvedValue('salvo')
    const result = api.executar(op)
    await flushPromises()
    api.responder(true)
    await flushPromises()
    expect(api.aviso.value?.confirmacao).toBe('atualizada')
    expect(op).toHaveBeenCalledTimes(2)
    api.responder(true)
    expect(await result).toEqual({ cancelado: false, resultado: 'salvo' })
    expect(op).toHaveBeenLastCalledWith('atualizada')
    wrapper.unmount()
  })
  it('fechar o formulário antes da resposta impede abrir um aviso atrasado', async () => {
    const { api, wrapper } = setup()
    let reject!: (e: unknown) => void
    const op = vi.fn(
      () =>
        new Promise((_resolve, no) => {
          reject = no
        }),
    )
    const result = api.executar(op)
    api.cancelar()
    reject(error('tardia'))
    expect(await result).toEqual({ cancelado: true })
    expect(api.aviso.value).toBeNull()
    expect(op).toHaveBeenCalledOnce()
    wrapper.unmount()
  })
})
