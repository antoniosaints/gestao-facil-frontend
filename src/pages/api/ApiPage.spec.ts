import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

describe('ApiPage header pattern', () => {
  const source = readFileSync(resolve(process.cwd(), 'src/pages/api/ApiPage.vue'), 'utf8')
  const breadcrumb = readFileSync(resolve(process.cwd(), 'src/components/layout/breadcrumb.vue'), 'utf8')

  it('uses the standard module title with icon, like Usuários and Configurações', () => {
    expect(source).toContain('<h1 class="flex items-center gap-2 text-2xl font-bold text-foreground"><KeyRound class="h-6 w-6 text-primary" :stroke-width="2.5" aria-hidden="true" />API</h1>')
    expect(source).not.toContain('API do Gestão Fácil</h1>')
  })

  it('does not repeat the breadcrumb as an eyebrow above the title', () => {
    expect(source).not.toContain('mb-2 flex items-center gap-2 text-sm text-muted-foreground')
  })

  it('labels the breadcrumb segments with accent and acronym casing', () => {
    expect(breadcrumb).toContain("integracoes: 'Integrações'")
    expect(breadcrumb).toContain("api: 'API'")
  })
})

describe('ApiPage financeiro scopes', () => {
  const source = readFileSync(resolve(process.cwd(), 'src/pages/api/ApiPage.vue'), 'utf8')
  const repository = readFileSync(resolve(process.cwd(), 'src/repositories/api-repository.ts'), 'utf8')

  it('groups financeiro scopes as selectable permissions', () => {
    expect(source).toContain("{ nome: 'Financeiro', scopes: scopes.value.filter(scope => scope.codigo.startsWith('financeiro:')) }")
    expect(repository).toContain("'financeiro:ler' | 'financeiro:criar' | 'financeiro:saldo'")
  })
})
