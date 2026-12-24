import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { computed, ref } from 'vue'
import ModalDetalhesCategoria from './ModalDetalhesCategoria.vue'
import ArvoreCategorias from './ArvoreCategorias.vue'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { Checkbox } from '@/components/ui/checkbox'
import type { CategoriaArvoreNode } from '@/types/schemas'

vi.mock('@/repositories/lancamento-repository', () => ({ LancamentosRepository: { detalhesCategoria: vi.fn() } }))
vi.mock('@/components/graficos/BarChart.vue', () => ({ default: { props: ['data', 'options'], template: '<div data-testid="grafico">{{ data.datasets.length }} séries</div>' } }))
vi.mock('@/composables/useChartTheme', () => ({ useChartTheme: () => ({ barOptions: computed(() => ({ plugins: {} })), tickColor: ref('#aaa') }) }))
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-24T12:00:00Z'))
  vi.mocked(LancamentosRepository.detalhesCategoria).mockResolvedValue(response())
})
afterEach(() => vi.useRealTimers())
const node: CategoriaArvoreNode = { id: 7, Uid: 'CAT_7', nome: 'Custos', parentId: null, nivel: 0, caminho: 'Custos', totalLancamentos: 3, totalDescendentes: 1, filhos: [] }
function response(id = 7) {
  const totals = { entradas: 100, saidas: 30, resultado: 70, receber: 20, pagar: 10, atrasadoReceber: 5, atrasadoPagar: 0, resultadoPrevisto: 80 }
  return { categoria: { id, Uid: `CAT_${id}`, nome: 'Custos', parentId: null, caminho: 'Custos', totalSubcategorias: 1 }, ano: 2026, incluirSubcategorias: true,
    resumo: { ...totals, totalLancamentos: 3, totalParcelas: 4 },
    meses: Array.from({ length: 12 }, (_, i) => ({ ...totals, mes: `2026-${String(i + 1).padStart(2, '0')}` })),
    geral: { ...totals, entradas: 200, saidas: 100, participacaoEntradas: 50, participacaoSaidas: 30 } }
}
async function setup() {
  const w = mount(ModalDetalhesCategoria, { props: { open: true, categoria: node },
    global: { stubs: { ModalView: { template: '<div><slot /><slot name="footer" /></div>' } } } })
  await flushPromises()
  return w
}
describe('Detalhes das categorias financeiras', () => {
  it('cada linha oferece o botão de detalhes sem editar ou mover a categoria', async () => {
    const w = mount(ArvoreCategorias, { props: { arvore: [node] } })
    await w.get('[aria-label="Ver detalhes de Custos"]').trigger('click')
    expect(w.emitted('detalhes')?.[0][0]).toMatchObject({ id: 7, nome: 'Custos' })
    expect(w.emitted('editar')).toBeUndefined()
    expect(w.emitted('mover')).toBeUndefined()
  })
  it('carrega o ano e as subcategorias, com gráfico, meses e comparativo geral', async () => {
    const w = await setup()
    expect(LancamentosRepository.detalhesCategoria).toHaveBeenCalledWith(7, 2026, true, expect.any(AbortSignal))
    expect(w.get('[data-testid="grafico"]').text()).toBe('2 séries')
    expect(w.findAll('tbody tr')).toHaveLength(12)
    expect(w.text()).toContain('Participação no financeiro geral')
    expect(w.text()).toContain('50%')
  })
  it('aplica outro ano e permite resumir só a categoria escolhida', async () => {
    const w = await setup()
    await w.get('#ano-categoria').setValue('2025')
    w.findComponent(Checkbox).vm.$emit('update:modelValue', false)
    await w.get('form').trigger('submit')
    await flushPromises()
    expect(LancamentosRepository.detalhesCategoria).toHaveBeenLastCalledWith(7, 2025, false, expect.any(AbortSignal))
  })
  it('rejeita ano inválido antes de chamar a API', async () => {
    const w = await setup()
    await w.get('#ano-categoria').setValue('1999')
    await w.get('form').trigger('submit')
    expect(w.get('[role="alert"]').text()).toContain('2000 e 2100')
    expect(LancamentosRepository.detalhesCategoria).toHaveBeenCalledTimes(1)
  })
  it('exibe erro e permite tentar novamente', async () => {
    vi.mocked(LancamentosRepository.detalhesCategoria).mockRejectedValueOnce(new Error('Indisponível'))
    const w = await setup()
    expect(w.get('[role="alert"]').text()).toContain('Não foi possível carregar')
    await w.findAll('button').find(b => b.text() === 'Tentar novamente')!.trigger('click')
    await flushPromises()
    expect(w.findAll('tbody tr')).toHaveLength(12)
  })
})
