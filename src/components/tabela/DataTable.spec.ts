import { defineComponent, h, reactive, ref } from 'vue'
import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DataTable from './DataTable.vue'
import DataTableColumnHeader from './DataTableColumnHeader.vue'
import FiscalStatusBadge from '@/pages/notas-fiscais/FiscalStatusBadge.vue'
import { hasFiscalDocumentsInProgress } from '@/pages/notas-fiscais/fiscalPresentation'
import http from '@/utils/axios'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'
import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import FilterCount from '@/components/formulario/FilterCount.vue'
import { clearFilterValues } from '@/utils/filterFeedback'

vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('vue-router', () => ({ useRoute: () => ({ path: '/notas' }) }))
enableAutoUnmount(afterEach)

const response = (status: string) => ({
  data: { data: [{ id: 1, status }], page: 1, pageSize: 10, total: 1, totalPages: 1 },
})

describe('Ação opcional das linhas', () => {
  function renderActionTable(enabled = true) {
    const onClick = vi.fn()
    const buttonClick = vi.fn()
    const linkClick = vi.fn()
    vi.mocked(http.get).mockResolvedValue(response('PENDENTE') as any)
    const wrapper = mount(DataTable, { props: {
      api: '/emprestimos',
      rowAction: enabled ? { label: row => `Abrir registro ${row.id}`, onClick } : undefined,
      columns: [{ accessorKey: 'status', cell: () => h('div', [
        h('span', { class: 'row-text' }, 'Parcela'),
        h('a', { href: '#cliente', onClick: (event: Event) => { event.preventDefault(); linkClick() } }, 'Cliente'),
        h('button', { onClick: buttonClick }, 'Detalhes'),
      ]) }],
    } })
    return { wrapper, onClick, buttonClick, linkClick }
  }

  it('abre a linha por clique e teclado, preservando os links e botões internos', async () => {
    const { wrapper, onClick, buttonClick, linkClick } = renderActionTable()
    await flushPromises()
    const row = wrapper.get('tr[data-table-data-row]')
    expect(row.attributes('tabindex')).toBe('0')
    expect(row.attributes('aria-label')).toBe('Abrir registro 1')
    await wrapper.get('.row-text').trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
    await row.get('a').trigger('click')
    await row.get('button').trigger('click')
    await row.get('a').trigger('keydown', { key: 'Enter' })
    expect(linkClick).toHaveBeenCalledTimes(1)
    expect(buttonClick).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledTimes(1)
    await row.trigger('keydown', { key: 'Enter' })
    await row.trigger('keydown', { key: ' ' })
    expect(onClick).toHaveBeenCalledTimes(3)
    await row.trigger('click', { ctrlKey: true })
    expect(onClick).toHaveBeenCalledTimes(3)
  })

  it('mantém as demais tabelas sem ação ou foco adicional na linha', async () => {
    const { wrapper, onClick } = renderActionTable(false)
    await flushPromises()
    const row = wrapper.get('tr[data-table-data-row]')
    expect(row.attributes('tabindex')).toBeUndefined()
    await row.trigger('click')
    await row.trigger('keydown', { key: 'Enter' })
    expect(onClick).not.toHaveBeenCalled()
  })
})
function mountTable() {
  return mount(DataTable, {
    props: {
      api: '/notas',
      columns: [
        {
          accessorKey: 'status',
          cell: ({ row }) => h(FiscalStatusBadge, { status: row.original.status }),
        },
      ],
      autoRefresh: { intervalMs: 5000, when: hasFiscalDocumentsInProgress },
    },
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.mocked(http.get).mockReset()
  localStorage.clear()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Atualização automática da tabela fiscal', () => {
  it('acompanha a emissão sem cobrir os registros e para quando a nota é autorizada', async () => {
    let finish: (value: any) => void = () => {}
    vi.mocked(http.get)
      .mockResolvedValueOnce(response('PENDENTE') as any)
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finish = resolve
          }),
      )
      .mockResolvedValueOnce(response('AUTORIZADA') as any)
    const wrapper = mountTable()
    await flushPromises()
    expect(wrapper.text()).toContain('Registrada')
    await vi.advanceTimersByTimeAsync(5000)
    expect(http.get).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toContain('Registrada')
    expect(wrapper.text()).not.toContain('Carregando tabela')

    await vi.advanceTimersByTimeAsync(5000)
    expect(http.get).toHaveBeenCalledTimes(2)
    finish(response('EMITINDO'))
    await flushPromises()
    expect(wrapper.text()).toContain('Emitindo...')
    await vi.advanceTimersByTimeAsync(5000)
    expect(wrapper.text()).toContain('Autorizada')
    await vi.advanceTimersByTimeAsync(15000)
    expect(http.get).toHaveBeenCalledTimes(3)
  })

  it('suspende as consultas com a página oculta e cancela o timer ao sair da tela', async () => {
    vi.mocked(http.get).mockResolvedValue(response('EMITINDO') as any)
    const wrapper = mountTable()
    await flushPromises()
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    await vi.advanceTimersByTimeAsync(5000)
    expect(http.get).toHaveBeenCalledTimes(1)
    visibility.mockReturnValue('visible')
    await vi.advanceTimersByTimeAsync(5000)
    expect(http.get).toHaveBeenCalledTimes(2)
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(10000)
    expect(http.get).toHaveBeenCalledTimes(2)
  })

  it.each(['EMISSAO_INCERTA', 'REJEITADA', 'CANCELADA', 'PRONTA_PARA_EMISSAO'])(
    'não consulta automaticamente notas com estado %s',
    async (status) => {
      vi.mocked(http.get).mockResolvedValue(response(status) as any)
      mountTable()
      await flushPromises()
      await vi.advanceTimersByTimeAsync(15000)
      expect(http.get).toHaveBeenCalledTimes(1)
    },
  )
})

describe('Filtros personalizados, resumo e paginação central', () => {
  it('alinha a paginação à direita por padrão', async () => {
    vi.useRealTimers()
    vi.mocked(http.get).mockResolvedValue(response('PAGO') as any)
    const wrapper = mount(DataTable, {
      props: { api: '/default-pagination', columns: [{ accessorKey: 'status' }] },
    })
    await flushPromises()
    expect(wrapper.get('[aria-label="Paginação da tabela"]').classes()).toContain('justify-end')
    expect(wrapper.get('[aria-label="Paginação da tabela"]').classes()).toContain('ml-auto')
  })
  it('reutiliza slots de filtros e resumo e permite saltar para uma página numerada', async () => {
    vi.useRealTimers()
    vi.mocked(http.get).mockImplementation(async (_url, config) => {
      const page = Number(config?.params.page || 1)
      return {
        data: {
          data: Array.from({ length: page === 10 ? 5 : 10 }, (_, i) => ({
            id: (page - 1) * 10 + i + 1,
            nome: `Registro ${(page - 1) * 10 + i + 1}`,
          })),
          page,
          pageSize: 10,
          total: 95,
          totalPages: 10,
        },
      } as any
    })
    const filter = vi.fn()
    const wrapper = mount(DataTable, {
      props: {
        api: '/footer-qa',
        columns: [{ accessorKey: 'nome', header: 'Nome' }],
        paginationAlign: 'center',
      },
      slots: {
        filters: () => h('button', { onClick: filter }, 'Filtro do módulo'),
        'footer-summary': ({ rows, total }) =>
          h('span', { 'data-test': 'footer-summary' }, `${rows.length} linhas de ${total}`),
      },
    })
    await flushPromises()
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Filtro do módulo')!
      .trigger('click')
    expect(filter).toHaveBeenCalledOnce()
    expect(wrapper.get('[data-test="footer-summary"]').text()).toBe('10 linhas de 95')
    expect(wrapper.get('[aria-label="Ir para página 1"]').attributes('aria-current')).toBe('page')
    expect(wrapper.get('[aria-label="Paginação da tabela"]').classes()).toContain('justify-center')
    await wrapper.get('[aria-label="Ir para página 10"]').trigger('click')
    await flushPromises()
    expect(http.get).toHaveBeenLastCalledWith(
      '/footer-qa',
      expect.objectContaining({ params: expect.objectContaining({ page: 10 }) }),
    )
    expect(wrapper.get('[aria-label="Ir para página 10"]').attributes('aria-current')).toBe('page')
    expect(wrapper.get('[data-test="footer-summary"]').text()).toBe('5 linhas de 95')
    expect(wrapper.get('[aria-label="Próximo"]').attributes('disabled')).toBeDefined()
  })
})

describe('Busca e recuperação na tabela compartilhada', () => {
  it.each([20, 50])('mantém %i linhas no skeleton após carregar páginas maiores', async (size) => {
    localStorage.setItem('gestaofacil:datatable:skeleton-rows-qa', JSON.stringify({
      version: 1, pageIndex: 0, pageSize: size, search: '', sorting: [], columnVisibility: {}, filters: {},
    }))
    let finish: (value: any) => void = () => {}
    vi.mocked(http.get).mockResolvedValueOnce({ data: {
      data: Array.from({ length: size }, (_, id) => ({ id, nome: `Registro ${id}` })),
      page: 1, pageSize: size, total: size * 2, totalPages: 2,
    } }).mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    const wrapper = mount(DataTable, { props: {
      api: '/skeleton-rows', stateKey: 'skeleton-rows-qa', columns: [{ accessorKey: 'nome', header: 'Nome' }],
    } })
    await flushPromises()
    expect(wrapper.findAll('tbody tr[data-table-data-row]')).toHaveLength(size)
    await wrapper.get('[aria-label="Próximo"]').trigger('click')
    expect(wrapper.findAll('tbody tr[aria-hidden="true"]')).toHaveLength(size)
    finish({ data: { data: [], page: 2, pageSize: size, total: 0, totalPages: 0 } })
    await flushPromises()
    expect(wrapper.findAll('tbody tr[aria-hidden="true"]')).toHaveLength(0)
    localStorage.removeItem('gestaofacil:datatable:skeleton-rows-qa')
  })

  it('mostra o skeleton ao avançar e voltar de página até os novos registros chegarem', async () => {
    let finish: (value: any) => void = () => {}
    const pageResponse = (page: number) => ({
      data: {
        data: Array.from({ length: 10 }, (_, index) => ({ id: page * 10 + index, nome: `Registro da página ${page}` })),
        page,
        pageSize: 10,
        total: 20,
        totalPages: 2,
      },
    })
    vi.mocked(http.get).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    const wrapper = mount(DataTable, {
      props: { api: '/lancamentos', columns: [{ accessorKey: 'nome', header: 'Descrição' }] },
    })
    expect(wrapper.findAll('tbody tr[aria-hidden="true"]')).toHaveLength(10)
    finish(pageResponse(1))
    await flushPromises()
    expect(wrapper.text()).toContain('Registro da página 1')

    for (const [button, page, previous] of [
      ['Próximo', 2, 1],
      ['Anterior', 1, 2],
    ] as const) {
      await wrapper
        .findAll('button')
        .find((node) => node.text() === button)!
        .trigger('click')
      expect(wrapper.findAll('tbody tr[aria-hidden="true"]')).toHaveLength(10)
      expect(wrapper.text()).not.toContain(`Registro da página ${previous}`)
      expect(wrapper.get('[aria-busy]').attributes('aria-busy')).toBe('true')
      expect(
        wrapper
          .findAll('button')
          .find((node) => node.text() === 'Próximo')!
          .attributes('disabled'),
      ).toBeDefined()
      finish(pageResponse(page))
      await flushPromises()
      expect(wrapper.findAll('tbody tr[aria-hidden="true"]')).toHaveLength(0)
      expect(wrapper.text()).toContain(`Registro da página ${page}`)
      expect(wrapper.text()).not.toContain(`Registro da página ${previous}`)
    }
  })

  it('distingue busca sem resultado e permite limpar o termo', async () => {
    vi.mocked(http.get).mockResolvedValue({
      data: { data: [], page: 1, pageSize: 10, total: 0, totalPages: 1 },
    })
    const wrapper = mountTable()
    await flushPromises()
    const input = wrapper.get('input[type="search"]')
    expect(input.attributes('aria-label')).toBe('Buscar registros')
    await input.setValue('Inexistente')
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    expect(wrapper.text()).toContain('Nenhum resultado para esta busca')
    const clear = wrapper.findAll('button').find((button) => button.text() === 'Limpar filtros')!
    await clear.trigger('click')
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    expect(wrapper.text()).not.toContain('Nenhum resultado para esta busca')
    expect((input.element as HTMLInputElement).value).toBe('')
  })

  it('não apresenta erro de conexão como ausência de cadastros', async () => {
    vi.mocked(http.get)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response('AUTORIZADA') as any)
    const wrapper = mountTable()
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('Não foi possível carregar')
    expect(wrapper.text()).not.toContain('Nenhum registro encontrado')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Autorizada')
  })
})

describe('Ordenação pelo cabeçalho compartilhado', () => {
  beforeEach(() => {
    vi.useRealTimers()
    vi.mocked(http.get).mockResolvedValue({
      data: {
        data: [{ id: 1, nome: 'Ana', valor: 20 }],
        page: 1,
        pageSize: 10,
        total: 1,
        totalPages: 1,
      },
    })
  })
  function sortableTable() {
    return mount(DataTable, {
      attachTo: document.body,
      props: {
        api: '/ordenacao',
        columns: [
          {
            accessorKey: 'nome',
            header: ({ column }) => h(DataTableColumnHeader, { column, title: 'Nome' }),
          },
          {
            accessorKey: 'valor',
            header: ({ column }) => h(DataTableColumnHeader, { column, title: 'Valor' }),
          },
          {
            id: 'vencimento',
            header: ({ column }) => h(DataTableColumnHeader, { column, title: 'Vencimento' }),
          },
          { id: 'acoes', header: 'Ações', enableSorting: false },
        ],
      },
    })
  }
  async function choose(wrapper: ReturnType<typeof sortableTable>, title: string, value: string) {
    const trigger = wrapper.get(`button[aria-label^="${title}:"]`)
    await trigger.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    const item =
      document.querySelector(
        `[role="menuitemradio"][data-state][data-reka-collection-item][value="${value}"]`,
      ) ||
      Array.from(document.querySelectorAll('[role="menuitemradio"]')).find((el) =>
        el.textContent?.includes(
          value === 'asc' ? 'Crescente' : value === 'desc' ? 'Decrescente' : 'Remover',
        ),
      )
    expect(item).toBeTruthy()
    await new DOMWrapper(item!).trigger('click')
    await flushPromises()
  }
  it('destaca ASC e DESC com os mesmos registros, marca a opção ativa e permite remover', async () => {
    const wrapper = sortableTable()
    await flushPromises()
    expect(wrapper.get('button[aria-label^="Nome:"]').attributes('data-sort-direction')).toBe(
      'none',
    )
    await choose(wrapper, 'Nome', 'asc')
    const trigger = wrapper.get('button[aria-label^="Nome:"]')
    expect(trigger.classes()).toContain('text-blue-700')
    expect(trigger.attributes('data-sort-direction')).toBe('asc')
    expect(trigger.find('svg.lucide-arrow-up').exists()).toBe(true)
    expect(wrapper.find('th[aria-sort="ascending"]').exists()).toBe(true)
    expect(http.get).toHaveBeenLastCalledWith('/ordenacao', {
      signal: expect.any(AbortSignal),
      params: expect.objectContaining({ sortBy: 'nome', order: 'asc' }),
    })
    await trigger.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(
      document.querySelector('[role="menuitemradio"][aria-checked="true"]')?.textContent,
    ).toContain('Crescente')
    const desc = Array.from(document.querySelectorAll('[role="menuitemradio"]')).find((el) =>
      el.textContent?.includes('Decrescente'),
    )!
    await new DOMWrapper(desc).trigger('click')
    await flushPromises()
    expect(trigger.attributes('data-sort-direction')).toBe('desc')
    expect(trigger.find('svg.lucide-arrow-down').exists()).toBe(true)
    expect(wrapper.find('th[aria-sort="descending"]').exists()).toBe(true)
    expect(http.get).toHaveBeenLastCalledWith('/ordenacao', {
      signal: expect.any(AbortSignal),
      params: expect.objectContaining({ sortBy: 'nome', order: 'desc' }),
    })
    await choose(wrapper, 'Nome', 'none')
    expect(trigger.attributes('data-sort-direction')).toBe('none')
    expect(trigger.classes()).not.toContain('text-blue-700')
    expect(wrapper.find('th[aria-sort]').exists()).toBe(false)
    expect(http.get).toHaveBeenLastCalledWith('/ordenacao', {
      signal: expect.any(AbortSignal),
      params: expect.objectContaining({ sortBy: 'id', order: 'asc' }),
    })
  })
  it('troca a coluna ativa e restaura a ordenação salva ao reabrir a tabela', async () => {
    const wrapper = sortableTable()
    await flushPromises()
    await choose(wrapper, 'Nome', 'asc')
    await choose(wrapper, 'Valor', 'desc')
    expect(wrapper.get('button[aria-label^="Nome:"]').attributes('data-sort-direction')).toBe(
      'none',
    )
    expect(wrapper.get('button[aria-label^="Valor:"]').attributes('data-sort-direction')).toBe(
      'desc',
    )
    wrapper.unmount()
    const reopened = sortableTable()
    await flushPromises()
    expect(reopened.get('button[aria-label^="Valor:"]').attributes('data-sort-direction')).toBe(
      'desc',
    )
    expect(http.get).toHaveBeenLastCalledWith('/ordenacao', {
      signal: expect.any(AbortSignal),
      params: expect.objectContaining({ sortBy: 'valor', order: 'desc' }),
    })
    expect(reopened.find('button[aria-label^="Ações:"]').exists()).toBe(false)
  })
  it('mantém a ordenação pela API em colunas relacionais que têm apenas ID', async () => {
    const wrapper = sortableTable()
    await flushPromises()
    await choose(wrapper, 'Vencimento', 'asc')
    expect(wrapper.get('button[aria-label^="Vencimento:"]').attributes('data-sort-direction')).toBe(
      'asc',
    )
    expect(http.get).toHaveBeenLastCalledWith('/ordenacao', {
      signal: expect.any(AbortSignal),
      params: expect.objectContaining({ sortBy: 'vencimento', order: 'asc' }),
    })
  })
})

describe('Contador e limpeza de todos os filtros da listagem', () => {
  function paginatedResponse(_url: unknown, config: any) {
    const page = Number(config?.params.page || 1)
    return Promise.resolve({ data: { data: [{ id: page, nome: 'Registro' }], page, pageSize: 10, total: 30, totalPages: 3 } })
  }

  it('limpa busca e período na listagem, volta à primeira página e preserva o cliente vinculado ao reabrir', async () => {
    vi.mocked(http.get).mockImplementation(paginatedResponse as any)
    const filters = reactive({ clienteId: 23, status: 'PAGO', inicio: '2026-12-01', fim: '2026-12-31', update: 0 })
    const props = { api: '/cliente/lancamentos', columns: [{ accessorKey: 'nome' }], filters, fixedFilterKeys: ['clienteId'] }
    const wrapper = mount(DataTable, { props })
    await flushPromises()
    expect(wrapper.getComponent(ActiveFilterStatus).props('count')).toBe(2)
    await wrapper.get('input[type="search"]').setValue('Venda')
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    expect(wrapper.getComponent(ActiveFilterStatus).props('count')).toBe(3)
    await wrapper.get('[aria-label="Ir para página 3"]').trigger('click')
    await flushPromises()
    expect(http.get).toHaveBeenLastCalledWith(props.api, expect.objectContaining({ params: expect.objectContaining({ page: 3 }) }))
    await wrapper.get('button.filter-clear-button').trigger('click')
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    expect(http.get).toHaveBeenLastCalledWith(props.api, expect.objectContaining({ params: expect.objectContaining({ page: 1, search: '', clienteId: 23, status: '', inicio: '', fim: '' }) }))
    expect(wrapper.find('[aria-label="Filtros aplicados"]').exists()).toBe(false)
    wrapper.unmount()
    const reopened = mount(DataTable, { props: { ...props, filters: reactive({ clienteId: 23, status: '', inicio: '', fim: '', update: 0 }) } })
    await flushPromises()
    expect(reopened.find('[aria-label="Filtros aplicados"]').exists()).toBe(false)
    expect((reopened.get('input[type="search"]').element as HTMLInputElement).value).toBe('')
  })

  it('usa um único controle junto da busca e limpa os filtros da página pela tabela', async () => {
    vi.mocked(http.get).mockImplementation(paginatedResponse as any)
    const filters = reactive({ status: 'PENDENTE', update: 0 })
    const wrapper = mount(defineComponent({ setup() {
      const feedback = provideFilterFeedback({ filters: () => filters, clear: () => { clearFilterValues(filters) } })
      return () => h('div', [
        h('button', { class: 'relative' }, ['Filtros', h(FilterCount, { count: feedback.count.value })]),
        h(ActiveFilterStatus, { count: feedback.count.value, onClear: feedback.clear }),
        h(DataTable, { api: '/vendas', columns: [{ accessorKey: 'nome' }], filters }),
      ])
    } }))
    await flushPromises()
    expect(wrapper.findAll('[aria-label="Filtros aplicados"]')).toHaveLength(1)
    expect(wrapper.find('[aria-label="Busca e limpeza de filtros"] button.filter-clear-button').exists()).toBe(true)
    await wrapper.get('input[type="search"]').setValue('Cliente')
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    expect(wrapper.get('button [role="status"]').text()).toBe('2')
    expect(wrapper.get('[aria-label="Filtros aplicados"]').text()).toBe('Limpar filtros')
    await wrapper.get('button.filter-clear-button').trigger('click')
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    expect(wrapper.find('[aria-label="Filtros aplicados"]').exists()).toBe(false)
    expect((wrapper.get('input[type="search"]').element as HTMLInputElement).value).toBe('')
    expect(http.get).toHaveBeenLastCalledWith('/vendas', expect.objectContaining({ params: expect.objectContaining({ status: '', search: '', page: 1 }) }))
  })
})

it('devolve a limpeza à página ao desmontar a tabela e preserva critérios de tabelas independentes', async () => {
  vi.mocked(http.get).mockResolvedValue(response('PAGO') as any)
  const visible = ref(true)
  const filters = reactive({ status: 'PENDENTE', update: 0 })
  const otherFilters = reactive({ tipo: 'RECEITA', update: 0 })
  const wrapper = mount(defineComponent({ setup() {
    const feedback = provideFilterFeedback({ filters: () => filters, clear: () => clearFilterValues(filters) })
    return () => h('div', [
      h('header', [h(ActiveFilterStatus, { count: feedback.count.value, onClear: feedback.clear })]),
      visible.value ? h(DataTable, { api: '/vendas', columns: [{ accessorKey: 'nome' }], filters }) : null,
      h(DataTable, { api: '/outra-tabela', columns: [{ accessorKey: 'nome' }], filters: otherFilters }),
    ])
  } }))
  await flushPromises()
  expect(wrapper.find('header button.filter-clear-button').exists()).toBe(false)
  expect(wrapper.findAll('button.filter-clear-button')).toHaveLength(2)
  visible.value = false
  await flushPromises()
  expect(wrapper.find('header button.filter-clear-button').exists()).toBe(true)
  expect(wrapper.findAll('button.filter-clear-button')).toHaveLength(2)
  await wrapper.get('header button.filter-clear-button').trigger('click')
  expect(filters.status).toBe('')
  expect(otherFilters.tipo).toBe('RECEITA')
})

it('mantém busca e controles de coluna na tabela compacta sem exibir paginação vazia', async () => {
  vi.mocked(http.get).mockResolvedValue({
    data: { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 },
  } as any)
  const wrapper = mount(DataTable, {
    props: {
      api: '/parcelas',
      compact: true,
      columns: [{ accessorKey: 'descricao', header: 'Descrição' }],
      emptyTitle: 'Nenhuma parcela em aberto',
    },
  })
  await flushPromises()
  expect(wrapper.text()).toContain('Nenhuma parcela em aberto')
  expect(wrapper.find('input[type="search"]').exists()).toBe(true)
  expect(wrapper.get('[aria-label="Registros por página"]').classes()).toContain('w-20')
  const menu = wrapper.findAll('button').find((button) => button.text() === 'Colunas')
  expect(menu?.classes()).toContain('shrink-0')
  expect(wrapper.find('[aria-label="Paginação da tabela"]').exists()).toBe(false)
  await wrapper.setProps({ compact: false })
  expect(wrapper.find('[aria-label="Paginação da tabela"]').exists()).toBe(true)
})
