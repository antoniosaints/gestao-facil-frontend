import { afterEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { h } from 'vue'
vi.mock('../application/notifications', () => ({ useFeedbackToasts: () => {} }))
import ModalDialog from './ModalDialog.vue'
enableAutoUnmount(afterEach)
it('o modo de confirmação preserva o conteúdo e usa AlertDialog sem enviar a ação antes do clique', async () => {
  const reverse = vi.fn()
  const wrapper = mount(ModalDialog, {
    attachTo: document.body,
    props: { title: 'Confirmar estorno', confirmation: true, danger: true },
    slots: {
      default: () => h('p', 'Parcela 2 · R$ 100,00'),
      footer: () => [h('button', 'Voltar'), h('button', { onClick: reverse }, 'Confirmar estorno')],
    },
  })
  await flushPromises()
  const dialog = document.querySelector('[role="alertdialog"]')!
  expect(dialog.textContent).toContain('Parcela 2 · R$ 100,00')
  expect(reverse).not.toHaveBeenCalled()
  dialog.querySelectorAll('button')[1].click()
  expect(reverse).toHaveBeenCalledTimes(1)
  await wrapper.setProps({ error: 'Estorno bloqueado pelo domínio.', uncertain: true })
  await flushPromises()
  expect(dialog.textContent).toContain('Estorno bloqueado pelo domínio.')
  expect(dialog.textContent).toContain('O resultado da operação ainda não foi confirmado.')
  expect(document.activeElement?.getAttribute('role')).toBe('alert')
  await wrapper.setProps({ busy: true })
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await flushPromises()
  expect(wrapper.emitted('close')).toBeUndefined()
  await wrapper.setProps({ busy: false })
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await flushPromises()
  expect(wrapper.emitted('close')).toHaveLength(1)
})
