import { afterEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import ClientePerfilSidebar from './ClientePerfilSidebar.vue'
import ClienteScoreGauge from './ClienteScoreGauge.vue'
import type { ClienteScore } from '@/types/clienteFinanceiro'

enableAutoUnmount(afterEach)
afterEach(() => vi.unstubAllGlobals())
const score: ClienteScore = {
  valor: 18,
  faixa: 'CRITICO',
  totalReceber: 1000,
  totalVencido: 1000,
  maiorAtrasoDias: 138,
  parcelasVencidas: 5,
  pagamentosAvaliados: 0,
  pagamentosEmAtraso: 0,
  mesesComAtraso: 5,
  pontualidade: null,
  atualizadoEm: '2026-12-21T12:00:00Z',
}
const slot = { template: '<div><slot /></div>' }
const tooltips = {
  Tooltip: slot,
  TooltipProvider: slot,
  TooltipTrigger: slot,
  TooltipContent: slot,
}

it('a lateral preserva contato, cadastro e os totais de compras para fornecedores', async () => {
  const wrapper = mount(ClientePerfilSidebar, {
    props: {
      cliente: {
        id: 28,
        nome: 'Fornecedor',
        tipo: 'FORNECEDOR',
        status: 'ATIVO',
        email: 'contato@example.com',
        telefone: '11999990000',
        whastapp: '11988880000',
        endereco: 'Rua Flores',
        numero: '12',
        cidade: 'São Paulo',
        estado: 'SP',
        createdAt: '2025-10-10T12:00:00Z',
        observacaos: 'Contato à tarde',
      },
      compras: { total: 12300.4, quantidade: 5 },
      ordens: { total: 200, quantidade: 1 },
      vendas: { lucroEstimado: '80.50' },
    },
  })
  expect(wrapper.text()).toContain('Dados do cliente')
  expect(wrapper.text()).toContain('11988880000')
  expect(wrapper.text()).toContain('Rua Flores · 12')
  expect(wrapper.text()).toContain('10/10/2025')
  expect(wrapper.text()).toContain('Compras')
  expect(wrapper.text()).toMatch(/12\.300,40/)
  expect(wrapper.text()).toContain('Contato à tarde')
  await wrapper.get('button[aria-label="Editar dados do cliente"]').trigger('click')
  expect(wrapper.emitted('editar')).toHaveLength(1)
})

it('cadastro sem contato mostra ausência de dados e movimentações zeradas', () => {
  const wrapper = mount(ClientePerfilSidebar)
  expect(wrapper.text().match(/Não informado/g)!.length).toBeGreaterThanOrEqual(5)
  expect(wrapper.text()).toContain('0 operações')
  expect(wrapper.text()).toContain('0 aprovadas ou faturadas')
})

it.each([0, 18, 100])('o velocímetro mostra %s no medidor acessível', (value) => {
  const wrapper = mount(ClienteScoreGauge, {
    props: { score: { ...score, valor: value } },
    global: { stubs: tooltips },
  })
  expect(wrapper.get('[role="meter"]').attributes('aria-valuenow')).toBe(String(value))
  expect(wrapper.get('button').attributes('aria-label')).toContain(`${value} de 100`)
  expect(wrapper.text()).toMatch(/1\.000,00/)
  expect(wrapper.find('[role="slider"]').exists()).toBe(false)
})

it('o velocímetro diferencia ausência de score da pontuação neutra de 50', () => {
  const unavailable = mount(ClienteScoreGauge, { global: { stubs: tooltips } })
  expect(unavailable.text()).toContain('Indisponível')
  expect(unavailable.find('[role="meter"]').exists()).toBe(false)
  const neutral = mount(ClienteScoreGauge, {
    props: { score: { ...score, valor: 50, faixa: 'SEM_HISTORICO' } },
    global: { stubs: tooltips },
  })
  expect(neutral.get('[role="meter"]').attributes('aria-valuenow')).toBe('50')
  expect(neutral.text()).toContain('Sem histórico')
})

it('o tooltip do velocímetro abre por toque e mantém os valores financeiros', async () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  const wrapper = mount(ClienteScoreGauge, { props: { score }, attachTo: document.body })
  await wrapper.get('button').trigger('pointerdown')
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(wrapper.get('button').attributes('data-state')).not.toBe('closed')
  expect(document.body.textContent).toContain('Score 18/100 · Crítico')
  expect(document.body.textContent).toMatch(/1\.000,00/)
})
