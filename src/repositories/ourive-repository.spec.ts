import { expect, it, vi } from 'vitest'
import { OuriveRepository } from './ourive-repository'
import http from '@/utils/axios'
vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
it('carrega todas as páginas para as listagens locais de peças e produção', async () => {
  vi.mocked(http.get).mockImplementation(async (_url, config) => {
    const page = config?.params.page || 1
    const start = (page - 1) * 100
    return {
      data: {
        data: {
          items: Array.from({ length: Math.min(100, 205 - start) }, (_, index) => ({
            id: start + index + 1,
          })),
          total: 205,
          page,
          size: 100,
        },
      },
    } as any
  })
  const rows = await OuriveRepository.ordensTodas()
  expect(rows).toHaveLength(205)
  expect(rows[204]?.id).toBe(205)
  expect(http.get).toHaveBeenCalledTimes(3)
  expect(vi.mocked(http.get).mock.calls.map((call) => call[1]?.params.page)).toEqual([1, 2, 3])
  expect(vi.mocked(http.get).mock.calls.every((call) => call[1]?.params.size === 100)).toBe(true)
})
