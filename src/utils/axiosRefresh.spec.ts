import { AxiosError, CanceledError, type AxiosAdapter } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import http from './axios'

const mocks = vi.hoisted(() => ({
  refresh: vi.fn<() => Promise<boolean>>(),
  logout: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}))
vi.mock('@/stores/login/useAuthStore', () => ({ useAuthStore: () => mocks }))
vi.mock('vue-toastification', () => ({ useToast: () => mocks }))

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: Error) => void
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}

function expiredAdapter(status = 401): AxiosAdapter {
  return vi.fn(async config => {
    if (config.headers.Authorization === 'Bearer renewed-token') {
      return { config, headers: {}, status: 200, statusText: 'OK', data: config.url }
    }
    throw new AxiosError('Sessão expirada', undefined, config, undefined, {
      config, headers: {}, status, statusText: 'Unauthorized',
      data: { message: 'Token inválido ou expirado' },
    })
  })
}

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  localStorage.setItem('gestao_facil:token', 'expired-token')
  localStorage.setItem('gestao_facil:refreshToken', 'refresh-token')
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => { localStorage.clear(); vi.restoreAllMocks() })

describe('Renovação concorrente da sessão', () => {
  it.each([401, 403])('compartilha a renovação e repete todas as consultas após %s', async status => {
    const renewal = deferred<boolean>()
    mocks.refresh.mockReturnValueOnce(renewal.promise)
    const adapter = expiredAdapter(status)
    const responses = Promise.all([
      http.get('/vendas', { adapter }),
      http.get('/clientes', { adapter }),
      http.get('/produtos', { adapter }),
    ])
    await vi.waitFor(() => expect(mocks.refresh).toHaveBeenCalledTimes(1))
    localStorage.setItem('gestao_facil:token', 'renewed-token')
    renewal.resolve(true)
    expect((await responses).map(response => response.data)).toEqual(['/vendas', '/clientes', '/produtos'])
    expect(adapter).toHaveBeenCalledTimes(6)
    expect(mocks.success).toHaveBeenCalledTimes(1)
    expect(mocks.logout).not.toHaveBeenCalled()
  })

  it.each(['false', 'exception'])('rejeita todas as consultas quando a renovação falha (%s) e permite nova sessão', async failure => {
    const renewal = deferred<boolean>()
    mocks.refresh.mockReturnValueOnce(renewal.promise)
    const adapter = expiredAdapter()
    const responses = Promise.allSettled([
      http.get('/vendas', { adapter }),
      http.get('/clientes', { adapter }),
      http.get('/produtos', { adapter }),
    ])
    await vi.waitFor(() => expect(mocks.refresh).toHaveBeenCalledTimes(1))
    if (failure === 'false') renewal.resolve(false)
    else renewal.reject(new Error('Offline'))
    expect((await responses).map(result => result.status)).toEqual(['rejected', 'rejected', 'rejected'])
    expect(adapter).toHaveBeenCalledTimes(3)
    expect(mocks.logout).toHaveBeenCalledTimes(1)
    expect(mocks.error).toHaveBeenCalledTimes(1)
    mocks.refresh.mockImplementationOnce(async () => {
      localStorage.setItem('gestao_facil:token', 'renewed-token')
      return true
    })
    await expect(http.get('/nova-sessao', { adapter })).resolves.toMatchObject({ status: 200 })
    expect(mocks.refresh).toHaveBeenCalledTimes(2)
  }, 1500)

  it('repete cada consulta apenas uma vez mesmo se o novo token também for recusado', async () => {
    const renewal = deferred<boolean>()
    mocks.refresh.mockReturnValueOnce(renewal.promise)
    const adapter = expiredAdapter()
    const responses = Promise.allSettled([
      http.get('/vendas', { adapter }), http.get('/clientes', { adapter }),
    ])
    await vi.waitFor(() => expect(mocks.refresh).toHaveBeenCalledTimes(1))
    localStorage.setItem('gestao_facil:token', 'also-expired-token')
    renewal.resolve(true)
    expect((await responses).every(result => result.status === 'rejected')).toBe(true)
    expect(mocks.refresh).toHaveBeenCalledTimes(1)
    expect(adapter).toHaveBeenCalledTimes(4)
  })

  it('não repete uma consulta cancelada enquanto aguardava a renovação', async () => {
    const renewal = deferred<boolean>()
    mocks.refresh.mockReturnValueOnce(renewal.promise)
    const adapter = expiredAdapter()
    const controller = new AbortController()
    const responses = Promise.allSettled([
      http.get('/cancelada', { adapter, signal: controller.signal }),
      http.get('/ativa', { adapter }),
    ])
    await vi.waitFor(() => expect(mocks.refresh).toHaveBeenCalledTimes(1))
    controller.abort()
    localStorage.setItem('gestao_facil:token', 'renewed-token')
    renewal.resolve(true)
    const results = await responses
    expect(results[0]).toMatchObject({ status: 'rejected', reason: expect.any(CanceledError) })
    expect(results[1]).toMatchObject({ status: 'fulfilled' })
    expect(adapter).toHaveBeenCalledTimes(3)
    expect(mocks.logout).not.toHaveBeenCalled()
  })

  it('não tenta renovar um erro sem configuração de requisição', async () => {
    await expect(http.get('/offline', { adapter: async () => { throw new AxiosError('Offline') } })).rejects.toThrow('Offline')
    expect(mocks.refresh).not.toHaveBeenCalled()
  })

  it('libera a renovação compartilhada mesmo se o serviço lançar antes de retornar uma promessa', async () => {
    mocks.refresh.mockImplementationOnce(() => { throw new Error('Falha imediata') })
    const adapter = expiredAdapter()
    await expect(http.get('/primeira', { adapter })).rejects.toThrow('Sessão expirada')
    mocks.refresh.mockImplementationOnce(async () => {
      localStorage.setItem('gestao_facil:token', 'renewed-token')
      return true
    })
    await expect(http.get('/segunda', { adapter })).resolves.toMatchObject({ status: 200 })
    expect(mocks.refresh).toHaveBeenCalledTimes(2)
  })

  it('não renova uma negativa de permissão', async () => {
    const adapter: AxiosAdapter = async config => {
      throw new AxiosError('Sem permissão', undefined, config, undefined, {
        config, headers: {}, status: 403, statusText: 'Forbidden', data: { message: 'Sem permissão' },
      })
    }
    await expect(http.get('/restrita', { adapter })).rejects.toThrow('Sem permissão')
    expect(mocks.refresh).not.toHaveBeenCalled()
  })
})
