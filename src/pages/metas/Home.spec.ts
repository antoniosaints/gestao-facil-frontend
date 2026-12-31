import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import Home from './Home.vue'
import type { MetaResumo } from '@/repositories/metas-repository'
import { useMetaValueVisibility } from '@/composables/useMetaValueVisibility'
import { useMonetaryVisibility } from '@/utils/monetaryVisibility'

vi.mock('@/repositories/metas-repository', () => ({
  MetasRepository: { listar: vi.fn(async () => ({ data: metas })) },
}))
vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: { listarCategorias: vi.fn(async () => ({ data: [] })) },
}))
vi.mock('@/stores/ui/uiStore', () => ({ useUiStore: () => ({ permissoes: { admin: false } }) }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn(), info: vi.fn() }) }))

const base: MetaResumo = {
  id: 101, nome: 'Receitas', tipo: 'FINANCEIRO', metrica: 'VALOR', periodicidade: 'MENSAL',
  financeiroTipo: 'RECEITA', categoriasFinanceiras: [], ativo: true,
  valorAtual: 2500, valorAlvo: 4000, restante: 1500, percentual: 62.5, atingida: false,
  periodoAtual: { label: 'dez. de 2026', inicio: '2026-12-01', fim: '2026-12-31' }, historico: [],
}
const metas: MetaResumo[] = [
  base,
  { ...base, id: 102, nome: 'Vendas', tipo: 'VENDAS', valorAtual: 4500, restante: 0, percentual: 112.5, atingida: true },
  { ...base, id: 103, nome: 'Quantidade de serviços', tipo: 'SERVICOS', metrica: 'QUANTIDADE', valorAtual: 8, valorAlvo: 10, restante: 2, percentual: 80 },
]

enableAutoUnmount(afterEach)
function resetVisibility() {
  useMonetaryVisibility().setHidden(false)
  const { areValuesHidden, toggleValues } = useMetaValueVisibility()
  for (const meta of metas) if (areValuesHidden(meta.id)) toggleValues(meta.id)
}
beforeEach(resetVisibility)
afterEach(resetVisibility)

async function render() {
  const wrapper = mount(Home, { global: { stubs: {
    ModalView: true, BarChart: true, Calendarpicker: true, MobileBottomBar: true,
  } } })
  await flushPromises()
  return wrapper
}

it('oculta atual, alvo e restante por meta e restaura os valores sem ocultar percentuais ou quantidades', async () => {
  const wrapper = await render()
  const card = wrapper.get('[data-meta-id="101"]')
  const other = wrapper.get('[data-meta-id="102"]')
  const quantity = wrapper.get('[data-meta-id="103"]')
  expect(card.text()).toContain('2.500,00')
  expect(card.text()).toContain('4.000,00')
  expect(card.text()).toContain('1.500,00')

  await card.get('button[aria-label="Ocultar valores monetários de Receitas"]').trigger('click')
  expect(card.text().match(/R\$ ••••/g)).toHaveLength(3)
  for (const value of ['2.500,00', '4.000,00', '1.500,00']) expect(card.html()).not.toContain(value)
  expect(card.text()).toContain('62.5% concluído')
  expect(other.text()).toContain('4.500,00')
  expect(other.text()).toContain('Meta batida')
  expect(quantity.text()).toContain('80% concluído • falta 2')
  expect(quantity.find('button[aria-label*="valores monetários"]').exists()).toBe(false)

  await card.get('button[aria-label="Mostrar valores monetários de Receitas"]').trigger('click')
  for (const value of ['2.500,00', '4.000,00', '1.500,00']) expect(card.text()).toContain(value)
})

it('mantém a escolha durante a sessão ao sair e voltar à página', async () => {
  const wrapper = await render()
  await wrapper.get('[data-meta-id="102"] button[aria-label^="Ocultar valores"]').trigger('click')
  wrapper.unmount()

  const next = await render()
  const card = next.get('[data-meta-id="102"]')
  expect(card.text()).not.toContain('4.500,00')
  expect(card.text()).toContain('112.5%')
  expect(card.text()).toContain('Meta batida')
  expect(card.get('button[aria-label^="Mostrar valores"]').attributes('aria-pressed')).toBe('true')
})

it('o olho do topo oculta todas as metas monetárias e mostra todas novamente, inclusive após ocultação individual', async () => {
  const wrapper = await render()
  await wrapper.get('[data-meta-id="101"] button[aria-label^="Ocultar valores"]').trigger('click')
  await wrapper.get('button[aria-label="Ocultar valores monetários de todas as metas"]').trigger('click')
  for (const id of [101, 102]) {
    const card = wrapper.get(`[data-meta-id="${id}"]`)
    expect(card.text().match(/R\$ ••••/g)).toHaveLength(3)
  }
  expect(wrapper.get('[data-meta-id="101"]').text()).toContain('62.5%')
  expect(wrapper.get('[data-meta-id="102"]').text()).toContain('Meta batida')
  expect(wrapper.get('[data-meta-id="103"]').text()).toContain('80% concluído • falta 2')

  await wrapper.get('button[aria-label="Mostrar valores monetários de todas as metas"]').trigger('click')
  expect(wrapper.get('[data-meta-id="101"]').text()).toContain('2.500,00')
  expect(wrapper.get('[data-meta-id="102"]').text()).toContain('4.500,00')
})
