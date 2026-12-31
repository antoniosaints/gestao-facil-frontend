import { afterEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { h, provide, ref } from 'vue'
import AppTooltip from './AppTooltip.vue'
import { modalLayerKey } from '@/components/formulario/modal-layer'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'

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

it.each(['Informação complementar', ''])('encaminha atributos e eventos ao controle com texto %j', async (text) => {
  const click = vi.fn()
  const wrapper = mount(AppTooltip, {
    props: { text },
    attrs: { class: 'controle-original', 'aria-label': 'Abrir registro', onClick: click },
    slots: { default: () => h('button', 'Abrir') },
  })
  const button = wrapper.get('button')
  expect(wrapper.vm.$el).toBe(button.element)
  expect(button.classes()).toContain('controle-original')
  expect(button.attributes('aria-label')).toBe('Abrir registro')
  await button.trigger('click')
  expect(click).toHaveBeenCalledTimes(1)
})

it('explica um controle desabilitado por foco sem ativar a ação nem a linha', async () => {
  const click = vi.fn()
  const wrapper = mount({
    render: () => h('div', { onClick: click }, [h(AppTooltip, {
      text: 'O pedido poderá ser impresso depois de confirmado', disabledTrigger: true,
    }, { default: () => h('button', { disabled: true, onClick: click }, 'Imprimir') })]),
  }, { attachTo: document.body })
  const trigger = wrapper.get('[aria-disabled="true"]')
  expect(wrapper.findAll('button')).toHaveLength(1)
  expect(wrapper.get('button').attributes('disabled')).toBeDefined()
  ;(trigger.element as HTMLElement).focus()
  await flushPromises()
  expect(document.querySelector('[role="tooltip"]')?.textContent).toContain('depois de confirmado')
  await trigger.trigger('click')
  await trigger.trigger('keydown', { key: 'Enter' })
  expect(click).not.toHaveBeenCalled()
})

it('compõe com gatilhos de popover sem interceptar sua abertura', async () => {
  const wrapper = mount({
    render: () => h(Popover, {}, { default: () => [
      h(PopoverTrigger, { asChild: true }, { default: () =>
        h(AppTooltip, { text: 'Detalhes da sessão de suporte' }, { default: () => h('button', 'Suporte') }),
      }),
      h(PopoverContent, {}, { default: () => 'Sessão ativa' }),
    ] }),
  }, { attachTo: document.body })
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(document.querySelector('[role="dialog"]')?.textContent).toContain('Sessão ativa')
  expect(wrapper.get('button').attributes('data-state')).toBe('open')
})

it.each([true, false])('preserva estado e estilo do switch durante o tooltip (inicial %s)', async (initial) => {
  const checked = ref(initial)
  const wrapper = mount({
    render: () => h(AppTooltip, { text: 'Exibir uma linha por parcela' }, {
      default: () => h(Switch, {
        modelValue: checked.value,
        'onUpdate:modelValue': (value: boolean) => { checked.value = value },
        'aria-label': 'Visualizar por parcelas',
      }),
    }),
  }, { attachTo: document.body })
  const control = wrapper.get('[role="switch"]')
  const assertState = () => {
    expect(control.attributes('aria-checked')).toBe(String(checked.value))
    expect(control.attributes('data-state')).toBe(checked.value ? 'checked' : 'unchecked')
    expect(control.get('span').attributes('data-state')).toBe(checked.value ? 'checked' : 'unchecked')
  }
  assertState()
  ;(control.element as HTMLElement).focus()
  await flushPromises()
  expect(document.querySelector('[role="tooltip"]')).not.toBeNull()
  assertState()
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await flushPromises()
  assertState()
  await control.trigger('click')
  expect(checked.value).toBe(!initial)
  assertState()
})

it('atualiza a descrição acessível de um tooltip aberto quando o texto muda', async () => {
  const wrapper = montar('Saldo disponível: R$ 1.234,56')
  const trigger = wrapper.get('button')
  trigger.element.focus()
  await flushPromises()
  expect(document.querySelector('[role="tooltip"]')?.textContent).toContain('1.234,56')
  await wrapper.setProps({ text: 'Saldo disponível: R$ ••••' })
  await flushPromises()
  expect(document.querySelector('[role="tooltip"]')?.textContent).toContain('R$ ••••')
  expect(document.querySelector('[role="tooltip"]')?.textContent).not.toContain('1.234,56')
  expect(trigger.attributes('aria-describedby')).toBe(document.querySelector('[role="tooltip"]')?.id)
  expect(document.activeElement).toBe(trigger.element)
})
