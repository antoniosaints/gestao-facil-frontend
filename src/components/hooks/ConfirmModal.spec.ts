import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils'
import ConfirmModal from './ConfirmModal.vue'
import { useConfirm } from '@/composables/useConfirm'

const wrappers: ReturnType<typeof mount>[] = []
beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} })),
  )
})
afterEach(() => {
  useConfirm().onNo()
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.unstubAllGlobals()
})
async function render() {
  wrappers.push(mount(ConfirmModal, { attachTo: document.body }))
  const result = useConfirm().confirm({
    title: 'Descartar alterações?',
    message: 'As alterações ainda não foram salvas. Deseja descartá-las?',
    cancelText: 'Continuar editando',
    confirmText: 'Descartar alterações',
    colorButton: 'danger',
  })
  await flushPromises()
  return { dialog: new DOMWrapper(document.querySelector('[role="dialog"]')!), result }
}
it('mantém os textos e resolve o cancelamento sem descartar alterações', async () => {
  const { dialog, result } = await render()
  expect(dialog.text()).toContain('As alterações ainda não foram salvas.')
  const cancel = dialog.findAll('button').find((button) => button.text() === 'Continuar editando')!
  expect(cancel.attributes('type')).toBe('button')
  await cancel.trigger('click')
  await expect(result).resolves.toBe(false)
})
it('confirma somente quando a ação de descarte é escolhida', async () => {
  const { dialog, result } = await render()
  const action = dialog
    .findAll('button')
    .find((button) => button.text() === 'Descartar alterações')!
  await action.trigger('click')
  await expect(result).resolves.toBe(true)
})
it('o botão de fechar mantém as alterações', async () => {
  const { dialog, result } = await render()
  const close = dialog.findAll('button').find((button) => button.text() === 'Fechar')!
  await close.trigger('click')
  await expect(result).resolves.toBe(false)
})

async function renderAlert() {
  wrappers.push(mount(ConfirmModal, { attachTo: document.body }))
  const result = useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Estornar parcelas',
    message: 'Estornar 3 parcelas pagas? Elas voltarão a ficar pendentes.',
    confirmText: 'Estornar parcelas',
  })
  await flushPromises()
  return { dialog: new DOMWrapper(document.querySelector('[role="alertdialog"]')!), result }
}

it('usa AlertDialog para estornos e só confirma pelo botão explícito', async () => {
  const { dialog, result } = await renderAlert()
  expect(dialog.text()).toContain('3 parcelas pagas')
  const cancel = dialog.findAll('button').find((button) => button.text() === 'Cancelar')!
  expect(document.activeElement).toBe(cancel.element)
  const action = dialog.findAll('button').find((button) => button.text() === 'Estornar parcelas')!
  await action.trigger('click')
  await expect(result).resolves.toBe(true)
})

it.each(['cancelar', 'Escape'])('não confirma um estorno ao %s', async (method) => {
  const { dialog, result } = await renderAlert()
  if (method === 'cancelar') await dialog.findAll('button').find((button) => button.text() === 'Cancelar')!.trigger('click')
  else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await expect(result).resolves.toBe(false)
})
