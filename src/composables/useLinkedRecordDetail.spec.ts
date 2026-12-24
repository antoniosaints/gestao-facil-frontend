import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useLinkedRecordDetail } from './useLinkedRecordDetail'

const error = vi.hoisted(() => vi.fn())
vi.mock('vue-toastification', () => ({ useToast: () => ({ error }) }))
enableAutoUnmount(afterEach)
async function setup(fetch: (id: number) => Promise<{ id: number }>) {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/pedidos', component: { template: '<div />' } }] })
  await router.push('/pedidos?pedido=8')
  const host = defineComponent({ setup() {
    const selected = ref<{ id: number } | null>(null)
    useLinkedRecordDetail({ query: 'pedido', fetch, isOpen: () => Boolean(selected.value),
      show: value => { selected.value = value }, close: () => { selected.value = null } })
    return () => h('button', { onClick: () => { selected.value = null } }, String(selected.value?.id || 'fechado'))
  } })
  const w = mount(host, { global: { plugins: [router] } })
  await flushPromises()
  return { w, router }
}
describe('Abrir detalhes por vínculo', () => {
  it('busca o registro pelo ID mesmo fora da listagem e limpa o parâmetro ao fechar', async () => {
    const fetch = vi.fn(async id => ({ id }))
    const { w, router } = await setup(fetch)
    expect(fetch).toHaveBeenCalledWith(8)
    expect(w.text()).toBe('8')
    await w.get('button').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.pedido).toBeUndefined()
  })
  it('ignora a resposta anterior quando o usuário muda de origem', async () => {
    let resolve!: (value: { id: number }) => void
    const old = new Promise<{ id: number }>(done => { resolve = done })
    const { w, router } = await setup(id => id === 8 ? old : Promise.resolve({ id }))
    await router.push('/pedidos?pedido=9')
    await flushPromises()
    expect(w.text()).toBe('9')
    resolve({ id: 8 })
    await flushPromises()
    expect(w.text()).toBe('9')
  })
  it('não reabre uma origem após remover o parâmetro enquanto a consulta está em andamento', async () => {
    let resolve!: (value: { id: number }) => void
    const { w, router } = await setup(() => new Promise(done => { resolve = done }))
    await router.push('/pedidos')
    resolve({ id: 8 })
    await flushPromises()
    expect(w.text()).toBe('fechado')
  })
})
