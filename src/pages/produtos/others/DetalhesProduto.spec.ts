import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { useProdutoStore } from '@/stores/produtos/useProduto'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { ProdutoRepository, ProdutoVarianteRepository } from '@/repositories/produto-repository'

vi.mock('@/repositories/produto-repository', () => ({
  ProdutoRepository: { get: vi.fn() },
  ProdutoVarianteRepository: { resumo: vi.fn() },
  ProdutoCategoriaRepository: {},
}))
vi.mock('@/router', () => ({ default: { replace: vi.fn(), push: vi.fn() } }))
vi.mock('vue-router', async (original) => ({
  ...(await original<typeof import('vue-router')>()),
  useRoute: () => ({ query: { id: '1' } }),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn(), success: vi.fn() }) }))
vi.mock('./ProdutoAnalytics.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../formulario/ModalProdutos.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../formulario/ModalVariante.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../formulario/ModalReposicao.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../formulario/ModalDescarte.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../formulario/ModalRelatorio.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./GerarEtiquetas.vue', () => ({ default: { template: '<div />' } }))

const product = {
  id: 1,
  nome: 'Camiseta',
  status: 'ATIVO',
  variantePadraoId: 10,
  variantes: [
    {
      id: 10,
      nome: 'Camiseta',
      nomeVariante: 'Padrão',
      codigo: 'SKU-PADRAO',
      unidade: 'g',
      minimo: 2,
      precoCompra: 10,
      descricao: 'Descrição completa da variante, com informações de uso e conservação.',
      ehPadrao: true,
      status: 'ATIVO',
      estoque: 8,
      preco: 20,
    },
    { id: 11, nome: 'Camiseta', nomeVariante: 'Azul', status: 'ATIVO', estoque: 4, preco: 25 },
  ],
}
let Details: (typeof import('./DetalhesProduto.vue'))['default']
beforeAll(async () => {
  setActivePinia(createPinia())
  Details = (await import('./DetalhesProduto.vue')).default
}, 20000)
beforeEach(() => {
  setActivePinia(createPinia())
  vi.mocked(ProdutoRepository.get).mockReset().mockResolvedValue({ data: product })
  vi.mocked(ProdutoVarianteRepository.resumo).mockReset()
})
const mountDetails = () =>
  shallowMount(Details, { global: { renderStubDefaultSlot: true, directives: { tooltip: {} } } })

describe('Carregamento dos detalhes de Produtos', () => {
  it('consulta o resumo uma única vez na abertura e preserva os dados durante uma atualização', async () => {
    let finish: (value: any) => void = () => {}
    vi.mocked(ProdutoVarianteRepository.resumo)
      .mockResolvedValueOnce({ estoqueAtual: 8, valorEstoque: 160 })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finish = resolve
          }),
      )
    const wrapper = mountDetails()
    await flushPromises()
    expect(ProdutoRepository.get).toHaveBeenCalledTimes(1)
    expect(ProdutoVarianteRepository.resumo).toHaveBeenCalledTimes(1)
    expect(wrapper.text().replace(/\s/g, ' ')).toContain('R$ 160,00')
    await wrapper
      .findAllComponents({ name: 'Button' })
      .find((button) => button.text() === 'Atualizar')!
      .trigger('click')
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
    vi.mocked(ProdutoVarianteRepository.resumo).mockImplementation(
      () =>
        new Promise((resolve) => {
          pending.push(resolve)
        }),
    )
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

it('mantém todos os campos do resumo, identificação e descrição na estrutura de perfil', async () => {
  vi.mocked(ProdutoVarianteRepository.resumo).mockResolvedValue({
    estoqueAtual: 8,
    valorEstoque: 160,
    totalEntradas: 18,
    totalSaidas: 10,
    totalReposicoes: 3,
    valorReposicoes: 180,
    faturamentoTotal: 300,
    lucroLiquidoTotal: 120,
    markup: 60,
    valorVendas: 250,
    vendas: 5,
  })
  const wrapper = mountDetails()
  await flushPromises()
  expect(wrapper.get('h1').text()).toBe('Camiseta • Padrão')
  expect(wrapper.find('[aria-label="Detalhes do produto"]').exists()).toBe(true)
  expect(wrapper.find('[aria-label="Dados do produto e da variante"]').exists()).toBe(true)
  const text = wrapper.text().replace(/\s+/g, ' ')
  for (const label of [
    'Valor em estoque',
    'Estoque atual',
    'Faturamento total',
    'Lucro líquido total',
    'Entradas concluídas',
    'Saídas concluídas',
    'Reposições concluídas',
    'Valor das reposições',
    'Valor das vendas',
    'Preço de venda',
    'Preço de compra',
    'Markup',
    'Código',
    'Unidade',
    'Estoque mínimo',
    'Regras da variante',
  ])
    expect(text).toContain(label)
  for (const value of [
    'R$ 160,00',
    'R$ 300,00',
    'R$ 120,00',
    'R$ 180,00',
    'R$ 250,00',
    '60%',
    '40%',
    'SKU-PADRAO',
    'Descrição completa da variante, com informações de uso e conservação.',
  ])
    expect(text).toContain(value)
  const actions = wrapper.get('[aria-label="Selecionar variante e ações"]')
  expect(actions.text()).toContain('Reposição')
  expect(actions.text()).toContain('Descarte')
  expect(actions.text()).toContain('Etiquetas')
  wrapper.unmount()
})

it('preserva o destino das ações ao mudar de variante e mantém todos os tipos de relatório', async () => {
  vi.mocked(ProdutoVarianteRepository.resumo).mockResolvedValue({
    estoqueAtual: 4,
    valorEstoque: 100,
  })
  const wrapper = mountDetails()
  await flushPromises()
  const store = useProdutoStore()
  const edit = vi.spyOn(store, 'openUpdateVariante').mockResolvedValue()
  const report = vi.spyOn(store, 'openReportModal')
  wrapper.findComponent({ name: 'Select' }).vm.$emit('update:modelValue', '11')
  await flushPromises()
  const button = (label: string) =>
    wrapper.findAllComponents(Button).find((item) => item.text().trim() === label)!
  await button('Reposição').trigger('click')
  expect(store.idMutation).toBe(11)
  expect(store.openModalReposicao).toBe(true)
  await button('Descarte').trigger('click')
  expect(store.idMutation).toBe(11)
  expect(store.openModalDescarte).toBe(true)
  await button('Etiquetas').trigger('click')
  expect(store.idMutation).toBe(11)
  expect(store.openModalEtiquetas).toBe(true)
  await wrapper
    .findAllComponents(Button)
    .find((item) => item.attributes('aria-label') === 'Editar variante selecionada')!
    .trigger('click')
  expect(edit).toHaveBeenCalledWith(11)
  for (const [label, type] of [
    ['Movimentações da variante', 'movimentacoes'],
    ['Vendas do item selecionado', 'vendas'],
    ['Lucro da variante', 'lucro'],
  ]) {
    wrapper
      .findAllComponents(DropdownMenuItem)
      .find((item) => item.text() === label)!
      .vm.$emit('select')
    expect(report).toHaveBeenLastCalledWith(
      expect.objectContaining({
        reportType: type,
        scope: 'variante',
        targetId: 11,
        targetLabel: 'Camiseta / Azul',
      }),
    )
  }
  expect(button('Excluir produto')).toBeDefined()
  await button('Nova variante').trigger('click')
  expect(store.varianteForm.produtoBaseId).toBe(1)
  expect(store.openModalVariante).toBe(true)
  wrapper.unmount()
  vi.restoreAllMocks()
})
