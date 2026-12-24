import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import OrigensCobranca from './OrigensCobranca.vue'
import type { CobrancaFinanceira } from '@/types/schemas'

const ui = vi.hoisted(() => ({
  usuarioLogged: { permissao: 'admin' },
  hasActiveModule: () => true,
}))
vi.mock('@/stores/ui/uiStore', () => ({ useUiStore: () => ui }))
async function setup(data: Partial<CobrancaFinanceira>) {
  const page = { template: '<div />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: page },
      { path: '/clientes/:id', name: 'clientes-detalhes', component: page },
      { path: '/financeiro/detalhes', name: 'lancamentos-financeiro-detalhes', component: page },
      { path: '/vendas/:id', name: 'vendas-detalhes', component: page },
      {
        path: '/financeiro/emprestimos',
        name: 'financeiro-emprestimos',
        component: page,
        meta: { permissao: 3 },
      },
      { path: '/reservas', name: 'reservas-lista', component: page },
      { path: '/arena/reservas', name: 'arena-reservas', component: page },
      { path: '/loja-virtual', name: 'loja-virtual', component: page },
      { path: '/restaurante/pedidos', name: 'restaurante-pedidos', component: page },
    ],
  })
  await router.push('/')
  return mount(OrigensCobranca, {
    props: {
      cobranca: {
        idCobranca: '123',
        gateway: 'mercadopago',
        valor: 10,
        status: 'PENDENTE',
        ...data,
      },
    },
    global: { plugins: [router] },
  })
}
describe('Atalhos da origem da cobrança', () => {
  it('mostra o cliente da cobrança avulsa e abre sua aba de cobranças', async () => {
    const w = await setup({ clienteId: 28, Cliente: { id: 28, nome: 'Mariana' }, origens: [] })
    expect(w.get('a').attributes('href')).toBe('/clientes/28?tab=cobrancas')
    expect(w.text()).toBe('Mariana')
    w.unmount()
  })
  it('usa o lançamento da parcela e mantém o atalho de venda nos dados legados', async () => {
    const w = await setup({
      lancamentoId: 500,
      LancamentoParcela: { lancamentoId: 20 } as any,
      vendaId: 30,
    })
    expect(w.findAll('a').map((a) => a.attributes('href'))).toEqual([
      '/financeiro/detalhes?id=20',
      '/vendas/30',
    ])
    w.unmount()
  })
  it('oferece os vários vínculos sem duplicar e deixa os adicionais expansíveis', async () => {
    const w = await setup({
      origens: [
        { tipo: 'lancamento', id: 20, label: 'Lançamento' },
        { tipo: 'lancamento', id: 20, label: 'Lançamento' },
        { tipo: 'venda', id: 30, label: 'Venda' },
        { tipo: 'emprestimo', id: 40, label: 'Empréstimo' },
        { tipo: 'pedidoLoja', id: 50, label: 'Pedido' },
      ],
    })
    expect(w.get('details summary').text()).toContain('Mais 1')
    expect(w.findAll('a').map((a) => a.attributes('href'))).toEqual([
      '/financeiro/detalhes?id=20',
      '/vendas/30',
      '/financeiro/emprestimos?emprestimo=40',
      '/loja-virtual?pedido=50',
    ])
    w.unmount()
  })
  it('usa o parâmetro específico para abrir reservas e pedidos', async () => {
    const w = await setup({
      origens: [
        { tipo: 'reserva', id: 1, label: 'Reserva' },
        { tipo: 'reservaArena', id: 2, label: 'Arena' },
        { tipo: 'pedidoRestaurante', id: 3, label: 'Restaurante' },
      ],
    })
    expect(w.findAll('a').map((a) => a.attributes('href'))).toEqual([
      '/reservas?reserva=1',
      '/arena/reservas?reserva=2',
      '/restaurante/pedidos?pedido=3',
    ])
    w.unmount()
  })
  it('não cria links sem vínculo nem para áreas sem permissão', async () => {
    const empty = await setup({ lancamentoId: 500 })
    expect(empty.text()).toBe('Sem vínculo')
    expect(empty.find('a').exists()).toBe(false)
    empty.unmount()
    ui.usuarioLogged.permissao = 'vendedor'
    const w = await setup({ origens: [{ tipo: 'emprestimo', id: 40, label: 'Empréstimo' }] })
    expect(w.find('a').exists()).toBe(false)
    expect(w.text()).toContain('Empréstimo')
    w.unmount()
    ui.usuarioLogged.permissao = 'admin'
  })
})
