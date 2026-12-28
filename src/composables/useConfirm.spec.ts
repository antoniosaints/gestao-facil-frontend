import { afterEach, describe, expect, it } from 'vitest'
import { useConfirm } from './useConfirm'

afterEach(() => useConfirm().onNo())

describe('Confirmações', () => {
  it('resolve como cancelamento ao fechar por overlay, Escape ou drawer', async () => {
    const dialog = useConfirm()
    const result = dialog.confirm({ title: 'Descartar?' })
    dialog.isOpen.value = false
    await expect(result).resolves.toBe(false)
  })

  it('preserva a confirmação afirmativa', async () => {
    const dialog = useConfirm()
    const result = dialog.confirm()
    dialog.onYes()
    await expect(result).resolves.toBe(true)
  })

  it('cancela uma solicitação anterior sem deixá-la pendente', async () => {
    const dialog = useConfirm()
    const previous = dialog.confirm()
    const current = dialog.confirm()
    await expect(previous).resolves.toBe(false)
    dialog.onYes()
    await expect(current).resolves.toBe(true)
  })

  it('seleciona AlertDialog explicitamente e preserva o padrão nas outras confirmações', async () => {
    const dialog = useConfirm()
    const alert = dialog.confirm({ variant: 'alert-dialog' })
    expect(dialog.variant.value).toBe('alert-dialog')
    dialog.onNo()
    await expect(alert).resolves.toBe(false)
    const normal = dialog.confirm()
    expect(dialog.variant.value).toBe('dialog')
    dialog.onNo()
    await expect(normal).resolves.toBe(false)
  })
})
