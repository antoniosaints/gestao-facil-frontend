import { effectScope, nextTick, reactive } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/utils/axios', () => ({
  default: { get: vi.fn() },
}))

import http from '@/utils/axios'
import { useServerTable } from './useServerTable'

async function flushRequests() {
  await Promise.resolve()
  await Promise.resolve()
  await nextTick()
}

describe('useServerTable', () => {
  it('cancela a consulta e o debounce ao desmontar e não aceita resposta tardia', async () => {
    vi.useFakeTimers()
    let finish: (value: any) => void = () => {}
    vi.mocked(http.get).mockImplementation(() => new Promise(resolve => { finish = resolve }))
    const scope = effectScope()
    const state = scope.run(() => useServerTable('/produtos', []))!
    const signal = vi.mocked(http.get).mock.calls[0][1]!.signal as AbortSignal
    state.setSearch('camiseta')
    scope.stop()
    expect(signal.aborted).toBe(true)
    await vi.advanceTimersByTimeAsync(500)
    expect(http.get).toHaveBeenCalledTimes(1)
    finish({ data: { data: [{ id: 1 }], total: 1, totalPages: 1 } })
    await flushRequests()
    expect(state.data.value).toEqual([])
  })
  beforeEach(() => {
    window.localStorage.clear()
    vi.mocked(http.get).mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('atualiza em segundo plano preservando busca, paginação, seleção e registros durante a consulta', async () => {
    let finish: (value: any) => void = () => {}
    vi.mocked(http.get)
      .mockResolvedValueOnce({
        data: {
          data: [{ id: 1, status: 'EMITINDO' }],
          page: 2,
          pageSize: 10,
          total: 20,
          totalPages: 2,
        },
      } as any)
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finish = resolve
          }),
      )
    localStorage.setItem(
      'gestaofacil:datatable:teste-background',
      JSON.stringify({
        version: 1,
        pageIndex: 1,
        pageSize: 10,
        search: 'cliente',
        sorting: [{ id: 'criadoEm', desc: true }],
        columnVisibility: {},
        filters: {},
      }),
    )
    const scope = effectScope()
    const state = scope.run(() => useServerTable('/notas', [], {}, 'teste-background'))!
    await flushRequests()
    state.rowSelection.value = { '1': true }

    const request = state.fetchData({ background: true })
    expect(state.loading.value).toBe(false)
    expect(state.refreshing.value).toBe(true)
    expect(state.data.value).toEqual([{ id: 1, status: 'EMITINDO' }])
    expect(http.get).toHaveBeenLastCalledWith(
      '/notas',
      expect.objectContaining({
        params: expect.objectContaining({
          page: 2,
          search: 'cliente',
          sortBy: 'criadoEm',
          order: 'desc',
        }),
      }),
    )
    finish({
      data: {
        data: [{ id: 1, status: 'AUTORIZADA' }],
        page: 2,
        pageSize: 10,
        total: 20,
        totalPages: 2,
      },
    })
    await request
    expect(state.refreshing.value).toBe(false)
    expect(state.data.value[0].status).toBe('AUTORIZADA')
    expect(state.pageIndex.value).toBe(1)
    expect(state.search.value).toBe('cliente')
    expect(state.rowSelection.value).toEqual({ '1': true })
    scope.stop()
  })

  it('não antecipa a busca em digitação por causa da atualização automática', async () => {
    vi.useFakeTimers()
    vi.mocked(http.get).mockResolvedValue({
      data: { data: [{ id: 1 }], page: 1, pageSize: 10, total: 1, totalPages: 1 },
    } as any)
    const scope = effectScope()
    const state = scope.run(() => useServerTable('/notas', []))!
    await flushRequests()
    state.setSearch('cliente')
    await state.fetchData({ background: true })
    expect(http.get).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(300)
    await flushRequests()
    expect(http.get).toHaveBeenCalledTimes(2)
    scope.stop()
  })

  it('volta à última página válida e a carrega após excluir o único registro da página', async () => {
    vi.mocked(http.get)
      .mockResolvedValueOnce({
        data: { data: [], page: 2, pageSize: 20, total: 10, totalPages: 1 },
      } as any)
      .mockResolvedValueOnce({
        data: { data: [{ id: 1 }], page: 1, pageSize: 20, total: 10, totalPages: 1 },
      } as any)

    window.localStorage.setItem(
      'gestaofacil:datatable:teste-recuperacao',
      JSON.stringify({
        version: 1,
        pageIndex: 1,
        pageSize: 20,
        search: '',
        sorting: [],
        columnVisibility: {},
        filters: {},
      }),
    )

    const scope = effectScope()
    const tableState = scope.run(() => useServerTable('/itens', [], {}, 'teste-recuperacao'))!

    await flushRequests()

    expect(http.get).toHaveBeenNthCalledWith(
      1,
      '/itens',
      expect.objectContaining({
        params: expect.objectContaining({ page: 2, pageSize: 20 }),
      }),
    )
    expect(http.get).toHaveBeenNthCalledWith(
      2,
      '/itens',
      expect.objectContaining({
        params: expect.objectContaining({ page: 1, pageSize: 20 }),
      }),
    )
    expect(tableState.pageIndex.value).toBe(0)
    expect(tableState.data.value).toEqual([{ id: 1 }])

    scope.stop()
  })

  it('aguarda uma pausa na digitação antes de buscar novamente', async () => {
    vi.useFakeTimers()
    vi.mocked(http.get)
      .mockResolvedValueOnce({
        data: { data: [{ id: 1 }], page: 1, pageSize: 10, total: 1, totalPages: 1 },
      } as any)
      .mockResolvedValueOnce({
        data: { data: [{ id: 2 }], page: 1, pageSize: 10, total: 1, totalPages: 1 },
      } as any)

    const scope = effectScope()
    const tableState = scope.run(() => useServerTable('/itens', [], {}, 'teste-busca'))!
    await flushRequests()

    tableState.setSearch('c')
    tableState.setSearch('cliente')
    vi.advanceTimersByTime(299)
    await nextTick()
    expect(http.get).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(1)
    await flushRequests()

    expect(http.get).toHaveBeenCalledTimes(2)
    expect(http.get).toHaveBeenLastCalledWith(
      '/itens',
      expect.objectContaining({
        params: expect.objectContaining({ search: 'cliente' }),
      }),
    )
    expect(tableState.data.value).toEqual([{ id: 2 }])

    scope.stop()
  })

  it('recarrega uma única vez quando o filtro externo é atualizado', async () => {
    vi.mocked(http.get)
      .mockResolvedValueOnce({
        data: { data: [{ id: 1 }], page: 1, pageSize: 10, total: 1, totalPages: 1 },
      } as any)
      .mockResolvedValueOnce({
        data: { data: [{ id: 2 }], page: 1, pageSize: 10, total: 1, totalPages: 1 },
      } as any)

    const filters = reactive({ status: 'TODOS', update: false })
    const scope = effectScope()
    const tableState = scope.run(() => useServerTable('/itens', [], filters, 'teste-filtro'))!
    await flushRequests()

    filters.status = 'PAGO'
    filters.update = true
    await flushRequests()

    expect(http.get).toHaveBeenCalledTimes(2)
    expect(http.get).toHaveBeenLastCalledWith(
      '/itens',
      expect.objectContaining({
        params: expect.objectContaining({ status: 'PAGO' }),
      }),
    )
    expect(tableState.data.value).toEqual([{ id: 2 }])

    scope.stop()
  })

  it('não permite que um filtro externo sobrescreva o termo pesquisado', async () => {
    vi.useFakeTimers()
    vi.mocked(http.get)
      .mockResolvedValueOnce({
        data: { data: [{ id: 1 }], page: 1, pageSize: 10, total: 1, totalPages: 1 },
      } as any)
      .mockResolvedValueOnce({
        data: { data: [{ id: 2 }], page: 1, pageSize: 10, total: 1, totalPages: 1 },
      } as any)

    const scope = effectScope()
    const tableState = scope.run(() =>
      useServerTable('/itens', [], { search: 'antigo' }, 'teste-busca-prioritaria'),
    )!
    await flushRequests()

    tableState.setSearch('atual')
    vi.advanceTimersByTime(300)
    await flushRequests()

    expect(http.get).toHaveBeenLastCalledWith(
      '/itens',
      expect.objectContaining({
        params: expect.objectContaining({ search: 'atual' }),
      }),
    )

    scope.stop()
  })

  it('reinicia a paginação ao mudar filtros, tamanho ou ordenação e preserva a página ao atualizar', async () => {
    vi.mocked(http.get).mockImplementation((_url, config) => Promise.resolve({
      data: { data: [{ id: config!.params.page }], page: config!.params.page, pageSize: config!.params.pageSize, total: 100, totalPages: 10 },
    }) as any)
    const filters = reactive({ status: 'TODOS', update: false })
    const scope = effectScope()
    const state = scope.run(() => useServerTable('/lancamentos', [], filters))!
    await flushRequests()
    for (const change of [
      () => { filters.status = 'PENDENTE'; filters.update = !filters.update },
      () => { state.pageSize.value = 20 },
      () => { state.sorting.value = [{ id: 'valorTotal', desc: true }] },
    ]) {
      state.pageIndex.value = 3
      await flushRequests()
      const calls = vi.mocked(http.get).mock.calls.length
      change()
      await flushRequests()
      expect(state.pageIndex.value).toBe(0)
      expect(http.get).toHaveBeenCalledTimes(calls + 1)
      expect(vi.mocked(http.get).mock.lastCall![1]!.params.page).toBe(1)
    }
    state.pageIndex.value = 2
    await flushRequests()
    filters.update = !filters.update
    await flushRequests()
    expect(state.pageIndex.value).toBe(2)
    expect(vi.mocked(http.get).mock.lastCall![1]!.params.page).toBe(3)
    scope.stop()
  })

  it('busca a primeira página após o debounce e ignora resposta da página anterior', async () => {
    vi.useFakeTimers()
    let finish: (value: any) => void = () => {}
    vi.mocked(http.get).mockResolvedValueOnce({
      data: { data: [{ id: 1 }], page: 1, pageSize: 10, total: 100, totalPages: 10 },
    } as any).mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
      .mockResolvedValueOnce({ data: { data: [{ id: 99 }], page: 1, pageSize: 10, total: 1, totalPages: 1 } } as any)
    const scope = effectScope()
    const state = scope.run(() => useServerTable('/lancamentos', []))!
    await flushRequests()
    state.pageIndex.value = 3
    await flushRequests()
    state.setSearch('parcela')
    await nextTick()
    finish({ data: { data: [{ id: 4 }], page: 4, pageSize: 10, total: 100, totalPages: 10 } })
    await flushRequests()
    expect(state.pageIndex.value).toBe(0)
    expect(state.data.value).toEqual([{ id: 1 }])
    await vi.advanceTimersByTimeAsync(300)
    await flushRequests()
    expect(http.get).toHaveBeenCalledTimes(3)
    expect(vi.mocked(http.get).mock.lastCall![1]!.params).toMatchObject({ page: 1, search: 'parcela' })
    expect(state.data.value).toEqual([{ id: 99 }])
    scope.stop()
  })


  it('restaura todos os filtros financeiros salvos na primeira abertura da tela', async () => {
    setActivePinia(createPinia())
    const filters = { tipo: 'DESPESA', status: 'PENDENTE', modalidade: 'PARCELADOS', origem: 'ASSINATURA_PAGAR', ignorado: 'COM_PARCELA_IGNORADA', contaFinanceiraId: 2, categoriaId: 3, clienteId: 4, inicio: '2026-12-01', fim: '2026-12-31', valorMinimo: '100,00', valorMaximo: '500,00' }
    localStorage.setItem('gestaofacil:datatable:financeiro-lancamentos', JSON.stringify({
      version: 1, pageIndex: 1, pageSize: 10, search: 'cliente', sorting: [], columnVisibility: {}, filters,
    }))
    vi.mocked(http.get).mockResolvedValue({ data: { data: [], page: 2, pageSize: 10, total: 20, totalPages: 2 } })
    const store = useLancamentosStore()
    const scope = effectScope()
    scope.run(() => useServerTable('/lancamentos', [], store.filters, 'financeiro-lancamentos'))
    await flushRequests()
    expect(store.filters).toMatchObject(filters)
    expect(vi.mocked(http.get).mock.calls[0][1]!.params).toMatchObject({ ...filters, page: 2, search: 'cliente' })
    scope.stop()
  })

  it('troca os filtros mesmo enquanto recupera uma página que deixou de existir', async () => {
    let finish: (value: any) => void = () => {}
    vi.mocked(http.get)
      .mockResolvedValueOnce({ data: { data: [], page: 3, pageSize: 10, total: 20, totalPages: 2 } })
      .mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
      .mockResolvedValueOnce({ data: { data: [{ id: 99 }], page: 1, pageSize: 10, total: 1, totalPages: 1 } })
    localStorage.setItem('gestaofacil:datatable:correcao-filtro', JSON.stringify({
      version: 1, pageIndex: 2, pageSize: 10, search: '', sorting: [], columnVisibility: {}, filters: {},
    }))
    const filters = reactive({ status: 'TODOS' })
    const scope = effectScope()
    const state = scope.run(() => useServerTable('/lancamentos', [], filters, 'correcao-filtro'))!
    await flushRequests()
    filters.status = 'PENDENTE'
    await flushRequests()
    finish({ data: { data: [{ id: 2 }], page: 2, pageSize: 10, total: 20, totalPages: 2 } })
    await flushRequests()
    expect(state.pageIndex.value).toBe(0)
    expect(state.data.value).toEqual([{ id: 99 }])
    expect(http.get).toHaveBeenCalledTimes(3)
    scope.stop()
  })

})
