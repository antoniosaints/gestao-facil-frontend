import { afterEach, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import PermissoesPerfilEditor from './PermissoesPerfilEditor.vue'
import type { ModuloPermissoes } from '@/repositories/perfis-repository'

enableAutoUnmount(afterEach)
const modules: ModuloPermissoes[] = [
  { codigo: 'vendas', nome: 'Vendas', appCodigo: null, permissoes: [
    { chave: 'vendas:visualizar', nome: 'Visualizar vendas', somenteRoot: false, nivelLegado: 1 },
    { chave: 'vendas:criar', nome: 'Criar vendas', somenteRoot: false, nivelLegado: 3 },
  ] },
  { codigo: 'financeiro', nome: 'Financeiro', appCodigo: 'FINANCEIRO', permissoes: [
    { chave: 'financeiro:visualizar', nome: 'Visualizar financeiro', somenteRoot: false, nivelLegado: 3 },
    { chave: 'financeiro:lancar_financeiro', nome: 'Lançar financeiro', somenteRoot: false, nivelLegado: 3 },
    { chave: 'financeiro:gerenciar', nome: 'Gerenciar financeiro', somenteRoot: true, nivelLegado: 6 },
  ] },
]
function render(checked: string[] = [], readOnly = false) {
  return mount(PermissoesPerfilEditor, { props: { modules, checked, readOnly, disabled: false } })
}

it('mostra apenas um módulo por vez e preserva as escolhas ao navegar', async () => {
  const w = render(['vendas:criar', 'financeiro:lancar_financeiro'])
  expect(w.findAll('[role="checkbox"]')).toHaveLength(2)
  expect(w.get('[aria-label="Criar vendas"]').attributes('aria-checked')).toBe('true')
  const finance = w.findAll('nav button').find(button => button.text().startsWith('Financeiro'))!
  await finance.trigger('click')
  expect(w.findAll('[role="checkbox"]')).toHaveLength(3)
  expect(w.get('[aria-label="Lançar financeiro"]').attributes('aria-checked')).toBe('true')
  expect(w.find('[aria-label="Criar vendas"]').exists()).toBe(false)
  expect(w.emitted('togglePermission')).toBeUndefined()
})

it('busca ações sem depender de acentos e restringe a seleção em grupo aos resultados', async () => {
  const w = render()
  await w.get('#access-permission-search').setValue('lancar')
  expect(w.findAll('nav button')).toHaveLength(1)
  expect(w.findAll('[role="checkbox"]')).toHaveLength(1)
  const action = w.findAll('button').find(button => button.text() === 'Selecionar exibidas')!
  await action.trigger('click')
  expect(w.emitted('toggleModule')?.[0]?.[0]).toMatchObject({ codigo: 'financeiro', permissoes: [modules[1]!.permissoes[1]] })
  expect(w.props('checked')).toEqual([])
})

it('filtra as selecionadas e permite recuperar a navegação depois de zerar a seleção', async () => {
  const w = render(['financeiro:lancar_financeiro'])
  await w.findAll('button').find(button => button.text() === 'Só selecionadas')!.trigger('click')
  expect(w.findAll('nav button')).toHaveLength(1)
  expect(w.findAll('[role="checkbox"]')).toHaveLength(1)
  await w.setProps({ checked: [] })
  expect(w.text()).toContain('Nenhuma permissão selecionada')
  await w.findAll('button').find(button => button.text() === 'Limpar filtros')!.trigger('click')
  expect(w.findAll('nav button')).toHaveLength(2)
})

it('não habilita permissões exclusivas do root nem controles de edição na consulta', async () => {
  const w = render([], true)
  await w.findAll('nav button')[1]!.trigger('click')
  expect(w.findAll('[role="checkbox"]').every(control => control.attributes('disabled') !== undefined)).toBe(true)
  expect(w.findAll('button').some(button => button.text().includes('Selecionar módulo'))).toBe(false)
  await w.setProps({ readOnly: false })
  expect(w.get('[aria-label="Gerenciar financeiro"]').attributes('disabled')).toBeDefined()
  expect(w.get('[aria-label="Lançar financeiro"]').attributes('disabled')).toBeUndefined()
})

it('mantém as seleções de outros módulos ao alterar uma ação', async () => {
  const w = render(['financeiro:lancar_financeiro'])
  await w.get('[aria-label="Criar vendas"]').trigger('click')
  expect(w.emitted('togglePermission')).toEqual([['vendas:criar', true]])
  expect(w.props('checked')).toEqual(['financeiro:lancar_financeiro'])
  await w.setProps({ disabled: true })
  expect(w.get('[aria-label="Criar vendas"]').attributes('disabled')).toBeDefined()
})

it('atualiza os contadores usando o catálogo disponível, sem contar permissões de módulos removidos', () => {
  const w = render(['financeiro:lancar_financeiro', 'inativo:visualizar'])
  expect(w.get('[role="status"]').text()).toBe('1 de 5 selecionadas')
})
