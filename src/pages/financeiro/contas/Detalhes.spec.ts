import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useContasFinanceirasStore } from '@/stores/lancamentos/useContasFinanceiras'
import { useUiStore } from '@/stores/ui/uiStore'
import ContaFinanceiraResumo from './partials/ContaFinanceiraResumo.vue'
import ModalAjusteSaldoConta from './ModalAjusteSaldoConta.vue'
import Detalhes from './Detalhes.vue'

const getContaFinanceiraDetalhes = vi.hoisted(() => vi.fn())
vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: { getContaFinanceiraDetalhes },
}))

afterEach(() => {
  localStorage.removeItem('gestao_facil:support:active')
  getContaFinanceiraDetalhes.mockReset()
})

async function montar(id: string, podeEditar = false) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/financeiro/contas', name: 'financeiro-contas', component: { template: '<div />' } },
      { path: '/financeiro/contas/:id', name: 'financeiro-conta-detalhes', component: Detalhes },
    ],
  })
  await router.push('/financeiro/contas/' + id)
  const pinia = createPinia()
  useUiStore(pinia).permissoes.financeiro.editar = podeEditar
  const wrapper = mount(Detalhes, {
    global: {
      plugins: [pinia, router],
      stubs: {
        Calendarpicker: true,
        DataTable: true,
        ModalConta: true,
        ModalAjusteSaldoConta: true,
        ModalTransferenciaConta: true,
        BarChart: true,
        PieChart: true,
        ModalView: {
          props: ['open'],
          template: '<div v-if="open"><slot /><slot name="footer" /></div>',
        },
      },
    },
  })
  await flushPromises()
  return { wrapper, router, store: useContasFinanceirasStore(pinia) }
}

describe('Página da conta financeira', () => {
  it('organiza resumo e movimentações em abas, mantém a lateral e preserva os filtros após ajustes', async () => {
    const resumo = {
      saldoAtual: 1234,
      saldoPrevisto: 1500,
      saldoInicial: 100,
      entradasPrevistas: 1800,
      saidasPrevistas: 400,
      entradasRealizadas: 1500,
      saidasRealizadas: 366,
      pendenteReceber: 300,
      pendentePagar: 34,
      atrasadoReceber: 100,
      atrasadoPagar: 0,
      totalMovimentacoes: 6,
      pagos: 3,
      pendentes: 2,
      atrasados: 1,
    }
    getContaFinanceiraDetalhes.mockImplementation(async (id) => ({
      data: { conta: { id, nome: `Banco ${id}`, saldoInicial: 100 }, resumo },
    }))
    const { wrapper, router } = await montar('7', true)
    expect(
      wrapper.find('[role="tablist"][aria-label="Detalhes da conta financeira"]').exists(),
    ).toBe(true)
    expect(wrapper.findComponent(ContaFinanceiraResumo).exists()).toBe(true)
    expect(wrapper.text()).toContain('Dados da conta')
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Ver movimentações')!
      .trigger('click')
    await flushPromises()
    expect(wrapper.find('data-table-stub').exists()).toBe(true)
    expect(wrapper.text()).toContain('Dados da conta')
    const vm = wrapper.vm as any
    vm.filtroTipo = 'RECEITA'
    await flushPromises()
    expect(getContaFinanceiraDetalhes).toHaveBeenLastCalledWith(
      7,
      expect.objectContaining({ tipo: 'RECEITA' }),
    )
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Ajustar saldo')!
      .trigger('click')
    expect(wrapper.getComponent(ModalAjusteSaldoConta).props('open')).toBe(true)
    wrapper.getComponent(ModalAjusteSaldoConta).vm.$emit('completed')
    await flushPromises()
    expect(wrapper.find('data-table-stub').exists()).toBe(true)
    expect(getContaFinanceiraDetalhes).toHaveBeenLastCalledWith(
      7,
      expect.objectContaining({ tipo: 'RECEITA' }),
    )
    await router.push('/financeiro/contas/8')
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Banco 8')
    expect(wrapper.findComponent(ContaFinanceiraResumo).exists()).toBe(true)
    expect(wrapper.getComponent(ModalAjusteSaldoConta).props('open')).toBe(false)
    expect(getContaFinanceiraDetalhes).toHaveBeenLastCalledWith(
      8,
      expect.objectContaining({ tipo: 'TODOS' }),
    )
    wrapper.unmount()
  })
  it('abre pela URL e oferece a edição de cálculos ao suporte sem a permissão comum', async () => {
    localStorage.setItem('gestao_facil:support:active', '1')
    const conta = { id: 7, nome: 'Reserva', saldoInicial: 10, ignorarNosCalculos: true }
    getContaFinanceiraDetalhes.mockResolvedValue({ data: { conta, resumo: null } })
    const { wrapper, store } = await montar('7')

    expect(getContaFinanceiraDetalhes).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ tipo: 'TODOS', status: 'TODOS' }),
    )
    expect(wrapper.get('h1').text()).toBe('Reserva')
    expect(wrapper.text()).toContain('Fora dos cálculos gerais')
    expect(wrapper.get('a').attributes('href')).toBe('/financeiro/contas')
    expect(wrapper.text()).not.toContain('Editar conta')

    const alterar = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Alterar participação')
    expect(alterar).toBeDefined()
    await alterar!.trigger('click')
    expect(store.openModal).toBe(true)
    expect(store.somenteCalculos).toBe(true)
    expect(store.selectedConta).toMatchObject(conta)
    wrapper.unmount()
  })

  it('trata uma URL inválida sem consultar o backend', async () => {
    const { wrapper } = await montar('invalida')
    expect(wrapper.text()).toContain('Conta financeira inválida.')
    expect(getContaFinanceiraDetalhes).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('aplica filtros pelo modal, descarta o rascunho cancelado e limpa os critérios na listagem', async () => {
    getContaFinanceiraDetalhes.mockResolvedValue({
      data: { conta: { id: 7, nome: 'Conta operacional', saldoInicial: 0 }, resumo: null },
    })
    const { wrapper } = await montar('7', true)
    const vm = wrapper.vm as any
    const filtroButton = () => wrapper.get('button[aria-label="Filtrar conta financeira"]')
    await filtroButton().trigger('click')
    vm.rascunhoFiltros.tipo = 'DESPESA'
    await flushPromises()
    expect(getContaFinanceiraDetalhes).toHaveBeenCalledTimes(1)
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Cancelar')!
      .trigger('click')
    expect(vm.filtroTipo).toBe('TODOS')
    await filtroButton().trigger('click')
    expect(vm.rascunhoFiltros.tipo).toBe('TODOS')
    vm.rascunhoFiltros.tipo = 'RECEITA'
    vm.rascunhoFiltros.status = 'PENDENTE'
    await wrapper.get('form#filtros-conta-financeira').trigger('submit')
    await flushPromises()
    expect(vm.openFiltros).toBe(false)
    expect(getContaFinanceiraDetalhes).toHaveBeenLastCalledWith(
      7,
      expect.objectContaining({ tipo: 'RECEITA', status: 'PENDENTE' }),
    )
    expect(wrapper.get('[aria-label="2 filtros ativos"]').text()).toBe('2')
    expect(
      filtroButton().element.contains(wrapper.get('[aria-label="2 filtros ativos"]').element),
    ).toBe(true)
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Limpar filtros')!
      .trigger('click')
    await flushPromises()
    expect(getContaFinanceiraDetalhes).toHaveBeenLastCalledWith(
      7,
      expect.objectContaining({ tipo: 'TODOS', status: 'TODOS' }),
    )
    expect(wrapper.find('[aria-label="Filtros aplicados"]').exists()).toBe(false)
    expect(
      wrapper.get('[aria-label="Ações da conta"]').element.closest('.account-hero'),
    ).not.toBeNull()
    wrapper.unmount()
  })
})
