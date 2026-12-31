import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { h } from 'vue'
import DataTable from './DataTable.vue'
import { standardColumns } from './standardColumns'
import http from '@/utils/axios'
vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('vue-router', () => ({ useRoute: () => ({ path: '/local-table-test' }) }))
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  sessionStorage.clear()
})
const rows = Array.from({ length: 23 }, (_, index) => ({
  id: index + 1,
  nome: `Registro ${index + 1}`,
}))
const columns = standardColumns<any>([{ accessorKey: 'nome', header: 'Nome' }])
it('pagina dados já carregados com os mesmos controles, sem consultar uma API', async () => {
  const w = mount(DataTable, { props: { rows, columns, recordLabel: 'peças' } })
  await flushPromises()
  expect(w.findAll('tbody tr')).toHaveLength(10)
  expect(w.text()).toContain('23 peças')
  await w
    .findAll('button')
    .find((button) => button.text().includes('Próximo'))!
    .trigger('click')
  await flushPromises()
  expect(w.get('tbody').text()).toContain('Registro 11')
  expect(w.get('tbody').text()).not.toContain('Registro 1Registro')
  expect(http.get).not.toHaveBeenCalled()
  await w.setProps({ rows: rows.slice(0, 2) })
  await flushPromises()
  expect(w.findAll('tbody tr')).toHaveLength(2)
})
it('usa o mesmo recorte paginado em uma visualização de galeria', async () => {
  const w = mount(DataTable, {
    props: { rows, columns },
    slots: {
      records: ({ rows }) =>
        h(
          'ul',
          rows.map((row: any) => h('li', row.nome)),
        ),
    },
  })
  await flushPromises()
  expect(w.findAll('li')).toHaveLength(10)
  expect(w.find('table').exists()).toBe(false)
  expect(http.get).not.toHaveBeenCalled()
})
it('oferece nova tentativa para falhas do carregamento externo', async () => {
  const w = mount(DataTable, {
    props: { rows: [], columns, errorMessage: 'Falha na consulta das peças' },
  })
  await flushPromises()
  expect(w.get('[role="alert"]').text()).toContain('Falha na consulta das peças')
  await w
    .findAll('button')
    .find((button) => button.text() === 'Tentar novamente')!
    .trigger('click')
  expect(w.emitted('retry')).toHaveLength(1)
  expect(http.get).not.toHaveBeenCalled()
})
