import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { subscriptionPanel, ourivePanel, restaurantPanel, reservationPanel, fiscalPanel, adminPanel, deliveryHistory } from './__fixtures__/remainingPanels'
const mocks = vi.hoisted(() => ({ subscriptions: vi.fn(), ourive: vi.fn(), restaurant: vi.fn(), reservations: vi.fn(), fiscal: vi.fn(), admin: vi.fn(), arena: vi.fn() }))
vi.mock('@/router', () => ({ default: { push: vi.fn(), go: vi.fn() } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ info: vi.fn(), success: vi.fn(), error: vi.fn(), warning: vi.fn() }) }))
vi.mock('@/repositories/assinatura-repository', () => ({ AssinaturaRepository: { dashboard: mocks.subscriptions } }))
vi.mock('@/repositories/ourive-repository', () => ({ OuriveRepository: { painel: mocks.ourive } }))
vi.mock('@/repositories/restaurante-repository', () => ({ RestauranteRepository: { painel: mocks.restaurant, historicoEntregas: async () => deliveryHistory } }))
vi.mock('@/repositories/reservas-gerais-repository', () => ({ ReservationsRepository: { getDashboard: mocks.reservations } }))
vi.mock('@/repositories/notas-fiscais-repository', () => ({ NotasFiscaisRepository: { getDashboard: mocks.fiscal } }))
vi.mock('@/repositories/conta-repository', () => ({ ContaRepository: { getDashboardAdmin: mocks.admin } }))
vi.mock('@/repositories/reservas-repository', () => ({ ArenaReservasRepository: { get: mocks.arena } }))
vi.mock('@/repositories/quadras-repository', () => ({ ArenaQuadrasRepository: { get: async () => [] } }))
const modules = [
  ['Contratos', () => import('@/pages/assinaturas/Painel.vue'), mocks.subscriptions, subscriptionPanel],
  ['Ourive', () => import('@/pages/ourive/Dashboard.vue'), mocks.ourive, ourivePanel],
  ['Restaurante', () => import('@/pages/restaurante/Painel.vue'), mocks.restaurant, restaurantPanel],
  ['Reservas', () => import('@/pages/reservas/Painel.vue'), mocks.reservations, reservationPanel],
  ['Fiscal', () => import('@/pages/notas-fiscais/Painel.vue'), mocks.fiscal, fiscalPanel],
  ['Arena', () => import('@/pages/arena/reservas/PainelReservas.vue'), mocks.arena, [{ id: 1, valor: 1250, status: 'CONFIRMADA', startAt: '2026-12-11T10:00:00', endAt: '2026-12-11T11:00:00', quadraId: 1 }]],
  ['Administração', () => import('@/pages/admin/dashboard/DashboardAdmin.vue'), mocks.admin, adminPanel],
] as const
beforeEach(() => { setActivePinia(createPinia()); Object.values(mocks).forEach(mock => mock.mockReset()) })
for (const [name, load, fetch, data] of modules) describe(`Continuidade de ${name}`, () => {
  const mountPanel = async () => shallowMount((await load()).default, { global: { renderStubDefaultSlot: true, directives: { tooltip: {} }, stubs: { RefreshFeedback: false, ModalView: true, RouterLink: { template: '<a><slot /></a>' } } } })
  it('mantém o conjunto de indicadores e gráficos durante atualização e erro', async () => {
    let fail!: (error: Error) => void
    fetch.mockResolvedValueOnce(data).mockImplementationOnce(() => new Promise((_yes, no) => { fail = no })).mockResolvedValueOnce(data)
    const wrapper = await mountPanel()
    await flushPromises()
    expect(wrapper.text()).toContain('1.250,00')
    const region = wrapper.find('[aria-busy]').element
    const refresh = wrapper.find('[aria-label="Atualizar painel"]')
    expect(refresh.exists()).toBe(true)
    await refresh.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('1.250,00')
    expect(wrapper.find('[aria-busy]').element).toBe(region)
    fail(new Error('Offline'))
    await flushPromises()
    expect(wrapper.text()).toContain('1.250,00')
    expect(wrapper.text()).toContain('última consulta')
    await wrapper.findAllComponents({ name: 'Button' }).find(button => button.text() === 'Tentar novamente')!.trigger('click')
    await flushPromises()
    expect(wrapper.text()).not.toContain('última consulta')
    wrapper.unmount()
  }, 30000)
  it('distingue uma falha inicial de indicadores zerados', async () => {
    fetch.mockRejectedValue(new Error('Offline'))
    const wrapper = await mountPanel()
    await flushPromises()
    expect(wrapper.text()).toContain('Não foi possível carregar os dados')
    expect(wrapper.text()).not.toContain('R$ 0,00')
    expect(wrapper.text()).not.toContain('R$\u00a00,00')
    wrapper.unmount()
  }, 30000)
})
