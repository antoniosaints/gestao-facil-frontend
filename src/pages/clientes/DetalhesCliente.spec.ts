import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

describe('DetalhesCliente mobile spacing', () => {
  const source = readFileSync(resolve(process.cwd(), 'src/pages/clientes/DetalhesCliente.vue'), 'utf8')

  it('does not stack page padding on top of the layout padding', () => {
    expect(source).toContain('<div class="space-y-4">')
    expect(source).not.toContain('space-y-6 p-4')
  })

  it('uses compact card padding on mobile and the standard padding from sm up', () => {
    expect(source).toContain('gap-4 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-6')
    expect(source).toContain('<CardContent class="space-y-4 p-3 sm:p-4">')
    expect(source).toContain('<CardContent class="flex items-start gap-3 p-3 sm:p-4">')
  })
})
