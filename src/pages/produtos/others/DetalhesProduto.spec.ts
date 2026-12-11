import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProdutoRepository, ProdutoVarianteRepository } from '@/repositories/produto-repository'

vi.mock('@/repositories/produto-repository', () => ({ ProdutoRepository: { get: vi.fn() }, ProdutoVarianteRepository: { resumo: vi.fn() }, ProdutoCategoriaRepository: {} }))
vi.mock('@/router', () => ({ default: { replace: vi.fn(), push: vi.fn() } }))
vi.mock('vue-router', async original => ({ ...await original<typeof import('vue-router')>(), useRoute: () => ({ query: { id: '1' } }) }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn(), success: vi.fn() }) }))
vi.mock('./ProdutoAnalytics.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../formulario/ModalProdutos.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../formulario/ModalVariante.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../formulario/ModalReposicao.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../formulario/ModalDescarte.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../formulario/ModalRelatorio.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./GerarEtiquetas.vue', () => ({ default: { template: '<div />' } }))

const product = { id: 1, nome: 'Camiseta', status: 'ATIVO', variantePadraoId: 10, variantes: [
  { id: 10, nome: 'Camiseta', nomeVariante: 'Padrão', status: 'ATIVO', estoque: 8, preco: 20 },
  { id: 11, nome: 'Camiseta', nomeVariante: 'Azul', status: 'ATIVO', estoque: 4, preco: 25 },
] }
let Details: typeof import('./DetalhesProduto.vue')['default']
beforeAll(async () => { setActivePinia(createPinia()); Details = (await import('./DetalhesProduto.vue')).default }, 20000)
beforeEach(() => {
  setActivePinia(createPinia())
  vi.mocked(ProdutoRepository.get).mockReset().mockResolvedValue({ data: product })
  vi.mocked(ProdutoVarianteRepository.resumo).mockReset()
})
const mountDetails = () => shallowMount(Details, { global: { renderStubDefaultSlot: true, directives: { tooltip: {} } } })

describe('Carregamento dos detalhes de Produtos', () => {
  it('consulta o resumo uma única vez na abertura e preserva os dados durante uma atualização', async () => {
    let finish: (value: any) => void = () => {}
    vi.mocked(ProdutoVarianteRepository.resumo).mockResolvedValueOnce({ estoqueAtual: 8, valorEstoque: 160 })
      .mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    const wrapper = mountDetails()
    await flushPromises()
    expect(ProdutoRepository.get).toHaveBeenCalledTimes(1)
    expect(ProdutoVarianteRepository.resumo).toHaveBeenCalledTimes(1)
    expect(wrapper.text().replace(/\s/g, ' ')).toContain('R$ 160,00')
    await wrapper.findAllComponents({ name: 'Button' }).find(button => button.text() === 'Atualizar')!.trigger('click')
    await flushPromises()
    expect(ProdutoVarianteRepository.resumo).toHaveBeenCalledTimes(2)
    expect(wrapper.text().replace(/\s/g, ' ')).toContain('R$ 160,00')
    finish({ estoqueAtual: 9, valorEstoque: 180 })
    await flushPromises()
    expect(wrapper.text().replace(/\s/g, ' ')).toContain('R$ 180,00')
    wrapper.unmount()
  })
  it('ignora o resumo da variante anterior quando a seleção muda e cancela ao desmontar', async () => {
    const pending: Array<(value: any) => void> = []
    vi.mocked(ProdutoVarianteRepository.resumo).mockImplementation(() => new Promise(resolve => { pending.push(resolve) }))
    const wrapper = mountDetails()
    await flushPromises()
    wrapper.findComponent({ name: 'Select' }).vm.$emit('update:modelValue', '11')
    await flushPromises()
    expect(ProdutoVarianteRepository.resumo).toHaveBeenCalledTimes(2)
    const previousSignal = vi.mocked(ProdutoVarianteRepository.resumo).mock.calls[0][1]!
    expect(previousSignal.aborted).toBe(true)
    pending[1]({ estoqueAtual: 4, valorEstoque: 100 })
    await flushPromises()
    pending[0]({ estoqueAtual: 99, valorEstoque: 999 })
    await flushPromises()
    expect(wrapper.text().replace(/\s/g, ' ')).toContain('R$ 100,00')
    expect(wrapper.text().replace(/\s/g, ' ')).not.toContain('R$ 999,00')
    const currentSignal = vi.mocked(ProdutoVarianteRepository.resumo).mock.calls[1][1]!
    wrapper.unmount()
    expect(currentSignal.aborted).toBe(true)
  })
})
