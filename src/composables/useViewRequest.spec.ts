import { effectScope } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { useViewRequest } from './useViewRequest'
const deferred = <T,>() => {
  let resolve!: (value: T) => void
  let reject!: (error: Error) => void
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}

describe('Continuidade das consultas de tela', () => {
  it('mantém o resultado publicado em falhas e recupera na nova tentativa', async () => {
    const scope = effectScope()
    const request = scope.run(useViewRequest)!
    let data = 0
    expect(request.initialLoading.value).toBe(true)
    await request.run(async () => 5, value => { data = value })
    const pending = deferred<number>()
    const refresh = request.run(() => pending.promise, value => { data = value })
    expect(request.loading.value).toBe(true)
    expect(request.initialLoading.value).toBe(false)
    expect(data).toBe(5)
    pending.reject(new Error('Offline'))
    expect(await refresh).toBe(false)
    expect(data).toBe(5)
    expect(request.error.value).toContain('filtros anteriores')
    expect(await request.run(async () => 9, value => { data = value })).toBe(true)
    expect(data).toBe(9)
    expect(request.error.value).toBe('')
    scope.stop()
  })
  it('cancela consultas substituídas e ignora respostas tardias, inclusive após desmontar', async () => {
    const scope = effectScope()
    const request = scope.run(useViewRequest)!
    const first = deferred<number>()
    let signal!: AbortSignal
    const apply = vi.fn()
    const old = request.run(s => { signal = s; return first.promise }, apply)
    await request.run(async () => 2, apply)
    expect(signal.aborted).toBe(true)
    first.resolve(1)
    await old
    expect(apply.mock.calls).toEqual([[2]])
    const late = deferred<number>()
    const pending = request.run(s => { signal = s; return late.promise }, apply)
    scope.stop()
    expect(signal.aborted).toBe(true)
    late.resolve(3)
    await pending
    expect(apply.mock.calls).toEqual([[2]])
  })
  it('distingue falha inicial de uma consulta concluída sem registros', async () => {
    const scope = effectScope()
    const request = scope.run(useViewRequest)!
    await request.run(async () => { throw new Error('Offline') }, vi.fn())
    expect(request.hasLoaded.value).toBe(false)
    expect(request.error.value).toBe('Não foi possível carregar os dados.')
    await request.run(async () => [], vi.fn())
    expect(request.hasLoaded.value).toBe(true)
    scope.stop()
  })
})
