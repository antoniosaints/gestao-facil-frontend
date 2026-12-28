import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { h, ref, type Component } from 'vue'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Button, type ButtonVariants } from '@/components/ui/button'
import AppTooltip from './AppTooltip.vue'
import Tooltip from './Tooltip.vue'
import TooltipProvider from './TooltipProvider.vue'
import TooltipTrigger from './TooltipTrigger.vue'
import TooltipContent from './TooltipContent.vue'

enableAutoUnmount(afterEach)
type Mode = 'app' | 'base'
type Checked = boolean | 'indeterminate'
const modes: Mode[] = ['app', 'base']
const variants: NonNullable<ButtonVariants['variant']>[] = ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link']

function withTooltip(mode: Mode, control: () => ReturnType<typeof h>, disabled = false, attrs = {}) {
  if (mode === 'app') return h(AppTooltip, { text: 'Informação complementar', disabledTrigger: disabled, ...attrs }, { default: control })
  return h(TooltipProvider, { delayDuration: 0 }, { default: () => h(Tooltip, {}, { default: () => [
    h(TooltipTrigger, { asChild: true, ...attrs }, { default: control }),
    h(TooltipContent, {}, { default: () => 'Informação complementar' }),
  ] }) })
}

function appearance(el: Element) {
  return {
    classes: [...el.classList].sort(),
    state: el.getAttribute('data-state'),
    disabled: el.hasAttribute('disabled'),
    dataDisabled: el.getAttribute('data-disabled'),
    checked: el.getAttribute('aria-checked'),
    pressed: el.getAttribute('aria-pressed'),
  }
}

async function focusAndDismiss(el: HTMLElement, assertUnchanged: () => void) {
  el.focus()
  await flushPromises()
  expect(document.querySelector('[role="tooltip"]')).not.toBeNull()
  assertUnchanged()
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await flushPromises()
  assertUnchanged()
}

for (const mode of modes) {
  describe(`estados dos controles com tooltip ${mode}`, () => {
    const checks: { name: string; control: Component; value: Checked }[] = [
      { name: 'switch desligado', control: Switch, value: false },
      { name: 'switch ligado', control: Switch, value: true },
      { name: 'checkbox desmarcado', control: Checkbox, value: false },
      { name: 'checkbox marcado', control: Checkbox, value: true },
      { name: 'checkbox indeterminado', control: Checkbox, value: 'indeterminate' },
    ]
    for (const check of checks) {
      it.each([false, true])(`${check.name}, desabilitado %s: mantém classes e estado do controle sem tooltip`, async (disabled) => {
        const value = ref<Checked>(check.value)
        const update = vi.fn((next: Checked) => { value.value = next })
        const control = () => h(check.control, { modelValue: value.value, disabled, 'onUpdate:modelValue': update, 'aria-label': check.name })
        const baseline = mount({ render: control })
        const wrapper = mount({ render: () => withTooltip(mode, control, disabled) }, { attachTo: document.body })
        const target = wrapper.get('[role="switch"], [role="checkbox"]')
        const assertUnchanged = () => expect(appearance(target.element)).toEqual(appearance(baseline.element))
        assertUnchanged()
        if (!disabled) {
          await focusAndDismiss(target.element as HTMLElement, assertUnchanged)
          await target.trigger('click')
          await flushPromises()
          expect(update).toHaveBeenCalledTimes(1)
          expect(value.value).toBe(check.value !== true)
          assertUnchanged()
        } else {
          if (mode === 'app') await focusAndDismiss(wrapper.get('[aria-disabled="true"]').element as HTMLElement, assertUnchanged)
          await target.trigger('click')
          expect(update).not.toHaveBeenCalled()
          expect(value.value).toBe(check.value)
          assertUnchanged()
        }
      })
    }

    for (const variant of variants) {
      it.each([false, true])(`botão ${variant}, desabilitado %s: preserva variante, classes e ativação única`, async (disabled) => {
        const activate = vi.fn()
        const control = () => h(Button, { variant, disabled, onClick: activate }, { default: () => 'Executar ação' })
        const baseline = mount({ render: control })
        const wrapper = mount({ render: () => withTooltip(mode, control, disabled) }, { attachTo: document.body })
        const target = wrapper.get('button')
        const assertUnchanged = () => expect(appearance(target.element)).toEqual(appearance(baseline.element))
        assertUnchanged()
        if (!disabled) await focusAndDismiss(target.element, assertUnchanged)
        else if (mode === 'app') await focusAndDismiss(wrapper.get('[aria-disabled="true"]').element as HTMLElement, assertUnchanged)
        await target.trigger('click')
        expect(activate).toHaveBeenCalledTimes(disabled ? 0 : 1)
        assertUnchanged()
      })
    }

    it.each(['open', 'closed', 'active', 'inactive'])('preserva o estado externo %s e aria-pressed durante a dica', async (state) => {
      const control = () => h(Button, { 'aria-pressed': 'true' }, { default: () => 'Ação pressionada' })
      const wrapper = mount({ render: () => withTooltip(mode, control, false, { 'data-state': state }) }, { attachTo: document.body })
      const target = wrapper.get('button')
      const assertUnchanged = () => {
        expect(target.attributes('data-state')).toBe(state)
        expect(target.attributes('aria-pressed')).toBe('true')
      }
      assertUnchanged()
      await focusAndDismiss(target.element, assertUnchanged)
    })
  })
}
