import { describe, expect, it } from 'vitest'
import {
  OPT_IN_SUBMENU_KEYS,
  isConfiguredSubmenuVisible,
  resolveHiddenSubmenuKeys,
  setConfiguredSubmenuVisible,
} from './submenuVisibility'
import { filterSidebarMenuByVisibility } from './options'
import { isFinancialPlanningActive, type ModuleAccessContext } from './moduleAccess'

const ctx = (keys?: string[] | null) =>
  ({
    permissoes: { financeiro: { visualizar: true, painel: true } },
    appModules: {},
    visibleMenuKeys: ['financeiro'],
    hiddenSubmenuKeys: resolveHiddenSubmenuKeys(keys),
  }) as ModuleAccessContext

describe('Visibilidade opcional do planejamento financeiro', () => {
  it.each([null, undefined, [], ['dashboard', 'financeiro']])(
    'oculta ambos por padrão em configurações novas ou legadas: %s',
    (keys) => {
      expect(resolveHiddenSubmenuKeys(keys)).toEqual([...OPT_IN_SUBMENU_KEYS])
      expect(isConfiguredSubmenuVisible('financeiro:caixinhas', keys)).toBe(false)
      expect(isConfiguredSubmenuVisible('financeiro:cartoes', keys)).toBe(false)
      expect(isFinancialPlanningActive('caixinhas', ctx(keys))).toBe(false)
      expect(isFinancialPlanningActive('cartoes', ctx(keys))).toBe(false)
      expect(isConfiguredSubmenuVisible('financeiro:contas', keys)).toBe(true)
    },
  )
  it('ativa e oculta cada recurso independentemente, preservando a blacklist legada', () => {
    let keys = ['financeiro', 'vendas:caixas']
    keys = setConfiguredSubmenuVisible(keys, 'financeiro:caixinhas', true)
    expect(isFinancialPlanningActive('caixinhas', ctx(keys))).toBe(true)
    expect(isFinancialPlanningActive('cartoes', ctx(keys))).toBe(false)
    keys = setConfiguredSubmenuVisible(keys, 'financeiro:cartoes', true)
    expect(resolveHiddenSubmenuKeys(keys)).toEqual(['vendas:caixas'])
    keys = setConfiguredSubmenuVisible(keys, 'financeiro:caixinhas', false)
    expect(isFinancialPlanningActive('caixinhas', ctx(keys))).toBe(false)
    expect(isFinancialPlanningActive('cartoes', ctx(keys))).toBe(true)
    expect(keys).toContain('vendas:caixas')
    keys = setConfiguredSubmenuVisible(keys, 'vendas:caixas', true)
    expect(keys).not.toContain('vendas:caixas')
  })
  it('não deixa a ativação contornar o menu financeiro ou a permissão de painel', () => {
    const context = ctx([...OPT_IN_SUBMENU_KEYS])
    context.visibleMenuKeys = ['vendas']
    expect(isFinancialPlanningActive('caixinhas', context)).toBe(false)
    context.visibleMenuKeys = ['financeiro']
    context.permissoes.financeiro.painel = false
    expect(isFinancialPlanningActive('cartoes', context)).toBe(false)
  })
  it('esconde os atalhos por padrão e reflete a configuração salva na sidebar', () => {
    const menu = [
      {
        key: 'financeiro',
        nome: 'Financeiro',
        children: [
          { key: 'financeiro:contas', nome: 'Contas' },
          { key: 'financeiro:caixinhas', nome: 'Caixinhas' },
          { key: 'financeiro:cartoes', nome: 'Cartões' },
        ],
      },
    ]
    expect(filterSidebarMenuByVisibility(menu, null)[0].children?.map((c) => c.key)).toEqual([
      'financeiro:contas',
    ])
    const hidden = resolveHiddenSubmenuKeys(['financeiro', 'financeiro:cartoes'])
    expect(
      filterSidebarMenuByVisibility(menu, ['financeiro'], false, hidden)[0].children?.map(
        (c) => c.key,
      ),
    ).toEqual(['financeiro:contas', 'financeiro:cartoes'])
  })
})
