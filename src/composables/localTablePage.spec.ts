import { expect, it } from 'vitest'
import type { ColumnDef } from '@tanstack/vue-table'
import { localTablePage } from './localTablePage'
const rows = [
  { id: 1, nome: 'Zélia', valor: '1000', pessoa: { nome: 'Marina' } },
  { id: 2, nome: 'Ágata', valor: '20', pessoa: { nome: 'Ana' } },
  { id: 3, nome: 'Carlos', valor: '300', pessoa: { nome: 'João' } },
]
const columns: ColumnDef<(typeof rows)[number]>[] = [
  { accessorKey: 'nome' },
  { id: 'valor', accessorFn: (row) => Number(row.valor) },
  { accessorKey: 'pessoa.nome' },
]
const page = (overrides = {}) =>
  localTablePage(rows, columns, {
    search: '',
    sorting: [],
    pageIndex: 0,
    pageSize: 1,
    ...overrides,
  })
it('ordena todo o conjunto antes de paginar, incluindo valores numéricos derivados', () => {
  expect(page({ sorting: [{ id: 'valor', desc: false }] }).data[0]?.id).toBe(2)
  expect(page({ sorting: [{ id: 'valor', desc: false }], pageIndex: 1 }).data[0]?.id).toBe(3)
  expect(rows.map((row) => row.id)).toEqual([1, 2, 3])
})
it('busca nomes sem acentos e campos relacionados antes de calcular o total', () => {
  expect(page({ search: 'agata' }).data.map((row) => row.id)).toEqual([2])
  expect(page({ search: 'joao' }).data.map((row) => row.id)).toEqual([3])
  expect(page({ search: 'inexistente' })).toMatchObject({ total: 0, totalPages: 1, pageIndex: 0 })
})
it('ordena textos e acessos a campos relacionados', () => {
  expect(page({ sorting: [{ id: 'nome', desc: true }] }).data[0]?.id).toBe(1)
  expect(page({ sorting: [{ id: 'pessoa_nome', desc: false }] }).data[0]?.id).toBe(2)
})
it('corrige a página quando o conjunto diminui e aceita um texto de busca específico', () => {
  expect(page({ pageIndex: 9 }).pageIndex).toBe(2)
  expect(
    page({ search: 'recebida', searchText: (row: (typeof rows)[number]) => `${row.nome} Recebida` })
      .total,
  ).toBe(3)
})
it('ignora uma ordenação desconhecida ou uma coluna não ordenável', () => {
  expect(page({ sorting: [{ id: 'constructor', desc: false }] }).data[0]?.id).toBe(1)
  const result = localTablePage(rows, [{ accessorKey: 'nome', enableSorting: false }], {
    search: '',
    sorting: [{ id: 'nome', desc: false }],
    pageIndex: 0,
    pageSize: 10,
  })
  expect(result.data.map((row) => row.id)).toEqual([1, 2, 3])
})
