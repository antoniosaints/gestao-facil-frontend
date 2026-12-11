import { CanceledError, isCancel } from 'axios'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import http from './axios'
const mocks = vi.hoisted(() => ({ auth: vi.fn(() => { throw new Error('Cancelamento não deve consultar autenticação') }) }))
vi.mock('@/stores/login/useAuthStore', () => ({ useAuthStore: mocks.auth }))
vi.mock('vue-toastification', () => ({ useToast: () => ({}) }))
beforeEach(() => { localStorage.setItem('gestao_facil:token', 'test-token'); mocks.auth.mockClear() })
afterEach(() => { localStorage.clear() })
describe('Cancelamento ao trocar viewport/rota', () => {
  it('rejeita como cancelamento sem afetar a sessão e permite a consulta seguinte', async () => {
    const error = new CanceledError('Consulta substituída')
    await expect(http.get('/produtos', { adapter: async () => { throw error } })).rejects.toSatisfy(isCancel)
    expect(mocks.auth).not.toHaveBeenCalled()
    expect(localStorage.getItem('gestao_facil:token')).toBe('test-token')
    const response = await http.get('/produtos', { adapter: async config => ({ config, headers: {}, status: 200, statusText: 'OK', data: { data: [{ id: 1 }], page: 1, totalPages: 1 } }) })
    expect(response.data.data).toEqual([{ id: 1 }])
  })
})
