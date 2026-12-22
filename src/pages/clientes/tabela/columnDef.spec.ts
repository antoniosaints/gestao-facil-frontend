import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { effectScope, nextTick, reactive } from 'vue'
import { useServerTable } from '@/composables/useServerTable'
import { columnsClientes } from './columnDef'
import http from '@/utils/axios'

vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))

beforeEach(() => {
  localStorage.clear()
  vi.mocked(http.get).mockImplementation(
    async (_url, config) =>
      ({
        data: { data: [], page: config?.params.page || 1, pageSize: 10, total: 80, totalPages: 8 },
      }) as any,
  )
})
afterEach(() => vi.clearAllMocks())

async function flush() {
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

it('ordena score nos dois sentidos pelo servidor e volta à primeira página sem perder filtros', async () => {
  const scope = effectScope()
  try {
    const state = scope.run(() =>
      useServerTable('/clientes/getDataTable', columnsClientes, reactive({ status: 'ATIVO' })),
    )!
    await flush()
    state.pageIndex.value = 2
    await flush()
    expect(vi.mocked(http.get).mock.lastCall?.[1]?.params.page).toBe(3)
    const score = state.table.getColumn('score')!
    expect(score.getCanSort()).toBe(true)
    score.toggleSorting(true, false)
    await flush()
    expect(vi.mocked(http.get).mock.lastCall?.[1]?.params).toMatchObject({
      page: 1,
      status: 'ATIVO',
      sortBy: 'score',
      order: 'desc',
    })
    score.toggleSorting(false, false)
    await flush()
    expect(vi.mocked(http.get).mock.lastCall?.[1]?.params).toMatchObject({
      page: 1,
      status: 'ATIVO',
      sortBy: 'score',
      order: 'asc',
    })
    score.clearSorting()
    await flush()
    expect(vi.mocked(http.get).mock.lastCall?.[1]?.params).toMatchObject({
      page: 1,
      status: 'ATIVO',
      sortBy: 'id',
      order: 'asc',
    })
  } finally {
    scope.stop()
  }
})
