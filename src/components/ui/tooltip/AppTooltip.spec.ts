import { afterEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { h, provide, ref } from 'vue'
import AppTooltip from './AppTooltip.vue'
import { modalLayerKey } from '@/components/formulario/modal-layer'

enableAutoUnmount(afterEach)
afterEach(() => vi.unstubAllGlobals())

function montar(text = 'Cartão da empresa · Fatura 12/2026') {
  return mount(AppTooltip, {
    attachTo: document.body,
    props: { text, delayDuration: 0 },
    slots: { default: () => h('button', { 'aria-label': 'Identificar cartão' }, 'Ícone') },
  })
}

it('abre pelo foco, associa a descrição e fecha com Escape sem mudar o foco', async () => {
  const wrapper = montar()
  const trigger = wrapper.get('button')
  trigger.element.focus()
  await flushPromises()
  const tooltip = document.querySelector('[role="tooltip"]')!
  expect(tooltip.textContent).toContain('Cartão da empresa · Fatura 12/2026')
  expect(trigger.attributes('aria-describedby')).toBe(tooltip.id)
  expect(trigger.attributes('title')).toBeUndefined()
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await flushPromises()
  expect(document.querySelector('[role="tooltip"]')).toBeNull()
  expect(document.activeElement).toBe(trigger.element)
})

it('não envolve o controle quando não há informação complementar', () => {
  const wrapper = montar('  ')
  expect(wrapper.findAll('button')).toHaveLength(1)
  expect(wrapper.findAll('[data-state]')).toHaveLength(0)
  expect(wrapper.get('button').attributes('data-state')).toBeUndefined()
  expect(document.querySelector('[role="tooltip"]')).toBeNull()
})

it('preserva o clique do controle e não cria um botão dentro de outro', async () => {
  const click = vi.fn()
  const wrapper = mount(AppTooltip, {
    props: { text: 'Atualizar dados' },
    slots: { default: () => h('button', { onClick: click }, 'Atualizar') },
  })
  await wrapper.get('button').trigger('click')
  expect(click).toHaveBeenCalledTimes(1)
  expect(wrapper.findAll('button')).toHaveLength(1)
})

it('usa portal acima da camada do modal e limita a largura da informação', async () => {
  const wrapper = mount({
    setup() {
      provide(modalLayerKey, ref(130))
      return () => h(AppTooltip, { text: 'Informação no modal' }, {
        default: () => h('button', 'Informação'),
      })
    },
  }, { attachTo: document.body })
  wrapper.get('button').element.focus()
  await flushPromises()
  const content = document.querySelector<HTMLElement>('[data-app-tooltip]')!
  expect(content).not.toBeNull()
  expect(wrapper.element.contains(content)).toBe(false)
  expect(content.style.zIndex).toBe('135')
  expect(content.className).toContain('max-w-')
})
